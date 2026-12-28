import { onSettled, For } from "solid-js";
import { Icon } from "./icons";
import * as C from "./controller";
import { zones, art, dur, title, organMarkup } from "./shared";
import { RefCard } from "./RefCard";
import { QcReport } from "./QcReport";
import { Results } from "./Results";
import type { Refs } from "./controller";

// The 22 standard views are identical across all four clips, so the anatomy
// grid and bookmarks are static structure rendered once from the data.
const gridRows = [0, 1, 2, 3, 4, 5].map((i) => ({
  label: (i + 1) + " " + zones[i],
  views: C.clips[0].views.filter((v) => Number(v[1]) === i + 1),
}));

export function App() {
  const refs: Refs = {
    video: undefined as any,
    media: undefined as any,
    boxes: undefined as any,
    chart: undefined as any,
    marks: undefined as any,
    seek: undefined as any,
    prev: undefined as any,
    next: undefined as any,
    play: undefined as any,
    time: undefined as any,
    site: undefined as any,
    quality: undefined as any,
    score: undefined as any,
    extra: undefined as any,
    nSeen: undefined as any,
    meter: undefined as any,
    missing: undefined as any,
    current: undefined as any,
    counter: undefined as any,
    diou: undefined as any,
    tiou: undefined as any,
    jump: undefined as any,
    grid: undefined as any,
    player: undefined as any,
    speed: undefined as any,
    lineTitle: undefined as any,
    ticks: undefined as any,
    errorEl: undefined as any,
    organ: undefined as any,
  };
  const set = <K extends keyof Refs>(k: K) => (el: Refs[K]) => void((refs[k] = el));

  onSettled(() => {
    refs.organ.innerHTML = organMarkup();
    C.init(refs);
  });

  return (
    <>
      <header>
        <div class="wrap bar">
          <div class="brand">
            <img src="logo.svg" alt="" />
            Gastrol<sup>AI</sup>
          </div>
          <nav aria-label="主导航">
            <button class={C.tab() === "review" ? "selected" : ""} onClick={() => C.goTab("review")}>
              <Icon k="screen" />
              检查回放
            </button>
            <button class={C.tab() === "gallery" ? "selected" : ""} onClick={() => C.goTab("gallery")}>
              标注对照
            </button>
            <button class={C.tab() === "qc" ? "selected" : ""} onClick={() => C.goTab("qc")}>
              质控报告
            </button>
            <button class={C.tab() === "results" ? "selected" : ""} onClick={() => C.goTab("results")}>
              <Icon k="chart" />
              模型评估
            </button>
          </nav>
          <div class="push bar tools">
            <span class="warning">
              <Icon k="flask" />
              研究演示
            </span>
            <button title="数据与使用说明" aria-label="数据与使用说明" onClick={C.openHelp}>
              <Icon k="help" />
            </button>
            <button
              title="全屏展示"
              aria-label="全屏展示"
              onClick={() => C.fullscreen(document.documentElement)}
            >
              <Icon k="expand" />
            </button>
          </div>
        </div>
      </header>

      <main class="wrap">
        <div id="error" role="alert" hidden={C.error() === ""}>
          {C.error()}
        </div>
        <noscript>请启用 JavaScript 查看预先计算的胃镜分析结果。</noscript>

        {/* ============ REVIEW ============ */}
        <div id="review" hidden={C.tab() !== "review"}>
          <div class="bar title">
            <h1>胃镜视频复核</h1>
            <span id="current" ref={set("current")} class="meta"></span>
            <div class="push switch" id="mode" aria-label="回放模式">
              <button
                data-mode="track"
                class={C.mode() === "track" ? "active" : ""}
                aria-pressed={C.mode() === "track" ? "true" : "false"}
                onClick={() => C.goMode("track")}
              >
                病灶追踪
              </button>
              <button
                data-mode="view"
                class={C.mode() === "view" ? "active" : ""}
                aria-pressed={C.mode() === "view" ? "true" : "false"}
                onClick={() => C.goMode("view")}
              >
                视野质控
              </button>
            </div>
            <button class="action primary" id="playlist" onClick={C.togglePlaylist}>
              <Icon k={C.playingList() ? "pause" : "play"} />
              {C.playingList() ? "结束连播" : "连续播放"}
            </button>
          </div>

          <div class="workspace">
            <section id="player" ref={set("player")} class={C.large() ? "large" : ""}>
              <div id="stage" onClick={C.togglePlay}>
                <div id="media" ref={set("media")}>
                  <video
                    id="video"
                    ref={set("video")}
                    muted
                    playsinline
                    preload="metadata"
                    aria-label="当前胃镜片段"
                  ></video>
                  <div id="boxes" ref={set("boxes")}></div>
                </div>
                <div class="bar lens">
                  <span id="site" ref={set("site")}></span>
                  <span id="quality" ref={set("quality")} class="push"></span>
                </div>
                <span id="playingList" hidden={!C.playingList()}>连续播放中</span>
              </div>

              <div class="deck">
                <div class="bar controls">
                  <button
                    id="play"
                    ref={set("play")}
                    class="mint"
                    title="播放或暂停（空格）"
                    aria-label={C.paused() ? "播放" : "暂停"}
                  >
                    <Icon k={C.paused() ? "play" : "pause"} />
                  </button>
                  <button id="prev" ref={set("prev")} title="上一帧（←）" aria-label="上一帧" onClick={() => C.seekTo(C.pointer() - 1)}>
                    ❮
                  </button>
                  <button id="next" ref={set("next")} title="下一帧（→）" aria-label="下一帧" onClick={() => C.seekTo(C.pointer() + 1)}>
                    ❯
                  </button>
                  <span class="time" id="time" ref={set("time")}></span>
                  <div id="layers" class="switch push" aria-label="叠加图层">
                    <button data-mode="track" class={C.layer() === "track" ? "active" : ""} onClick={() => C.goLayer("track")}>
                      追踪框
                    </button>
                    <button data-mode="det" class={C.layer() === "det" ? "active" : ""} onClick={() => C.goLayer("det")}>
                      检测框
                    </button>
                    <button data-mode="raw" class={C.layer() === "raw" ? "active" : ""} onClick={() => C.goLayer("raw")}>
                      原画
                    </button>
                  </div>
                  <select aria-label="回放速度" id="speed" ref={set("speed")}>
                    <option value=".5">0.5×</option>
                    <option selected value="1">1.0×</option>
                    <option value="1.5">1.5×</option>
                    <option value="2">2.0×</option>
                  </select>
                  <button id="cinema" title="放大视频" aria-label="放大视频" onClick={() => C.fullscreen(refs.player)}>
                    <Icon k="expand" />
                  </button>
                </div>

                <div class="bar chartHeader">
                  <span class="dot"></span>
                  <span id="lineTitle" ref={set("lineTitle")}></span>
                  <strong id="score" ref={set("score")}></strong>
                  <span class="push" id="extra" ref={set("extra")}></span>
                  <button class="bookmarkKey" id="mark" onClick={C.toAnchor}>
                    标注帧
                  </button>
                </div>

                <div id="timeline">
                  <canvas id="chart" ref={set("chart")} width={1600} height={100}></canvas>
                  <div id="marks" ref={set("marks")}></div>
                  <input aria-label="视频播放位置" id="seek" ref={set("seek")} type="range" step={1} value={0} min={0} onInput={(e) => C.seekTo(+(e.target as HTMLInputElement).value)} />
                </div>
                <div id="ticks" ref={set("ticks")}></div>
              </div>
            </section>

            <aside>
              <section class="panel verify" id="verify" hidden={C.mode() === "view"}>
                <div class="bar heading">
                  <Icon k="grid" />
                  <h2>标注帧核对</h2>
                  <span class="push match">定位命中</span>
                </div>
                <div class="pair">
                  <div>
                    检测框 IoU
                    <strong id="diou" ref={set("diou")}></strong>
                  </div>
                  <div>
                    追踪框 IoU
                    <strong id="tiou" ref={set("tiou")}></strong>
                  </div>
                </div>
                <div class="bar key">
                  <span>模型输出</span>
                  <span>人工标注</span>
                  <button class="action push" id="jump" ref={set("jump")} onClick={C.toAnchor}>
                    回看标注帧
                  </button>
                </div>
                <p class="caption">IoU 表示两框交集与并集的面积比，达到 0.50 计为命中。每段仅一帧有标注，其余帧展示模型输出。</p>
              </section>

              <section class="panel anatomy" id="anatomy" hidden={C.mode() === "track"}>
                <div class="bar heading">
                  <Icon k="grid" />
                  <h2>标准视野覆盖</h2>
                  <div id="range" class="switch push" aria-label="覆盖范围">
                    <button data-mode="all" class={C.range() === "all" ? "active" : ""} onClick={() => C.goRange("all")}>
                      全片
                    </button>
                    <button data-mode="now" class={C.range() === "now" ? "active" : ""} onClick={() => C.goRange("now")}>
                      截至当前
                    </button>
                  </div>
                </div>
                <div class="summary bar">
                  <strong id="nSeen" ref={set("nSeen")}></strong>/ 22
                  <div class="meter">
                    <div id="meter" ref={set("meter")}></div>
                  </div>
                  <span id="missing" ref={set("missing")}></span>
                </div>
                <div class="anatomyLayout">
                  <div id="organ" ref={set("organ")}></div>
                  <div id="grid" ref={set("grid")}>
                    <For each={gridRows}>
                      {(row) => (
                        <div class="slot">
                          <span>{row.label}</span>
                          <For each={row.views}>
                            {(v) => (
                              <button id={v} onClick={() => C.seekTo(Math.round(C.clips[C.index()].seen[v] * C.clips[C.index()].fps))}>
                                {v}
                              </button>
                            )}
                          </For>
                        </div>
                      )}
                    </For>
                  </div>
                </div>
                <p class="caption">点击绿色视野回到首次稳定记录。未确认只表示该选段证据不足。</p>
              </section>

              <section class="panel clips">
                <div class="bar heading">
                  <Icon k="bookmark" />
                  <h2>精选片段</h2>
                  <span class="push meta" id="counter" ref={set("counter")}></span>
                </div>
                <div id="bookmarks">
                  <For each={C.clips}>
                    {(c, i) => (
                      <button
                        class={"clip" + (C.index() === i() ? " active" : "")}
                        aria-pressed={C.index() === i() ? "true" : "false"}
                        onClick={() => {
                          C.selectClip(i());
                          if (innerWidth < 960) refs.player.scrollIntoView({ block: "nearest" });
                        }}
                      >
                        <img src={art(c)} alt="" />
                        <span>
                          {title(i())}
                          <time>
                            {dur(c).toFixed(1)} 秒 · {c.frames.length} 帧
                          </time>
                        </span>
                        <span class="push clipScore">
                          <small>检测 IoU</small>
                          {c.detIoU.toFixed(3)}
                        </span>
                        <Icon k="play" />
                      </button>
                    )}
                  </For>
                </div>
                <div class="bar bottom">
                  <span>从 91 组留出序列中选取</span>
                  <button
                    id="compareBtn"
                    onClick={() => {
                      C.setGalleryLayer(C.layer() === "raw" ? "det" : C.layer());
                      C.goTab("gallery");
                    }}
                  >
                    查看标注对照 ›
                  </button>
                </div>
              </section>
            </aside>
          </div>

          <p class="note">
            <Icon k="info" />
            <span id="reviewNote">
              {C.mode() === "track"
                ? "四段均为定位命中示例，按 10 帧/秒回放。画面中的框只表示候选区域，不能据此诊断早癌。"
                : "每秒抽样 5 帧。两条曲线为 ResNet-50 整帧分类分数，与病灶定位独立。仅统计所选片段的视野。"}
            </span>
          </p>
        </div>

        {/* ============ GALLERY ============ */}
        <div id="gallery" hidden={C.tab() !== "gallery"}>
          <div class="bar title">
            <h1>标注帧对照</h1>
            <span class="meta">同一位置比较人工框与模型输出</span>
            <div id="galleryLayer" class="switch push">
              <button data-mode="det" class={C.galleryLayer() === "det" ? "active" : ""} onClick={() => C.setGalleryLayer("det")}>
                检测框
              </button>
              <button data-mode="track" class={C.galleryLayer() === "track" ? "active" : ""} onClick={() => C.setGalleryLayer("track")}>
                追踪框
              </button>
              <button data-mode="raw" class={C.galleryLayer() === "raw" ? "active" : ""} onClick={() => C.setGalleryLayer("raw")}>
                原画
              </button>
            </div>
          </div>
          <div class="bar key">
            <span>模型输出</span>
            <span>人工标注</span>
            <span class="meta">点击画面回到对应帧</span>
          </div>
          <div class="stills" id="stills">
            <For each={C.clips}>
              {(_, i) => <RefCard index={i} kind={C.galleryLayer} />}
            </For>
          </div>
          <p class="note">图像取自四段视频的标注帧。模型只定位病灶区域，数据没有为这些框单独提供病理分期。</p>
        </div>

        {/* ============ QC ============ */}
        <div id="qc" hidden={C.tab() !== "qc"}>
          <div class="title bar">
            <h1>片段质控报告</h1>
            <button id="export" class="push action" onClick={C.exportJSON}>
              导出 JSON
            </button>
            <button id="print" class="action" onClick={C.printNow}>
              打印 / PDF
            </button>
          </div>
          <QcReport />
        </div>

        {/* ============ RESULTS ============ */}
        <div id="results" hidden={C.tab() !== "results"}>
          <Results />
        </div>

        <footer>
          <span>Gastrol &nbsp; · &nbsp; 预计算回放 &nbsp; / &nbsp; 仅供研究，禁止临床使用</span>
          <button id="credits" onClick={C.openHelp}>
            影像来源与说明
          </button>
        </footer>
      </main>

      <dialog
        id="about"
        open={C.helpOpen()}
        onCancel={() => C.setHelpOpen(false)}
      >
        <div class="bar">
          <h2>回放与数据说明</h2>
          <button class="push" aria-label="关闭" onClick={C.closeHelp}>
            <Icon k="close" />
          </button>
        </div>
        <h3>如何演示</h3>
        <p>首页停在有人工标注的关键帧。选择"连续播放"从第一段开始轮播，或点击缩略图单独查看。空格播放或暂停，方向键逐帧移动。原始帧率未提供，本站按每秒 10 帧回放，时间均相对选段。</p>
        <h3>如何判读</h3>
        <p>检测框来自 Faster R-CNN MobileNetV3，分数门槛为 0.50。ByteTrack 可借助低分检测继续关联。追踪分数为当前关联的检测分数。短轨迹仅表示模型关联结果。人工框只显示在标注帧，每段仅此一帧可核对。模型分数未经校准，不能解释为患癌概率。</p>
        <p>"视野质控"使用 GastroHUN ConvNeXt-Tiny 每秒分析 5 帧。最近 5 个采样点至少 4 个画质合格、同一视野分数达到 0.70 才记录。两个 ResNet-50 仅用于展示整帧分类分数，图像分类与病灶框检测是独立任务。</p>
        <h3>视频与标注</h3>
        <p>
          Zeng Ziyi，<a href="https://doi.org/10.6084/m9.figshare.33142637.v1" target="_blank" rel="noreferrer">Images of gastric lesions v1</a>，Figshare，2026。
          <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>。本站选取四组连续帧，等比例缩放、编码为无声 MP4 并叠加模型输出及标注。影像与原始标注归原作者，作者未参与本演示。
        </p>
        <h3>模型和评估资料</h3>
        <p>
          视野评估使用 Bravo 等的 <a href="https://doi.org/10.1038/s41597-025-04401-5" target="_blank" rel="noreferrer">GastroHUN</a>，分类评估使用 Li 等的 <a href="https://doi.org/10.6084/m9.figshare.32056260.v2" target="_blank" rel="noreferrer">EndoWLI-NBI</a>。本页所有推理结果均为预计算数据，片段经过筛选，仅供研究演示。
        </p>
      </dialog>
    </>
  );
}
