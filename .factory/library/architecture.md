# Architecture

Architectural decisions, patterns, and conventions for Heritage Calculator.

**What belongs here:** Module boundaries, data flow patterns, state management approach, component organization.

---

## Project Structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── layout.tsx          # Root layout (theme provider, sidebar)
│   ├── page.tsx            # Landing page (public)
│   ├── (auth)/             # Auth pages (public)
│   │   ├── login/page.tsx
│   │   └── signup/page.tsx
│   └── (protected)/        # Protected pages (requires auth)
│       ├── layout.tsx      # App shell with sidebar
│       ├── dashboard/page.tsx
│       ├── scenario-builder/page.tsx
│       └── comparison/page.tsx
├── components/
│   ├── layout/             # Sidebar, Header, ThemeToggle
│   ├── auth/               # LoginForm, SignupForm
│   ├── scenario/           # DonorForm, RecipientForm, RecipientList, GiftingStrategy
│   ├── dashboard/          # MetricCard, ScenarioSelector
│   └── charts/             # WealthProjection, EstateTax, TaxBracket, MonteCarlo, Comparison
├── lib/
│   ├── engine/             # Pure TypeScript financial calculations
│   │   ├── tax.ts          # Gift tax, estate tax, income tax, GST, NIIT
│   │   ├── montecarlo.ts   # Monte Carlo simulation
│   │   ├── projection.ts   # Year-by-year wealth projection
│   │   └── types.ts        # Engine types
│   ├── storage/            # Data persistence abstraction
│   │   ├── types.ts        # Storage interface (Scenario, Recipient, StorageAdapter)
│   │   └── local-storage-adapter.ts # localStorage implementation
│   └── auth/               # Mock auth utilities
└── hooks/                  # Custom React hooks
```

## Layout Details

- **Protected layout nesting order:** `AuthProvider > RouteGuard > Toaster + SidebarProvider > AppSidebar > SidebarInset > {children}`. The `<Toaster />` (from sonner) is already present in the protected layout — do NOT add a duplicate.

## Key Patterns

- **Engine isolation:** Financial calculations in `src/lib/engine/` are pure TypeScript with zero React/Next.js dependencies. They take typed inputs and return typed outputs. This makes them independently testable and future-proof.
- **Storage abstraction:** `src/lib/storage/` defines an interface that localStorage implements. Swapping to Supabase later means implementing the same interface.
- **Component composition:** Charts are wrapped in responsive containers. Each chart component takes typed data props (no raw engine types — transform in the parent).
- **Theme:** Class-based dark mode via `<html class="dark">`. Tailwind's `dark:` prefix handles styling. Theme toggle sets localStorage and toggles the class.
