import { render } from "@solidjs/web";
import { App } from "#frontend/app.tsx";
import "#frontend/theme.css";

const root = document.querySelector("#root");
if (!root) {
  throw new Error("Missing #root element");
}

render(() => <App />, root);
