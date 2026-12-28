import { createMemo } from "solid-js";
import * as C from "./controller";
import { title, art } from "./shared";
import type { Layer } from "./types";

// A single annotated-frame card. Used both in the gallery (#stills) and at the
// end of the QC report. Clicking returns to the review tab at that frame.
export function RefCard({ index, kind }: { index: () => number; kind: () => Layer }) {
  const c = createMemo(() => C.clips[index()]);
  const val = () =>
    kind() === "raw"
      ? "原始画面"
      : (kind() === "det" ? "检测" : "追踪") + " IoU " + (kind() === "det" ? c().detIoU : c().trackIoU).toFixed(3);

  const boxHost = (el: HTMLDivElement) => {
    // innerHTML safe: only computed box coords / IoU from static data.
    el.innerHTML = C.overlay(c(), c().anchor, kind(), false);
  };

  return (
    <button
      class="panel refCard"
      onClick={() => {
        C.goTab("review");
        C.goMode("track");
        C.goLayer(kind());
        C.selectClip(index());
      }}
    >
      <p class="bar">
        {title(index())}
        <small>第 {c().anchor + 1} 帧</small>
        <strong class="push">{val()}</strong>
      </p>
      <div>
        <img src={art(c())} alt={"回看" + title(index()) + "的标注帧"} />
        <div ref={boxHost} />
      </div>
    </button>
  );
}
