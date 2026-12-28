import { createMemo } from "solid-js";
import * as C from "./controller";
import { zones, secs, dur, title } from "./shared";
import { RefCard } from "./RefCard";

export function QcReport() {
  const item = createMemo(() => C.clips[C.index()]);
  const good = createMemo(() => item().samples.filter((s) => s.good).length);
  const stats = createMemo(() => [
    ["视野已记录", Object.keys(item().seen).length + " / 22"],
    ["画质通过", good() + " / " + item().samples.length],
    ["检测框 IoU", item().detIoU.toFixed(3)],
    ["追踪框 IoU", item().trackIoU.toFixed(3)],
  ]);
  const groups = createMemo(() =>
    zones.map((z, j) => ({
      z,
      cells: item().views.filter((v) => Number(v[1]) === j + 1).map((v) => ({
        v,
        seen: v in item().seen,
        at: v in item().seen ? item().seen[v] : 0,
      })),
    }))
  );

  return (
    <div id="summaryDoc">
      <div class="qcIntro">
        Gastrol AI &nbsp; / &nbsp; {title(C.index())} · {dur(item()).toFixed(1)} 秒回放 · {item().frames.length} 帧 · 标注帧 {secs(item().anchor / item().fps)}
      </div>
      <div id="qcStats">
        {stats().map(([k, v]) => (
          <div>
            {k}
            <strong>{v}</strong>
          </div>
        ))}
      </div>
      <div class="resultsGrid">
        <section class="panel">
          <h2>首次稳定记录</h2>
          <div class="qcGrid">
            {groups().map((g) => (
              <div class="qcZone">
                <span>{g.z}</span>
                {g.cells.map((c) =>
                  c.seen ? (
                    <button
                      data-view={c.v}
                      onClick={() => {
                        C.goTab("review");
                        C.goMode("view");
                        C.seekTo(Math.round(item().seen[c.v] * item().fps));
                      }}
                    >
                      {c.v}
                      <small>{secs(c.at)}</small>
                    </button>
                  ) : (
                    <b>
                      {c.v}
                      <small>未确认</small>
                    </b>
                  )
                )}
              </div>
            ))}
          </div>
          <p class="caption">点击绿色视野回看该帧。未确认表示选段证据不足，不能据此判断完整检查漏查。</p>
        </section>
        <div id="qcFrame">
          <RefCard index={() => C.index()} kind={() => "det"} />
        </div>
      </div>
      <p class="note">
        青色实线为检测框，橙色虚线为人工标注。时间相对选段起点，按 10 帧/秒回放。仅标注帧可验证病灶定位。预选片段仅供研究，禁止临床使用。
      </p>
      <p class="caption">Zeng Ziyi, Images of gastric lesions v1, doi:10.6084/m9.figshare.33142637.v1, CC BY 4.0</p>
    </div>
  );
}
