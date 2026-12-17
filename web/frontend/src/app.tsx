import { Errored, Loading } from "solid-js";
import { Dashboard } from "#frontend/components/dashboard/dashboard.tsx";

export function App() {
  return (
    <main class="mx-auto grid gap-md p-md max-inline-dashboard sm:gap-lg sm:p-lg">
      <Errored fallback={<p role="alert">Unable to load readings.</p>}>
        <Loading fallback={<p role="status">Loading readings…</p>}>
          <Dashboard />
        </Loading>
      </Errored>
    </main>
  );
}
