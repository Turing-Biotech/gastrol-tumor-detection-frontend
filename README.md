# Gastrol

A front-end research demo (SolidJS 2 + Vite) for reviewing gastric endoscopy video with AI lesion localization, view coverage, and disease classification overlays. Everything on the page is precomputed; there is no backend and no model runs in the browser.

**Live:** https://turing-biotech.github.io/gastrol-tumor-detection-frontend/

> Research demonstration only. The model outputs are uncalibrated scores and must not be used for clinical decisions.

## What it shows

Gastrol plays back four short clips of gastric endoscopy and draws, over each frame, where the models place the lesion and whether the scope is on a usable view. Four tabs show the same data from different angles:

- **Review replay** (检查回放): frame-by-frame playback with detection and tracking boxes overlaid, a score timeline, and a stomach map of which standard views were covered.
- **Annotation comparison** (标注对照): stills at the human-annotated frame, model box next to the expert box, with IoU shown.
- **QC report** (质控报告): a per-clip quality control summary that exports to JSON or PDF.
- **Model evaluation** (模型评估): detection and tracking localization metrics plus a four-class disease table.

## Models and data

The overlays combine three separate tasks, each with its own model:

| Task | Model | Role |
|---|---|---|
| Lesion detection | Faster R-CNN (MobileNetV3) | per-frame boxes, score threshold 0.50 |
| Lesion tracking | ByteTrack | links detections into tracks, keeps low-score detections |
| View quality and scene | GastroHUN (ConvNeXt-Tiny) | analyzes 5 frames/s; records a view once quality and scene confidence clear the bar |
| Whole-frame classification | ResNet-50 x2 (EndoWLI-NBI) | whole-frame class scores for the disease view |

Image classification and lesion-box detection are independent tasks. The model scores are not calibrated and should not be read as a probability of cancer.

### Detection and tracking localization

Evaluated on 91 held-out sequences (92 annotated lesion boxes), a hit counting as model score >= 0.50 and box IoU >= 0.50:

| Metric | Value |
|---|---|
| Detection AP50 | 0.491 |
| Detection box hits | 39 / 92 |
| Detection frame hits | 39 / 91 |
| Tracking frame hits | 35 / 91 |

The review tab only shows the four example clips where both detection and tracking hit. Overall accuracy cannot be inferred from those four.

### Disease classification

Case-level four-class on the EndoWLI-NBI data (EGC = early gastric cancer, HGIN = high-grade intraepithelial neoplasia, LGIN = low-grade intraepithelial neoplasia, IM&CG = intestinal metaplasia with chronic gastritis):

| Cohort | Cases | Accuracy | Macro F1 | EGC recall |
|---|---|---|---|---|
| 5-fold cross-validation | 868 | 84.4% | 0.774 | 55.1% |
| Independent holdout | 130 | 82.3% | 0.725 | 68.0% |
| Original model, same holdout | 130 | 80.0% | 0.748 | 72.0% |

Per-case scores are averaged over the case's images. The evaluation data has no normal controls, no lesion boxes, and no per-frame pathology labels, so these results are internal to that public dataset. The classification data and the review clips come from different sources.

### View coverage (GastroHUN)

Measured over 389 clips from 32 patients:

| Model | Static-frame macro F1 | Short-sequence macro F1 | Coverage hit rate |
|---|---|---|---|
| Base | 0.871 | 0.554 | 339 / 389 |
| Fused | 0.873 | 0.578 | 333 / 389 |

Coverage hit rate only counts clips whose target view was recorded at least once. It does not estimate how many blind spots a full exam would miss.

## Run it locally

The project builds with Vite. Install the Node dependencies, then use the dev server or build the production site:

```sh
git clone https://github.com/Turing-Biotech/gastrol-tumor-detection-frontend.git
cd gastrol-tumor-detection-frontend
npm install

npm run dev        # dev server at http://localhost:3000
# or
npm run build      # tsc typecheck + vite build, output in dist/
npm run preview    # serve the production build locally
```

