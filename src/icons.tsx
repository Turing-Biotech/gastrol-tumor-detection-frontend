// Icons ported from the original shared.js. Rendered as inline SVG paths.
const PATHS: Record<string, string> = {
  screen: "M4 4h16a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V6a2 2 0 012-2M9 21h6M10 8l5 3-5 3z",
  chart: "M4 19h16M6 15v-5m6 5V4m6 11V8",
  grid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  flask: "M9 3h6M10 3v7l-6 9q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8",
  expand: "M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6",
  close: "M6 6l12 12M6 18L18 6",
  help: "M3 12a9 9 0 1018 0 9 9 0 10-18 0M9 9a3 3 0 115 2q-2 1-2 3m0 2.8v.2",
  info: "M3 12a9 9 0 1018 0 9 9 0 10-18 0M12 11v5m0-8v.3",
  bookmark: "M6 3h12v18l-6-4-6 4z",
  reset: "M4 10a8 8 0 118 10 8 8 0 01-7-4M4 4v6h6",
  back: "M4 9a9 9 0 117 12 9 9 0 01-6-3M4 4v5h5M14 9h-4v3h2a2 2 0 100 4h-2",
  forward: "M20 9a9 9 0 10-7 12 9 9 0 007-3M20 4h-5v5M10 9h4v3h-2a2 2 0 110 4h2",
  play: "M6 4l14 8-14 8z",
  pause: "M6 4h4v16H6zM14 4h4v16h-4",
};

export function Icon({ k }: { k: string }) {
  const playPause = k === "play" || k === "pause";
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill={playPause ? "currentColor" : "none"}
      stroke="currentColor"
      stroke-width={1.7}
      stroke-linejoin="round"
      stroke-linecap="round"
    >
      <path d={PATHS[k]} />
    </svg>
  );
}
