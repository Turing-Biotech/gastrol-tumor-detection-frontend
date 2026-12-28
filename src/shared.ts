// Shared pure helpers, ported from the original shared.js + demo.js.
import { GASTROL } from "./data.js";
import type { Clip, Mode } from "./types";
import type { Refs } from "./controller";

const clips = GASTROL.clips;

export const fmt = (s: number) =>
  [Math.floor(s / 60), Math.floor(s % 60)].map((n) => String(n).padStart(2, "0")).join(":");
export const secs = (t: number) => fmt(t) + "." + (Math.round(t * 10) % 10);
export const num = (i: number) => String(i + 1).padStart(2, "0");
export const title = (i: number) => "片段 " + num(i);
export const art = (c: Clip) => "videos/" + c.name + ".jpg";
export const dur = (c: Clip) => c.frames.length / c.fps;

export const zones = ["胃窦", "胃体下部", "胃体中上部", "胃底贲门", "胃体反转位", "胃角"];
export const walls: Record<string, string> = { A: "前壁", P: "后壁", L: "小弯", G: "大弯" };
export const label = (v: string) => (v === "OTHER" ? "其他视野" : zones[Number(v[1]) - 1] + " · " + walls[v[0]]);

// Stomach outline + region anchors, verbatim from the original.
const ORGAN_OUTLINE =
  "M56 5 C56 30 61 37 72 44 C106 9 145 54 140 108 C137 161 101 199 59 189 C36 184 30 165 15 174 L6 155 C34 137 44 162 65 143 Q83 121 74 95 C67 70 40 60 39 5";
const ORGAN_SPOTS = [
  [49, 172],
  [100, 148],
  [119, 102],
  [101, 54],
  [89, 81],
  [65, 127],
];

// Build the organ SVG markup once (called from App for #organ).
export function organMarkup() {
  return (
    '<svg viewBox="0 0 155 208" role="img" aria-label="胃部区域及各视野覆盖示意">' +
    '<defs><linearGradient id="tissue" x2="1" y2="1"><stop stop-color="#264658"/><stop offset="1" stop-color="#132939"/></linearGradient></defs>' +
    '<path d="' + ORGAN_OUTLINE + '" fill="url(#tissue)" stroke="#7696a7" stroke-width="2"/>' +
    '<path d="M72 44 Q82 56 75 64 M78 78 Q104 96 131 80 M76 114 Q101 131 133 128 M69 139 Q91 157 103 175 M45 152 L42 181" fill="none" stroke="#688796" stroke-dasharray="3 4"/>' +
    '<g id="regions">' +
    ORGAN_SPOTS.map(
      ([x, y], i) =>
        '<g id="zone' + (i + 1) + '" transform="translate(' + x + " " + y + ')">' +
        '<title>' + zones[i] + "</title>" +
        '<circle r="12"/><text text-anchor="middle" y="4.5">' + (i + 1) + "</text></g>"
    ).join("") +
    "</g></svg>"
  );
}

// Mark organ zones as hit / current. Counts the `.hit` buttons already
// toggled on the grid rows by render() (matches the original paintOrgan,
// which read them via #grid).
export function paintOrgan(el: HTMLElement, cur: number, grid: HTMLElement) {
  const rows = grid.querySelectorAll<HTMLElement>(".slot");
  for (let i = 1; i <= 6; i++) {
    const zone = el.querySelector<SVGGElement>("#zone" + i);
    const row = rows[i - 1];
    if (!zone || !row) continue;
    const n = row.querySelectorAll(".hit").length;
    zone.classList.toggle("hit", n > 0);
    zone.classList.toggle("current", cur === i);
    const note = zones[i - 1] + " 已记录 " + n + " / " + (i > 4 ? 3 : 4) + " 个视野";
    const t = zone.querySelector("title");
    if (t && t.textContent !== note) t.textContent = note;
  }
}

// Score timeline on the canvas, ported from the original drawChart.
export function drawChart(R: Refs, item: Clip, m: Mode) {
  const canvas = R.chart;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.width,
    h = canvas.height;
  const x = (i: number) => (i / (item.frames.length - 1)) * w;
  const y = (v: number) => h - 6 - v * (h - 12);
  ctx.clearRect(0, 0, w, h);
  ctx.setLineDash([9, 8]);
  ctx.strokeStyle = "#768ca7";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, y(0.5));
  ctx.lineTo(w, y(0.5));
  ctx.stroke();
  ctx.setLineDash([]);
  const curve = (list: number[], color: string) => {
    ctx.beginPath();
    list.forEach((v, i) => ctx[i ? "lineTo" : "moveTo"](x(i), y(v)));
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.stroke();
  };
  if (m === "track") {
    curve(item.frames.map((f) => f.track[4]), "#54dfc3");
  } else {
    const series = (k: "egc" | "tuned") => item.frames.map((_, i) => item.samples[Math.floor(i / 2)][k]);
    curve(series("tuned"), "#c29cff");
    curve(series("egc"), "#54dfc3");
  }
  R.marks.innerHTML = '<span style="left:' + (100 * x(item.anchor) / w) + '%"></span>';
  R.lineTitle.textContent = m === "track" ? "追踪分数" : "原模型 EGC";
  R.ticks.innerHTML = Array.from(
    { length: 5 },
    (_, k) => "<span>" + (((item.frames.length - 1) * k) / item.fps / 4).toFixed(1) + " s</span>"
  ).join("");
}

// QC summary object, ported from the original summary().
export function summaryOf(i: number) {
  const item = clips[i];
  return {
    clip: title(i),
    format: "10 fps 回放，原始帧率未知",
    durationSeconds: dur(item),
    frames: item.frames.length,
    referenceFrameNumber: item.anchor + 1,
    referenceSeconds: item.anchor / item.fps,
    detectionIoU: item.detIoU,
    trackingIoU: item.trackIoU,
    goodSamples: item.samples.filter((s) => s.good).length,
    samples: item.samples.length,
    analysisHz: 5,
    firstStableSeconds: item.seen,
    unconfirmed: item.views.filter((v) => !(v in item.seen)),
    source: "Zeng Ziyi, Images of gastric lesions v1, doi:10.6084/m9.figshare.33142637.v1, CC BY 4.0",
    note: "仅标注帧可验证病灶定位。预选片段仅供研究，禁止临床使用。",
  };
}
