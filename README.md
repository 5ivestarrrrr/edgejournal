# Edge Trading Journal

A professional trading journal built with React + Vite. Dark mode, localStorage persistence, no backend required.

## Features

- **Dashboard** — P&L stats, equity curve, monthly calendar heatmap, trade breakdown pie chart, model performance table
- **Pre-Market Plan** — Daily bias, economic events, game plan, chart screenshots
- **Trading Journal** — Full trade log with checklists, confluences, screenshots, linked plans
- **Reflections** — Daily/Weekly/Monthly/Quarterly review with period stats
- **System** — Manage models, checklists, export/import JSON backup

## Quick Start

```bash
npm install
npm run dev
```

## Deploy to Vercel via GitHub

1. Push this folder to a GitHub repository
2. Go to [vercel.com](https://vercel.com) → New Project → Import your repo
3. Framework preset: **Vite**
4. Build command: `npm run build`
5. Output directory: `dist`
6. Click Deploy

No environment variables needed. All data is stored in the browser's localStorage.

## Project Structure

```
trading-journal/
├── index.html          # Entry HTML with Roboto Mono font
├── vite.config.js      # Vite + React config
├── vercel.json         # SPA routing rewrite
├── package.json
└── src/
    ├── main.jsx        # React root
    └── App.jsx         # Entire application (single file)
```

## Data

- All data lives in `localStorage` under these keys: `trades`, `plans`, `reflections`, `models`, `riskCriteria`, `tradeCriteria`, `accountName`
- Export a JSON backup regularly from the **System** tab
- Import any backup to restore — the page reloads with your data

## Customization

- **Models**: Add/remove from System tab — used in trade log dropdown
- **Risk checklist**: Criteria added in System, appear as expandable checklist in Log Trade panel
- **Trade checklist**: Same pattern — add criteria in System, used per trade
- **Account name**: Editable in top-right of Dashboard