The build script also runs the TypeScript typecheck, so `npm run build` fails on any type error. `dist/` is what GitHub Pages serves.

## Repo layout

| Path | What it is |
|---|---|
| `index.html` | single page shell; mounts the Solid app into `#root` |
| `vite.config.ts` | Vite config, sets the `base` to the GitHub Pages sub-path |
| `src/App.tsx` | app root: header, nav, and the four views |
| `src/controller.ts` | the player engine and all user-driven state as Solid signals |
| `src/shared.ts` | view labels, organ SVG, chart drawing, report summaries |
| `src/icons.tsx` | inline SVG icon set |
| `src/types.ts` | shared TypeScript types |
| `src/data.js` | precomputed results, exported as the `GASTROL` module (clips, per-frame boxes, eval tables) |
| `src/data.d.ts` | type declarations for `GASTROL` |
| `src/screen.css` | player and workspace styling |
| `src/review.css` | review-specific styling |
| `public/logo.svg` | favicon and header mark |
| `public/videos/` | `clip-01` to `clip-04`, each a silent MP4 plus a poster JPG |
| `.github/workflows/deploy.yml` | builds on push and deploys to GitHub Pages |

## Data and model sources

- Video and annotations: Zeng Ziyi, *Images of gastric lesions v1*, Figshare, 2026. https://doi.org/10.6084/m9.figshare.33142637.v1 , CC BY 4.0. This site selected four continuous frame sets, scaled them proportionally, encoded them as silent MP4, and overlaid the model outputs and annotations. The footage and the original annotations belong to the author, who did not participate in this demo.
- View assessment: Bravo et al., GastroHUN. https://doi.org/10.1038/s41597-025-04401-5
- Classification evaluation: Li et al., EndoWLI-NBI. https://doi.org/10.6084/m9.figshare.32056260.v2

All inference results on this page are precomputed, the clips are curated, and the whole thing is a research demo.

---

# Gastrol

用于胃镜视频 AI 辅助复核的纯前端研究演示（SolidJS 2 + Vite）。页面上的全部结果都是预计算的，没有后端，浏览器里不运行任何模型。

**在线：** https://turing-biotech.github.io/gastrol-tumor-detection-frontend/

> 仅供研究演示。模型输出是未校准的分数，不得用于临床决策。

## 内容

Gastrol 回放四段胃镜短视频，在每帧上叠加模型认为的病灶位置，以及内窥镜当前视野是否清晰、是否在标准视野内。四个标签页从不同角度展示同一批数据：

- **检查回放**：逐帧播放，叠加检测框与追踪框，附分数时间线与标准视野覆盖的胃部示意。
- **标注对照**：在有人工标注的帧上把模型框与专家框并排，显示 IoU。
- **质控报告**：按片段的质控汇总，可导出 JSON 或 PDF。
- **模型评估**：检测与追踪定位指标，加四分类疾病分类表。

## 模型与数据

叠加层由三个相互独立的任务、各自的模型组成：

| 任务 | 模型 | 作用 |
|---|---|---|
| 病灶检测 | Faster R-CNN（MobileNetV3） | 逐帧检测框，分数门槛 0.50 |
| 病灶追踪 | ByteTrack | 把检测关联成轨迹，可保留低分检测 |
| 视野质量与场景 | GastroHUN（ConvNeXt-Tiny） | 每秒分析 5 帧；画质与场景置信度达标才记录该视野 |
| 整帧分类 | ResNet-50 x2（EndoWLI-NBI） | 疾病视图的整帧类别分数 |

图像分类与病灶框检测是独立任务。模型分数未校准，不能解释为患癌概率。

### 检测与追踪定位

在 91 组留出序列（92 个标注病灶框）上评估，命中定义为模型分数 >= 0.50 且框 IoU >= 0.50：

| 指标 | 数值 |
|---|---|
| 检测 AP50 | 0.491 |
| 检测框命中 | 39 / 92 |
| 检测命中帧 | 39 / 91 |
| 追踪命中帧 | 35 / 91 |

