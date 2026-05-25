# FinFlow — Hand-Drawn Financial Tracker

**Live:** [financial-tracker-lake-sigma.vercel.app](https://financial-tracker-lake-sigma.vercel.app/)

A personal finance tracker with a playful **hand-drawn sketchbook aesthetic**. Track income, log expenses, follow the 50/30/20 budget rule, and reach savings goals — all data stays on your device.

![Screenshot](screenshot.png)

## Features

- **Dashboard** — Set your monthly income, view a donut chart breakdown, and see 4 summary cards (Income, Spent, Remaining, Saved)
- **Budget Breakdown** — Visual 50/30/20 budget bars for Needs, Wants, and Savings with real-time spending progress
- **Expense Tracker** — Log expenses by category with date, view a scrollable list sorted newest-first, and see a bar chart of spending by category
- **Savings Goal** — Set a target goal and track progress with ETA estimation
- **Savings Action Plan** — Enter a monthly savings target and get a step-by-step plan showing exactly which categories to cut and by how much
- **Smart Tips** — Personalized financial tips based on your actual spending patterns (overspending alerts, savings encouragement, budget health checks)

## Tech Stack

- **HTML5** — Semantic markup with hash-based section navigation
- **CSS3** — Custom properties design system, hand-drawn borders, paper texture, hard offset shadows
- **Vanilla JavaScript** — No frameworks, no build tools, no dependencies
- **Canvas 2D API** — Custom donut chart and bar chart (no charting library)
- **localStorage** — All data persists in your browser

## Design

This UI uses a **Hand-Drawn design system**:

| Element | Style |
|---|---|
| **Background** | Warm paper (`#fdfbf7`) with subtle dot grid texture |
| **Typography** | Kalam (headings) + Patrick Hand (body) — handwritten Google Fonts |
| **Borders** | Irregular wobbly `border-radius` values — no straight lines |
| **Shadows** | Hard offset shadows with zero blur — cut-paper collage effect |
| **Buttons** | 3px borders, wobbly ovals, "press flat" on click |
| **Cards** | White paper, black pencil border, tape-strip decoration |

## Getting Started

No build step required. Open the file directly in any browser:

```bash
# Clone the repo
git clone https://github.com/k1590/financial-tracker.git

# Open in browser
open financial-tracker/index.html
```

Or serve locally:

```bash
# Python
python -m http.server 8000

# Node
npx serve .
```

## Usage

1. **Set Income** — Enter your monthly income at the top
2. **Log Expenses** — Fill in description, amount, category, and date
3. **Track Budget** — Watch the 50/30/20 bars update in real time
4. **Set a Goal** — Name a savings target and track progress
5. **Generate a Plan** — Enter a monthly savings target for auto-generated cut suggestions
6. **Get Tips** — Scroll to the bottom for personalized financial advice

## Category System

| Bucket | Categories |
|---|---|
| **Needs (50%)** | Rent, Groceries, Utilities, Transport, Insurance, Healthcare |
| **Wants (30%)** | Dining Out, Entertainment, Shopping, Subscriptions, Travel |
| **Savings (20%)** | General Savings, Investments, Debt Repayment |

## Data Privacy

All data is stored in `localStorage` in your browser. Nothing is sent to any server. Reset all data with the **Reset** button in the navbar.

## License

MIT
