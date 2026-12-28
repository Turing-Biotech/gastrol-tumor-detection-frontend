/* @refresh reload */
import { render } from "@solidjs/web";
import { App } from "./App";
import "./screen.css";
import "./review.css";

const root = document.getElementById("root");
if (root) render(() => <App />, root);
