import { Show } from "solid-js";
import { timestamp } from "@/metrics.ts";

export function MonitorHeader(props: { measuredAt?: number }) {
  return (
    <header class="flex flex-wrap items-center justify-between gap-sm">
      <h1 class="m-0 flex items-center gap-sm text-lg tracking-tight sm:text-2xl">
        <span
          class="
            grid aspect-square place-items-center rounded-base border-2 border-solid border-border
            bg-primary shadow-sm inline-xl
          "
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            class="fill-none stroke-current stroke-2 block-lg inline-lg"
            stroke-linecap="round"
          >
            <path d="M3 8h9a2.5 2.5 0 1 0-2.5-2.5M2 12h17a2.5 2.5 0 1 0-2.5-2.5M4 16h10a2.5 2.5 0 1 1-2.5 2.5" />
          </svg>
        </span>
        AirMonitor
      </h1>
      <Show when={props.measuredAt !== undefined}>
        <div class="flex items-center gap-xs text-xs sm:gap-sm sm:text-sm">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            class="fill-none stroke-current stroke-2 block-md inline-md"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </svg>
          <span class="sr-only sm:not-sr-only">Last reading</span>
          <time
            class="font-heading tabular-nums"
            datetime={new Date(props.measuredAt! * 1000).toISOString()}
          >
            {timestamp(props.measuredAt!)}
          </time>
        </div>
      </Show>
    </header>
  );
}
