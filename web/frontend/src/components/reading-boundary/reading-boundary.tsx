import {
  Errored,
  Loading,
  refresh,
  type Accessor,
  type Element,
  type SourceAccessor,
} from "solid-js";
import { ReadingLoadError, type Snapshot } from "@/reading-query.ts";

function RequestError(props: { message: string; onRetry: () => void }) {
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

export function ReadingBoundary<T>(props: {
  source: SourceAccessor<Snapshot<T>>;
  header?: (current: Accessor<Snapshot<T> | undefined>) => Element;
  loading?: string;
  empty?: string;
  error: string;
  children: (value: Accessor<NonNullable<T>>) => Element;
}) {
  const value = () => props.source().value;
  const initialHeader = () => props.header?.(() => undefined);

  return (
    <Errored
      fallback={(error, reset) => (
        <>
          {initialHeader()}
          <RequestError
            message={
              error() instanceof ReadingLoadError ? props.error : "Unable to display this section."
            }
            onRetry={reset}
          />
        </>
      )}
    >
      <Loading
        fallback={
          <>
            {initialHeader()}
            <p role="status" class="p-md">
              {props.loading}
            </p>
          </>
        }
      >
        {props.header?.(props.source)}
        {props.source().stale && (
          <RequestError message={props.error} onRetry={() => refresh(props.source)} />
        )}
        {value() === null ? (
          <p role="status" class="p-md">
            {props.empty}
          </p>
        ) : (
          props.children(() => value()!)
        )}
      </Loading>
    </Errored>
  );
}
