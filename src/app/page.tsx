import Link from "next/link"
import {
  BarChart3Icon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
  TrendingUpIcon,
  UsersIcon,
  LineChartIcon,
} from "lucide-react"

const features = [
  {
    icon: BarChart3Icon,
    title: "Estate Tax Modeling",
    description:
      "Compute federal estate tax using graduated brackets (18%–40%) with configurable exemptions and filing status.",
  },
  {
    icon: TrendingUpIcon,
    title: "Monte Carlo Simulation",
    description:
      "Visualize market uncertainty with confidence bands (p10–p90) across 1,000+ simulation runs.",
  },
  {
    icon: SlidersHorizontalIcon,
    title: "Scenario Builder",
    description:
      "Configure donor profiles, recipients, gifting strategies, and compare outcomes side-by-side.",
  },
  {
    icon: UsersIcon,
    title: "Multi-Recipient Planning",
    description:
      "Model gifts to children and grandchildren with GST tax, carryover basis, and NIIT calculations.",
  },
  {
    icon: ShieldCheckIcon,
    title: "Step-Up vs Carryover Basis",
    description:
      "Understand the capital gains trade-off between gifting now versus inheriting with a stepped-up basis.",
  },
  {
    icon: LineChartIcon,
    title: "Interactive Visualizations",
    description:
      "Explore wealth projections, tax comparisons, and recipient breakdowns with interactive Nivo charts.",
  },
]

export default function LandingPage() {
  return (
    <div className="flex flex-col flex-1">
      {/* Hero */}
      <header className="flex flex-col items-center justify-center gap-6 px-6 py-24 text-center md:py-32">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl">
          Heritage Calculator
        </h1>
        <p className="max-w-2xl text-lg text-muted-foreground md:text-xl">
          An intergenerational gift tax strategy planner that helps you model
          the trade-offs between keeping wealth and gifting it during your
          lifetime.
        </p>
        <div className="flex gap-4">
          <Link
            href="/signup"
            className="inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent bg-primary px-2.5 text-sm font-medium text-primary-foreground transition-all h-9 gap-1.5 hover:bg-primary/80"
          >
            Sign Up
          </Link>
          <Link
            href="/login"
            className="inline-flex shrink-0 items-center justify-center rounded-lg border border-border bg-background px-2.5 text-sm font-medium transition-all h-9 gap-1.5 hover:bg-muted hover:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50"
          >
            Log In
          </Link>
        </div>
      </header>

      {/* Features */}
      <section className="mx-auto w-full max-w-6xl px-6 pb-24">
        <h2 className="mb-12 text-center text-2xl font-semibold tracking-tight sm:text-3xl">
          Everything you need to plan your legacy
        </h2>
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="rounded-xl border bg-card p-6 text-card-foreground shadow-sm transition-shadow hover:shadow-md"
            >
              <feature.icon className="mb-3 size-8 text-primary" />
              <h3 className="mb-2 text-base font-semibold">{feature.title}</h3>
              <p className="text-sm text-muted-foreground">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer CTA */}
      <footer className="border-t py-8 text-center text-sm text-muted-foreground">
        <p>Heritage Calculator — Make informed decisions about your legacy.</p>
      </footer>
    </div>
  )
}
