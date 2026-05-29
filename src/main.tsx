import { render } from "preact";
import { App } from "./App";
import "./styles.css";
import { prefetchFfmpeg } from "./ffmpeg/shared";

prefetchFfmpeg();

render(<App />, document.getElementById("app")!);
