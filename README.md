# Heritage Calculator

An intergenerational gift tax strategy planner that helps parents and grandparents understand the trade-offs between keeping wealth in the market versus gifting it to children and grandchildren during their lifetime. The app models federal gift tax limits, estate tax implications, capital gains basis differences, recipient income tax brackets, and market uncertainty via Monte Carlo simulation — all presented with interactive visualizations.

## Features

- **Gift Tax Calculator** — Annual exclusion ($19,000/person), lifetime exemption ($13.99M/2025), and graduated estate tax brackets (18%–40%)
- **Capital Gains Modeling** — Step-up in basis (inheritance) vs. carryover basis (gift)
- **Monte Carlo Simulation** — Configurable expected return, volatility, inflation, and simulation count with percentile aggregation (p10/p25/p50/p75/p90)
- **Scenario Builder** — Create and manage donor profiles, add multiple recipients, and configure gifting strategies
- **Interactive Charts** — Wealth projections, estate tax comparisons, tax bracket visualizations, and Monte Carlo fan charts powered by Nivo
- **Side-by-Side Comparison** — Compare multiple scenarios and recipients to find optimal gifting strategies
- **Dark / Light Mode** — Full theme support with system preference detection
- **Responsive Design** — Works on desktop and tablet

## Tech Stack

- **Framework:** [Next.js](https://nextjs.org/) 16 (App Router) + TypeScript
- **Styling:** [Tailwind CSS](https://tailwindcss.com/) 4 + [shadcn/ui](https://ui.shadcn.com/)
- **Charts:** [@nivo](https://nivo.rocks/) (line, bar, core) + d3-shape
- **Testing:** [Vitest](https://vitest.dev/) + [React Testing Library](https://testing-library.com/)
- **Persistence:** localStorage (with an abstracted storage layer)

## Getting Started

```bash
# Install dependencies
npm install

# Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
src/
├── app/                  # Next.js App Router pages & layouts
│   ├── (auth)/           # Login & signup routes
│   ├── (protected)/      # Authenticated routes (dashboard, scenarios, comparison)
│   ├── layout.tsx        # Root layout with theme provider
│   └── page.tsx          # Landing page
├── components/
│   ├── auth/             # Authentication forms
│   ├── charts/           # Nivo chart components (wealth projection, Monte Carlo fan, tax brackets)
│   ├── comparison/       # Scenario comparison views
│   ├── dashboard/        # Summary dashboard & metric cards
│   ├── layout/           # App shell, sidebar, navigation
│   ├── scenario/         # Scenario builder forms & recipient management
│   └── ui/               # shadcn/ui primitives
├── hooks/                # React hooks (scenario store, mobile detection)
├── lib/
│   ├── auth/             # Mock authentication layer
│   ├── engine/           # Financial calculation & Monte Carlo simulation engine
│   └── storage/          # Abstracted localStorage persistence
└── test/                 # Test setup & utilities
```

## Available Scripts

| Command         | Description                        |
| --------------- | ---------------------------------- |
| `npm run dev`   | Start the development server       |
| `npm run build` | Create an optimized production build |
| `npm start`     | Serve the production build         |
| `npm run lint`  | Run ESLint                         |
| `npm test`      | Run the Vitest test suite          |

## Future: Supabase Integration

The data persistence and authentication layers are built behind abstract interfaces so that Supabase can replace localStorage and the mock auth system without changing any UI code. Environment variables for Supabase are pre-configured as placeholders in `.env.local`.
