import { createMemo } from "solid-js";
import * as C from "./controller";
import type { CohortKey } from "./types";

const percent = (n: number) => (100 * n).toFixed(1) + "%";
const sum = (row: number[]) => row.reduce((a, b) => a + b, 0);

const HINT: Record<CohortKey, string> = {
  oof: "每个病例仅计入一次折外预测",
  pilot: "原小样本分类头 · 130 例",
  test: "全量微调模型 · 130 例",
};

export function Results() {
  const r = C.report;
  const m = createMemo(() => r[C.cohort()]);
  const cm = createMemo(() => m().confusion);
  const labels = r.labels;

  const stats = createMemo(() => [
    ["评估病例", m().n],
    ["四分类准确率", percent(m().accuracy)],
    ["宏平均 F1", m().macro_f1.toFixed(3)],
    ["早癌召回率", percent(m().egc_recall)],
  ]);

  const cohortBtns: [CohortKey, string][] = [
    ["oof", "五折交叉验证"],
    ["test", "独立留出"],
    ["pilot", "原模型 · 同一留出集"],
  ];
  const c = r.coverage;

  return (
    <>
      <div class="title bar">
        <h1>病灶定位评估</h1>
        <span class="meta">Faster R-CNN · 91 组留出序列</span>
      </div>
      <section class="panel">
        <div class="metrics">
          <div>
            检测 AP50
            <b>0.491</b>
          </div>
          <div>
            检测框命中
            <b>39 / 92</b>
          </div>
          <div>
            检测命中帧
            <b>39 / 91</b>
          </div>
          <div>
            追踪命中帧
            <b>35 / 91</b>
          </div>
        </div>
        <p class="caption">
          91 个标注帧共有 92 个病灶框。按检测分数 ≥ 0.50、IoU ≥ 0.50 统计检测命中，追踪按输出框 IoU ≥ 0.50 统计。回放页只选取二者均命中的 4 个示例，不能由此推算整体准确率。
        </p>
      </section>

      <div class="title bar">
        <h1>疾病分类评估</h1>
        <span class="meta">EndoWLI-NBI &nbsp; / &nbsp; 病例级四分类</span>
      </div>
      <div class="bar options">
        <div class="switch" id="cohorts">
          {cohortBtns.map(([key, txt]) => (
            <button
              data-key={key}
              class={C.cohort() === key ? "active" : ""}
              aria-pressed={C.cohort() === key ? "true" : "false"}
              onClick={() => C.setCohort(key)}
            >
              {txt}
            </button>
          ))}
        </div>
        <span id="cohortHint" class="push">{HINT[C.cohort()]}</span>
      </div>

      <div id="stats">
        {stats().map(([n, v]) => (
          <div>
            {n}
            <strong>{v}</strong>
          </div>
        ))}
      </div>

      <div class="resultsGrid">
        <section class="panel">
          <div class="bar heading">
            病例分类结果
          </div>
          <div id="matrix">
            <table>
              <thead>
                <tr>
                  <th>真实 ＼ 预测</th>
                  {labels.map((l) => (
                    <th>{l}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {cm().map((row, i) => (
                  <tr>
                    <th>{labels[i]}</th>
                    {row.map((v, j) => (
                      <td
                        style={{
                          background:
                            "rgba(" +
                            (i === j ? "35,177,150," : "213,125,53,") +
                            (.065 + (0.55 * v) / sum(row)) +
                            ")",
                        }}
                      >
                        {v}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p class="caption" id="matrixNote">
            {sum(cm()[0])} 个早癌病例中，{cm()[0][0]} 个分类正确，{cm()[0][1]} 个被归为 HGIN。
          </p>
        </section>

        <section class="panel">
          <div class="bar heading">
            各类别召回率
          </div>
          <div id="classes">
            {cm().map((row, i) => {
              const rate = row[i] / sum(row);
              return (
                <div class="bar">
                  <span>{labels[i]}</span>
                  <div class="meter">
                    <div style={{ width: 100 * rate + "%" }}></div>
                  </div>
                  <small>
                    {row[i]} / {sum(row)}
                  </small>
                  <b>{percent(rate)}</b>
                </div>
              );
            })}
          </div>
          <p class="caption">EGC 为早癌，HGIN 和 LGIN 分别为高级别和低级别上皮内瘤变，IM&amp;CG 为肠化生伴慢性胃炎。</p>
        </section>
      </div>

      <section class="panel validation">
        <div class="bar heading">
          胃内视野记录
          <span class="push meta">GastroHUN</span>
        </div>
        <div id="compare">
          <table>
            <thead>
              <tr>
                <th>模型</th>
                <th>静帧宏 F1</th>
                <th>短序列宏 F1</th>
                <th>记录命中率</th>
              </tr>
            </thead>
            <tbody>
              {(["base", "model"] as const).map((k, i) => {
                const n = i ? c.fused.hits : c.base.hits;
                return (
                  <tr>
                    <th>{i ? "融合模型" : "原模型"}</th>
                    <td>{r.anatomy.image[k].toFixed(3)}</td>
                    <td>{r.anatomy.sequence[k].toFixed(3)}</td>
                    <td>
                      {percent(n / c.clips)} ({n}/{c.clips})
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p class="caption">静帧与序列宏 F1 基于四人一致子集。记录命中率只统计目标视野曾被记录的片段，无法据此估算完整检查的盲区减少量。</p>
      </section>

      <p class="note">
        各病例对多张图像的分数取平均。数据缺少正常对照、病灶框和逐帧病理标注，结果仅限公开数据内部评估。四分类评估数据与回放视频来源不同。
      </p>
    </>
  );
}
