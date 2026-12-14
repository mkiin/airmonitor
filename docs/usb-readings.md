# USBシリアルで受け取った測定値をSQLiteに保存する

ESP32-S3を1台、Webサーバーと同じLinuxホストに接続する。収集用の常駐プロセス `airmonitor-collect` がCSVを1行受信するたびに、CO₂・温度・湿度をまとめて `readings` に1行追加する。Webの再起動中も収集を続けられ、USBを抜いても保存済みの履歴を閲覧できる。

```mermaid
flowchart LR
    S[SCD41] -->|I²C| M[ESP32-S3]
    M -->|USBシリアル| C[airmonitor-collect]
    C -->|INSERT| D[(SQLite)]
    D -->|最新値と期間履歴| W[airmonitor-web]
    W -->|JSON| B[ブラウザ]
```

## 測定値はマイコンから届く

[センサータスク](../firmware/src/sensor_task.c) は初回の測定が完了すると結果を出力し、その後は[既定で300秒ごと](../firmware/src/Kconfig.projbuild)に出力する。ホストはポートを開いたまま受信を待つ。ポーリングや送信要求は不要。

たとえば次の1行をホストのUnix時刻 `1797247802` 秒に受け取ったとする。

```text
620,23.45,48.30
```

| measured_at | co2 (ppm) | temperature (°C) | humidity (%RH) |
| ---: | ---: | ---: | ---: |
| 1797247802 | 620 | 23.45 | 48.30 |

CSVに測定時刻や連番は含まれない。改行を受け取った時点の `Math.floor(Date.now() / 1000)` を測定時刻の近似として使う。5分単位に丸めず、DBのロック待ちでも時刻を取り直さない。ホストの時刻同期が前提になる。

## USBから標準入力へ

ホストのsystemdで収集用サービスを1つ起動する。接続先は `SERIAL_DEVICE` に `/dev/serial/by-id/…` の絶対パスを指定する。接続順で変わる `ttyACM0` などの番号や、最初に見つけたポートには依存しない。

起動スクリプトの案を示す。[ファームのコンソール設定](../firmware/sdkconfig.defaults) に合わせて、同じファイル記述子で[通信条件を設定](https://man7.org/linux/man-pages/man1/stty.1.html)し、収集プロセスに引き継ぐ。

```sh
set -eu
exec < "${SERIAL_DEVICE:?}"
stty 115200 raw -echo cs8 -parenb -cstopb -crtscts clocal min 1 time 0
exec airmonitor-collect
```

Node.js側は[標準入力](https://nodejs.org/docs/latest-v24.x/api/process.html#processstdin)を読む。開発時はファイルや擬似端末でも試せる。シリアル用のネイティブ依存は増やさない。

- LFまでバイト列を蓄積し、直前のCRを1つだけ除く。分割受信や一度に届く複数行に対応する。64バイトを超えた行は次のLFまで読み捨て、切断時の未完の行は破棄する。
- 行全体が `^[0-9]{1,5},-?[0-9]{1,3}\.[0-9]{2},[0-9]{1,3}\.[0-9]{2}$` に一致する場合だけ数値に変換する。[ドライバーの変換式](../firmware/src/scd4x_driver.c) と小数第2位への丸めから、CO₂は0〜65535、温度は−45〜130、湿度は0〜100を受け付ける。これは出力形式の検査であり、センサー精度の保証範囲とは異なる。
- 起動ログ、欠けた列、範囲外の値は保存しない。異常行の件数を記録し、次の行から受信を続ける。CSVだけでは、途中から読んだ行が偶然3列の有効な値になる場合を判別できない。

## SQLiteへの追記

Webと収集プロセスの `DB_PATH` に同じSQLiteファイルの絶対パスを指定する。収集プロセスは設定がなければ起動を中止し、設定があれば[既存の createDb と readings](../web/backend/src/db.ts) を使う。収集側だけが測定値を書き込む。HTTPの書き込み口やテーブルの変更は不要。

```ts
const result = db
  .insert(readings)
  .values({ measuredAt, co2, temperature, humidity })
  .onConflictDoNothing({ target: readings.measuredAt })
  .run();
```

- 主キーは `measured_at`。同じ秒に衝突したら[先に保存した行を残し](https://www.sqlite.org/lang_upsert.html)、`result.changes === 0` を記録する。異なる秒に同じ値が届いた場合は両方保存する。
- 1行ずつ確定し、受信待ちの間はトランザクションを開かない。収集側のSQLite接続に短いロック待ち時間を設定する。書き込みに失敗したら対象時刻とエラーを記録し、異常終了する。
- コミット後の次のGETから[既存の読み取り処理](../web/backend/src/repository.ts)で最新値と期間履歴を参照できる。開いている画面の自動更新は別途扱う。

## 導入と復旧

1. [Rolldown](../web/rolldown.config.ts) と [Nixパッケージ](../flake.nix) に収集用エントリーポイントと実行ファイルを追加する。Web単独の起動方法は維持する。
2. ホスト側でパッケージを更新する。まず `GET /api/readings/latest` が200または空DBの404（JSONの `READING_NOT_FOUND`）を返すことを確かめる。`/api/health` だけでは測定値APIの有無を判別できない。
3. 収集サービスに対象ポートとDBディレクトリへのアクセス権を与える。実機のCSV形式と送信間隔を確認してから有効化する。先頭に `SCD41,` が付く旧形式なら、先にファームを更新する。シリアルモニターと同時に読まない。
4. ポートを開けない場合、EOF、入出力エラーでは異常終了し、[systemdの再起動設定](https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html#Restart=)（`Restart=on-failure`、`RestartSec=15s`）で同じデバイスを開き直す。無通信時は最終保存時刻の遅れを監視する。停止中の測定値は復元できないため、欠測のまま残す。
5. 切り戻す場合は収集サービスを停止・無効化する。保存済みの行は残し、Webから引き続き参照できるようにする。

## 受け入れ条件

- 擬似端末からログ、分割したCSV、CRLF、過長行、同一秒の2行を流し、正常行だけが残る。別接続のWebから最新値と期間 `[from, to)` を確認する。
- 実機で連続2件を受信し、CSVの温度とAPIの `temperature` が一致する。USBを抜いても履歴を読め、挿し直すと手動操作なしで次の測定値が追加される。
- Webだけを再起動しても収集が続き、ホスト再起動後も同じDBの履歴を取得できる。
