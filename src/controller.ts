// Controller: ports the imperative video engine from the original demo.js.
// User-driven state lives in Solid signals (the single source of truth for the
// static/reactive DOM). The genuinely imperative machinery (the <video>
// element, the overlay canvas, per-frame readouts) runs here off bound refs.
import { createSignal } from "solid-js";
import { GASTROL } from "./data.js";
import { secs, num, title, art, dur, label, paintOrgan, drawChart, summaryOf } from "./shared.js";
import type { TabId, Mode, Layer, Range, CohortKey, Clip } from "./types";

export const data = GASTROL;
export const clips = GASTROL.clips;
export const report = GASTROL.report;
export const summary = (i = index()) => summaryOf(i);

// --- state (signals) ---------------------------------------------------------
const query = new URLSearchParams(location.search);

export const [tab, setTab] = createSignal<TabId>("review");
export const [mode, setMode] = createSignal<Mode>("track");
export const [layer, setLayer] = createSignal<Layer>("track");
export const [range, setRange] = createSignal<Range>("all");
export const [galleryLayer, setGalleryLayer] = createSignal<Layer>("det");
export const [cohort, setCohort] = createSignal<CohortKey>("oof");
export const [index, setIndex] = createSignal(0);
export const [pointer, setPointer] = createSignal(0);
export const [paused, setPaused] = createSignal(true);
export const [playingList, setPlayingList] = createSignal(false);
export const [error, setError] = createSignal("");
export const [large, setLarge] = createSignal(false);
export const [helpOpen, setHelpOpen] = createSignal(false);

let item = clips[0];
let loaded = false;
let pending = 0;

// --- ref bag (bound from App in onMount) -------------------------------------
export interface Refs {
  video: HTMLVideoElement;
  media: HTMLDivElement;
  boxes: HTMLDivElement;
  chart: HTMLCanvasElement;
  marks: HTMLDivElement;
  seek: HTMLInputElement;
  prev: HTMLButtonElement;
  next: HTMLButtonElement;
  play: HTMLButtonElement;
  time: HTMLSpanElement;
  site: HTMLSpanElement;
  quality: HTMLSpanElement;
  score: HTMLElement;
  extra: HTMLSpanElement;
  nSeen: HTMLElement;
  meter: HTMLDivElement;
  missing: HTMLSpanElement;
  current: HTMLSpanElement;
  counter: HTMLSpanElement;
  diou: HTMLElement;
  tiou: HTMLElement;
  jump: HTMLButtonElement;
  grid: HTMLDivElement;
  player: HTMLElement;
  speed: HTMLSelectElement;
  lineTitle: HTMLSpanElement;
  ticks: HTMLDivElement;
  errorEl: HTMLDivElement;
  organ: HTMLElement;
}
let R: Refs;

function resizeBoxes() {
  const m = R.media;
  const s = Math.min(m.clientWidth / item.w, m.clientHeight / item.h);
  const w = item.w * s,
    h = item.h * s;
  Object.assign(R.boxes.style, {
    left: (m.clientWidth - w) / 2 + "px",
    top: (m.clientHeight - h) / 2 + "px",
    width: w + "px",
    height: h + "px",
  });
}

function render(n: number) {
  const p = Math.max(0, Math.min(item.frames.length - 1, n));
  setPointer(p);
  const f = item.frames[p];
  const t = p / item.fps;
  const r = item.samples[Math.floor(p / 2)];
  const anchor = p === item.anchor;
  const tracking = mode() === "track";

  R.time.innerHTML = secs(R.video.ended ? dur(item) : t) + " <b>/ " + secs(dur(item)) + "</b>";
  R.seek.value = String(p);
  R.prev.disabled = p === 0;
  R.next.disabled = p === item.frames.length - 1;
  R.boxes.innerHTML = overlay(item, p, layer(), true);
  R.site.textContent = tracking
    ? title(index()) + "  ·  " + (p + 1) + " / " + item.frames.length
    : r.conf >= 0.7 && r.good
      ? label(r.view)
      : "视野待确认";
  R.quality.textContent = anchor
    ? "人工标注帧"
    : tracking
      ? layer() === "raw"
        ? "原始画面"
        : layer() === "det"
          ? "检测框 " + f.det.length + " 个"
          : "ByteTrack  ·  T" + f.track[5]
      : r.good
        ? "画质通过"
        : "画质未通过";
  R.score.textContent = (tracking ? f.track[4] : r.egc).toFixed(3);
  R.extra.textContent = tracking ? "" : "微调 " + r.tuned.toFixed(3);

  if (!tracking) {
    let count = 0;
    let cur = 0;
    for (const v of item.views) {
      const yes = item.seen[v] <= (range() === "now" ? t : dur(item));
      const el = R.grid.querySelector("#" + v) as HTMLButtonElement | null;
      if (el) {
        el.disabled = !yes;
        el.classList.toggle("hit", yes);
        el.classList.toggle("current", r.good && r.conf >= 0.7 && r.view === v);
      }
      count += Number(yes);
      if (r.good && r.conf >= 0.7 && r.view === v) cur = Number(v[1]);
    }
    R.nSeen.textContent = String(count);
    R.meter.style.width = (count / 22) * 100 + "%";
    R.missing.textContent = 22 - count + " 个未确认";
    paintOrgan(R.organ, cur, R.grid);
  }
}

