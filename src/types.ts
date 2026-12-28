// A box is a normalized quad [x, y, x2, y2, score] (track carries a 6th
// element: the tracker id).
export type Box = number[];

export interface Frame {
  track: Box;
  det: Box[];
}

export interface Sample {
  t: number;
  good: boolean;
  view: string;
  conf: number;
  egc: number;
  tuned: number;
}

export interface Clip {
  name: string;
  w: number;
  h: number;
  fps: number;
  anchor: number;
  reference: Box;
  detIoU: number;
  trackIoU: number;
  frames: Frame[];
  views: string[];
  seen: Record<string, number>;
  samples: Sample[];
}

export interface Cohort {
  n: number;
  accuracy: number;
  macro_f1: number;
  per_class_f1: number[];
  confusion: number[][];
  egc_auc: number;
  egc_ap: number;
  egc_recall: number;
  egc_specificity: number;
  egc_precision: number;
  brier: number;
}

export interface Report {
  oof: Cohort;
  pilot: Cohort;
  test: Cohort;
  labels: string[];
  anatomy: {
    image: { base: number; model: number };
    sequence: { base: number; model: number };
  };
  coverage: {
    clips: number;
    patients: number;
    base: { hits: number; silent: number };
    fused: { hits: number; silent: number };
  };
}

export interface GastrolData {
  clips: Clip[];
  report: Report;
}

export type TabId = "review" | "gallery" | "qc" | "results";
export type Mode = "track" | "view";
export type Layer = "track" | "det" | "raw";
export type Range = "all" | "now";
export type CohortKey = "oof" | "test" | "pilot";
