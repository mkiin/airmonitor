import { For } from "solid-js";
import { ranges, type Range } from "#frontend/metrics.ts";

function RangeButton(props: { range: Range; selected: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={props.selected ? "true" : "false"}
      onClick={props.onClick}
      class="
        pressable bg-surface px-sm text-sm font-heading min-block-control min-inline-control
        aria-pressed:bg-primary
        sm:px-md
      "
    >
      {props.range}
    </button>
  );
}

export function TimeRangeSelector(props: { selected: Range; onSelect: (range: Range) => void }) {
  return (
    <div role="group" aria-label="Time range" class="grid grid-cols-4 gap-sm">
      <For each={ranges}>
        {(range) => (
          <RangeButton
            range={range}
            selected={range === props.selected}
            onClick={() => props.onSelect(range)}
          />
        )}
      </For>
    </div>
  );
}
