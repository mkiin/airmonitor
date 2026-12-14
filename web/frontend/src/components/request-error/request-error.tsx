export function RequestError(props: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" class="flex items-center gap-md p-md">
      {props.message}
      <button
        type="button"
        class="pressable bg-primary px-md min-block-control"
        onClick={props.onRetry}
      >
        Retry
      </button>
    </div>
  );
}