// overlay boxes (kept imperative: cheap innerHTML over the live frame).
// innerHTML is safe here: every interpolated value is a number we computed
// from the static precomputed data (box coords, IoU, score, frame index) --
// there is no user-provided content flowing in.
function boxEl(b: number[], gold = false, text = "") {
  const [x, y, x2, y2] = b;
  const pos = "left:" + 100 * x + "%;top:" + 100 * y + "%;width:" + 100 * (x2 - x) + "%;height:" + 100 * (y2 - y) + "%";
  return '<div class="box' + (gold ? " gold" : "") + (y < 0.14 ? " down" : "") + '" style="' + pos + '">' + (text ? "<b>" + text + "</b>" : "") + "</div>";
}
export function overlay(c: Clip, n: number, kind: Layer, caption: boolean) {
  if (kind === "raw") return "";
  const f = c.frames[n];
  let html =
    kind === "track"
      ? boxEl(f.track, false, caption ? "T" + f.track[5] + " · " + f.track[4].toFixed(2) : "")
      : f.det.map((b) => boxEl(b, false, caption ? "D · " + b[4].toFixed(2) : "")).join("");
  if (n === c.anchor) html += boxEl(c.reference, true);
  return html;
}

function state() {
  setPaused(R.video.paused);
}

// Update the anatomy grid buttons' tooltips for the active clip's seen views.
export function setGridTitles(c: Clip) {
  for (const v of c.views) {
    const el = R.grid.querySelector("#" + v) as HTMLButtonElement | null;
    if (el) el.title = label(v) + (v in c.seen ? " · " + secs(c.seen[v]) : " · 未确认");
  }
}

function play() {
  R.video.play().catch((e) => {
    if (e.name !== "AbortError") setError("视频无法播放，请确认已完整解压并使用支持 MP4 的浏览器。");
  });
}
export function pause() {
  goPlaylist(false);
  R.video.pause();
}
export function seekTo(n: number) {
  pause();
  pending = Math.max(0, Math.min(n, item.frames.length - 1));
  if (loaded) R.video.currentTime = pending / item.fps;
  render(pending);
}
export function togglePlay() {
  if (!R.video.paused) pause();
  else {
    if (R.video.ended || pointer() === item.frames.length - 1) seekTo(0);
    play();
  }
}
function tick(_now: number, metadata?: { mediaTime: number }) {
  if (!R.video.paused && loaded && !R.video.seeking) {
    const t = metadata ? metadata.mediaTime : R.video.currentTime;
    const n = Math.floor(t * item.fps + 0.0001);
    if (n !== pointer()) render(n);
  }
  if (!R.video.paused) requestTick();
}
let frameRequest: number | null = null;
function requestTick() {
  const v = R.video as HTMLVideoElement & {
    requestVideoFrameCallback?: (cb: (now: number, md: { mediaTime: number }) => void) => number;
    cancelVideoFrameCallback?: (h: number) => void;
  };
  if (v.requestVideoFrameCallback) {
    if (frameRequest !== null) v.cancelVideoFrameCallback!(frameRequest);
    frameRequest = v.requestVideoFrameCallback(tick);
  } else {
    if (frameRequest !== null) cancelAnimationFrame(frameRequest);
    frameRequest = requestAnimationFrame(() => tick(0));
  }
}

