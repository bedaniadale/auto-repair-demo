# TorqueDesk

A job board for an independent auto repair shop, built as a demo you can click through. Write an estimate, open the customer's phone page to approve it, and watch the job, the parts shelf and the invoice follow.

![The TorqueDesk job board, with a photo of each vehicle in columns by stage](screenshots/1440-board.png)

The shop, its customers and their vehicles are made up. There is no server: everything runs and stays in your browser, and texts, emails and payments are simulated.

## Try this first

1. On the board, open the 2019 Subaru Outback and send its estimate.
2. Open the customer's phone page. Approve some jobs and say "Not now" to others. The job changes column, and parts for the approved work leave the shelf or go on order.
3. Tick off the work, pass the final check, then pay the invoice from the phone page.

The "Working as" menu switches between the front desk and each technician. "Reset demo" puts everything back.

## What it covers

- **Job board:** drag jobs between stages, or use the menu on each card. A job only moves when it is ready, and the app says what is missing if not.
- **Inspection:** mark each item good, soon or now, with notes, readings and photos.
- **Estimates:** the customer approves or declines each job separately, on their phone or over a call.
- **Parts:** stock levels, reorder warnings and deliveries. A delivery releases the jobs waiting for it.
- **Invoices:** built from the approved work only, using the same money rules as the estimate.
- **Also:** vehicle check-in, customer history, and each technician's workload.

## Run it on your computer

You need Node.js 20 or newer.

```
npm install
npm run dev
```

Then open http://localhost:5182. `npm run build` checks the types and writes the finished site to `dist`, which works on any static host, from any folder.

## How it is built

React, TypeScript, Vite, Tailwind CSS and Zustand.

| Path | What is there |
| --- | --- |
| `src/store/useShop.ts` | Every action, including what an approval changes |
| `src/lib/rules.ts` | When a job may move to the next stage |
| `src/lib/utils.ts` | Money rules shared by estimates and invoices |
| `src/lib/validate.ts` | Checks used by every form |
| `src/data/` | Demo data and ready-made jobs |

Your changes are saved in this browser under `demo-auto-repair-shop`. The demo starts fresh each day so its dates stay current.

Photo sources and licences are in [CREDITS.md](CREDITS.md).
