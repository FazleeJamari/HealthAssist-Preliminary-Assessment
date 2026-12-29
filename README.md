# HealthAssist – ISP543 Medical Expert System

Open `index.html` (double-click, or VS Code "Live Server"). No install or build step.

| File | What to edit it for |
|---|---|
| `js/data.js` | Rules 1–65, severity weights, disease descriptions, advice text |
| `js/engine.js` | Forward chaining + backward chaining (port of your Python engine) |
| `js/explain.js` | HOW trace and WHY proof rendering |
| `js/ecg.js` | The animated ECG monitor |
| `js/app.js` | Screens, tabs, buttons, result layout |
| `css/style.css` | Theme tokens at the top (`:root`), then layout and motion |

Notes
- Severity weights come from `ISP_543_DATASET_merged.xlsx`.
- Advice rules 54, 58 and 62 use short names (Hepatitis, Piles, Vertigo (PPV)); `ALIAS` in `data.js` maps the diagnosis names to them.
- Triage bands: LOW < 15, MODERATE 15–18, HIGH ≥ 19 (rules 37–39).

## Info page
`info.html` + `js/info.js` + `css/info.css` – browse all diseases and symptoms. It reads everything from `js/data.js`, so editing a rule there updates both pages. "Check these symptoms" opens the checker with those symptoms pre-selected (`index.html?symptoms=a,b,c`).