export function selectClip(i: number, auto = false) {
  R.video.pause();
  goPlaylist(auto);
  setIndex(i);
  item = clips[i];
  loaded = false;
  pending = auto ? 0 : item.anchor;
  setError("");
  R.current.textContent = title(i) + "  /  " + clips.length + " 段";
  R.counter.textContent = num(i) + " / " + num(clips.length - 1);
  R.diou.textContent = item.detIoU.toFixed(3);
  R.tiou.textContent = item.trackIoU.toFixed(3);
  R.jump.textContent = "标注帧 " + secs(item.anchor / item.fps);
  R.seek.max = String(item.frames.length - 1);
  R.video.poster = art(item);
  R.video.onloadedmetadata = () => {
    loaded = true;
    R.video.currentTime = pending / item.fps;
    R.video.playbackRate = Number(R.speed.value);
    if (playingList()) play();
  };
  R.video.src = "videos/" + item.name + ".mp4";
  R.video.load();
  resizeBoxes();
  drawChart(R, item, mode());
  setGridTitles(item);
  render(pending);
  state();
}

export function goMode(m: Mode) {
  setMode(m);
  drawChart(R, item, m);
  render(pointer());
}
export function goLayer(l: Layer) {
  setLayer(l);
  render(pointer());
}
export function goRange(r: Range) {
  setRange(r);
  render(pointer());
}
export function goTab(which: TabId) {
  if (which !== "review") pause();
  setTab(which);
  if (which === "review") resizeBoxes();
  window.scrollTo(0, 0);
}
function goPlaylist(on: boolean) {
  setPlayingList(on);
}
export function toAnchor() {
  if (layer() === "raw") goLayer("track");
  seekTo(item.anchor);
}
export function togglePlaylist() {
  if (playingList()) pause();
  else selectClip(0, true);
}
export function openHelp() {
  pause();
  setHelpOpen(true);
}
export function closeHelp() {
  setHelpOpen(false);
}
export function exportJSON() {
  const a = document.createElement("a");
  const url = URL.createObjectURL(new Blob([JSON.stringify(summary(), null, 2)], { type: "application/json" }));
  a.href = url;
  a.download = "Gastrol-" + item.name + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
export function printNow() {
  window.print();
}

export function init(refs: Refs) {
  R = refs;
  new ResizeObserver(resizeBoxes).observe(R.media);

  R.video.onplaying = () => {
    state();
    requestTick();
  };
  R.video.onpause = state;
  R.video.onseeked = () => {
    if (loaded && !R.video.seeking) {
      render(Math.floor(R.video.currentTime * item.fps + 0.0001));
      if (!R.video.paused) requestTick();
    }
  };
  R.video.onended = () => {
    if (playingList()) selectClip((index() + 1) % clips.length, true);
    else {
      state();
      render(item.frames.length - 1);
    }
  };
  R.video.onerror = () => {
    goPlaylist(false);
    setError("视频载入失败。请保留 videos 文件夹，并使用支持 H.264 的浏览器。");
  };
  R.speed.onchange = (e) => {
    R.video.playbackRate = +(e.target as HTMLSelectElement).value;
  };

  // keyboard
  document.onkeydown = (e) => {
    const tag = e.target instanceof Element ? e.target.tagName : "";
    if (e.key === "Escape") setLarge(false);
    if (
      tab() !== "review" ||
      helpOpen() ||
      e.ctrlKey ||
      e.altKey ||
      e.metaKey ||
      ["INPUT", "SELECT"].includes(tag)
    )
      return;
    if (e.code === "Space" && tag !== "BUTTON") {
      e.preventDefault();
      togglePlay();
    }
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      seekTo(pointer() + (e.key === "ArrowLeft" ? -1 : 1));
    }
  };

  // initial clip / mode / tab from query string
  const initial = Number(query.get("clip")) - 1;
  selectClip(Number.isInteger(initial) && clips[initial] ? initial : 0);
  goMode(query.get("mode") === "view" ? "view" : "track");
  if (["qc", "gallery", "results"].includes(query.get("tab")!)) goTab(query.get("tab") as TabId);

  return () => {
    R.video.pause();
    document.onkeydown = null;
  };
}

// Fullscreen for #player (or the whole document). Falls back to the .large
// class when the fullscreen API is unavailable, matching the original.
export async function fullscreen(el: HTMLElement) {
  if (document.fullscreenElement) {
    await document.exitFullscreen();
    return;
  }
  if (el.classList.contains("large")) {
    el.classList.remove("large");
    return;
  }
  try {
    await el.requestFullscreen();
  } catch {
    if (el === R.player) setLarge((v) => !v);
    else setError("请使用浏览器全屏模式。");
  }
}
