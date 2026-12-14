# USBシリアルの測定値をSQLiteに保存する

ESP32-S3をWebサーバーが動くLinuxホストにUSBで接続し、収集用の `airmonitor-collect` を1プロセスだけ起動する。Webと別のプロセスなので、Webの再起動中も収集でき、USBを抜いても過去の履歴を閲覧できる。

```mermaid
flowchart LR
    S[SCD41] -->|I²C| M[ESP32-S3]
    M -->|USBシリアル| C[airmonitor-collect]
    C -->|INSERT| D[(SQLite)]
    D -->|最新値と期間履歴| W[airmonitor-web]
    W -->|JSON| B[ブラウザ]
```

## 実機を使わずに試す

リポジトリのルートから次を実行する。テスト用の一時DBに1件だけ保存され、先頭のログ行に対して標準エラーに `invalid` が1回出る。

```sh
nix build .#web
export DB_PATH="$(mktemp -d)/airmonitor.sqlite"
unset SERIAL_DEVICE
printf 'boot\n620,23.45,48.30\r\n' | ./result/bin/airmonitor-collect
./result/bin/airmonitor-web
```

別のターミナルで `curl http://127.0.0.1:3000/api/readings/latest` を実行し、`co2` が620、`temperature` が23.45、`humidity` が48.3であることを確認する。

## 実機での起動

1. Webと収集プロセスに同じSQLiteファイルの絶対パスを `DB_PATH` で渡す。収集側は未指定や相対パスなら起動を中止する。既存の[テーブル定義](../web/backend/src/db.ts)をそのまま使う。
2. `ls -l /dev/serial/by-id/` で対象ポートを確認し、収集側だけに `SERIAL_DEVICE` を設定する。シリアルモニターは閉じておく。実行ユーザーにはポートとDBディレクトリへのアクセス権が必要。
3. 以下の例のデバイス名を実機のものに置き換えて実行する。[Nixの起動スクリプト](../flake.nix)が[ファームの設定](../firmware/sdkconfig.defaults)に合わせて115200 bps、8N1に設定し、同じポートを標準入力に渡す。

```sh
DB_PATH=/var/lib/airmonitor/airmonitor.sqlite \
SERIAL_DEVICE=/dev/serial/by-id/REPLACE_WITH_DEVICE_ID \
./result/bin/airmonitor-collect
```

常駐させる場合はホスト側のsystemdでWebとは別のサービスを作り、`ExecStart` にパッケージの `bin/airmonitor-collect` を指定する。USB切断時のEOFやI/Oエラーではプロセスが異常終了するため、`Restart=on-failure` と `RestartSec=15s` でポートを開き直せる。停止中のデータは欠測になる。

## 1行の扱い

[ファーム](../firmware/src/sensor_task.c) は初回の測定が完了すると結果を出力し、その後は[既定で300秒ごと](../firmware/src/Kconfig.projbuild)に送信する。ホストは受信だけを行う。

| 入力 | [収集処理](../web/backend/src/serial.ts)の動作 |
| --- | --- |
| `620,23.45,48.30` | CO₂（ppm）、温度（°C）、湿度（%RH）を1行にまとめて保存する |
| 起動ログ、列の不足、書式や値域の違反、過長行 | 標準エラーに `invalid` と出力する。保存も再送要求もせず次の行に進む |
| 同じ秒に届いた別の正常行 | 最初に保存した行を残し、標準エラーに `duplicate` と受信秒を出力する |
| 切断時に改行が届いていない行 | 破棄する |

LFとCRLFを受け付け、改行まで保持するのは最大64バイト。温度・湿度は小数点以下2桁の固定書式で、[ドライバーの変換式](../firmware/src/scd4x_driver.c)に合わせて値域を検査する。旧形式の `SCD41,` 付きCSVは `invalid` になる。

CSVに測定時刻や連番は含まれない。ホストの時計を同期し、改行を処理した時点のUnix秒を `measured_at` に使う。5分単位には丸めない。保存後は[既存のGET API](../web/backend/src/app.ts)で最新値と期間履歴を取得できる。表示中の画面に反映するにはページを再読み込みする。