回放页只展示检测与追踪二者均命中的 4 段示例，不能据此推算整体准确率。

### 疾病分类

在 EndoWLI-NBI 数据上做病例级四分类（EGC 为早癌，HGIN 高级别上皮内瘤变，LGIN 低级别上皮内瘤变，IM&CG 肠化生伴慢性胃炎）：

| 队列 | 病例 | 准确率 | 宏平均 F1 | 早癌召回 |
|---|---|---|---|---|
| 五折交叉验证 | 868 | 84.4% | 0.774 | 55.1% |
| 独立留出 | 130 | 82.3% | 0.725 | 68.0% |
| 原模型 · 同一留出集 | 130 | 80.0% | 0.748 | 72.0% |

每个病例对多张图像的分数取平均。评估数据缺少正常对照、病灶框和逐帧病理标注，结果仅限该公开数据内部。四分类数据与回放视频来源不同。

### 视野覆盖（GastroHUN）

在 32 例患者的 389 个片段上测量：

| 模型 | 静帧宏 F1 | 短序列宏 F1 | 记录命中率 |
|---|---|---|---|
| 原模型 | 0.871 | 0.554 | 339 / 389 |
| 融合模型 | 0.873 | 0.578 | 333 / 389 |

记录命中率只统计目标视野曾被记录过的片段，无法据此估算完整检查的盲区减少量。

## 本地运行

项目用 Vite 构建。先安装 Node 依赖，然后用开发服务器或构建生产站点：

```sh
git clone https://github.com/Turing-Biotech/gastrol-tumor-detection-frontend.git
cd gastrol-tumor-detection-frontend
npm install

npm run dev        # 开发服务器 http://localhost:3000
# 或
npm run build      # tsc 类型检查 + vite 构建，输出到 dist/
npm run preview    # 本地运行生产构建
```

构建脚本会先跑 TypeScript 类型检查，所以 `npm run build` 遇类型错误会直接失败。GitHub Pages 发布的就是 `dist/`。

## 目录结构

| 路径 | 说明 |
|---|---|
| `index.html` | 单页外壳，把 Solid 应用挂载进 `#root` |
| `vite.config.ts` | Vite 配置，`base` 设为 GitHub Pages 子路径 |
| `src/App.tsx` | 应用根：页眉、导航与四个视图 |
| `src/controller.ts` | 播放器引擎与全部用户状态（Solid 信号） |
| `src/shared.ts` | 视野标签、器官 SVG、图表绘制、报告汇总 |
| `src/icons.tsx` | 内联 SVG 图标集 |
| `src/types.ts` | 共享 TypeScript 类型 |
| `src/data.js` | 预计算结果，以 `GASTROL` 模块导出（片段、逐帧框、评估表） |
| `src/data.d.ts` | `GASTROL` 的类型声明 |
| `src/screen.css` | 播放器与工作区样式 |
| `src/review.css` | 复核相关样式 |
| `public/logo.svg` | 图标与页眉标识 |
| `public/videos/` | `clip-01` 至 `clip-04`，每段无声 MP4 加一张海报 JPG |
| `.github/workflows/deploy.yml` | 推送时构建并发布到 GitHub Pages |

## 数据与模型来源

- 视频与标注：Zeng Ziyi，*Images of gastric lesions v1*，Figshare，2026。https://doi.org/10.6084/m9.figshare.33142637.v1 ，CC BY 4.0。本站选取四组连续帧，等比例缩放、编码为无声 MP4 并叠加模型输出与标注。影像与原始标注归原作者，作者未参与本演示。
- 视野评估：Bravo 等，GastroHUN。https://doi.org/10.1038/s41597-025-04401-5
- 分类评估：Li 等，EndoWLI-NBI。https://doi.org/10.6084/m9.figshare.32056260.v2

本页所有推理结果均为预计算，片段经过筛选，整体为研究演示。
