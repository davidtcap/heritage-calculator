# User Testing

Testing surface, validation approach, and resource cost classification.

**What belongs here:** How to test the app's user-facing surfaces, tool configuration, concurrency limits, and testing infrastructure findings.

---

## Validation Surface

- **Surface:** Web browser
- **URL:** http://localhost:3000
- **Tool:** agent-browser
- **Dev server:** `npm run dev -- -p 3000` (Next.js dev server)
- **Setup:** Start dev server, optionally pre-seed localStorage with test scenarios via browser console

## Validation Concurrency

- **Machine:** 18GB RAM, 12 CPUs, moderate memory pressure (swap active)
- **Max concurrent validators:** 3
- **Rationale:** Each agent-browser instance uses ~300MB. Dev server adds ~200MB. With ~8GB usable headroom (18GB - 6.3GB active, x 0.7 safety factor), 3 validators + dev server = ~1.1GB — well within budget. Capped at 3 due to swap pressure.

## Testing Infrastructure

- No test database — all localStorage
- No authentication with external services
- No seed data scripts — localStorage can be populated programmatically via browser console
- Charts render as SVG elements (Nivo) — look for `<svg>` or specific Nivo class names

## Flow Validator Guidance: Web Browser

### Isolation Rules
- Each flow validator subagent gets its own agent-browser session (unique session ID).
- Each browser session has its own localStorage context — no cross-contamination between subagents.
- All validators share the same Next.js dev server at http://localhost:3000 (read-only resource, no conflict).
- Do NOT clear global server state — the dev server is stateless (all state is in browser localStorage).

### Testing Approach
- Use agent-browser skill for all browser interactions.
- Navigate to the target URL, interact with elements, take screenshots as evidence.
- For assertions requiring localStorage inspection: use browser console to read localStorage keys.
- localStorage keys use `heritage-calculator-` prefix (see AGENTS.md for full list).
- Auth-related keys: `heritage-calculator-users`, `heritage-calculator-session`.
- Theme key: `heritage-calculator-theme`.
- For auth testing: create test users via the sign-up flow, then use those credentials for login tests.
- For navigation testing: first establish an authenticated session (sign up or log in), then test sidebar navigation.

### Evidence Collection
- Save screenshots to the evidence directory provided in your prompt.
- Name screenshots descriptively (e.g., `landing-page.png`, `signup-validation-errors.png`).

### Known Frictions (Engine Milestone)
- **Scenario saves despite validation errors:** The scenario builder allows saving even when validation errors are present. A "Scenario saved successfully" toast appears alongside red validation errors. This is a UX concern but not a blocker — the form still correctly validates inputs and shows errors.
- **Creating multiple scenarios:** To create a second scenario, the active scenario ID must be cleared first (via "New Scenario" button or clearing localStorage). Otherwise, saving overwrites the current active scenario.

### Known Gotchas
- Button component is a client component — if a test finds server component buttons, they may use raw `<button>` tags.
- Dark mode uses `.dark` class on `<html>` element.
- Mobile viewport: set viewport to <=768px width for mobile tests.
- The app uses shadcn/ui sidebar which may have specific DOM structure.
- **Theme toggle button:** The "Toggle theme" button may timeout when clicked via agent-browser's standard click commands. Workaround: use `eval` to click it programmatically via JavaScript (e.g., `document.querySelector('[aria-label="Toggle theme"]').click()`).

### Known Frictions (Visualization Milestone)
- **Dashboard state sync after scenario save:** After saving a scenario in the Scenario Builder and navigating to the Dashboard via client-side sidebar link, the dashboard does not immediately reflect the saved data. A full page reload is required. This is a localStorage state synchronization issue — the dashboard component doesn't reactively pick up localStorage changes made by the builder. Workaround: use `agent-browser open http://localhost:3000/dashboard` (full navigation) instead of clicking the sidebar link, or reload the page after navigation.
- **Dashboard state sync after scenario deletion:** Similarly, deleting a scenario in the builder doesn't immediately clear the dashboard. A page reload is needed.
- **shadcn/ui Select dropdown interaction:** The filing status and relationship dropdowns (shadcn/ui Select components) cannot be interacted with using agent-browser's `select` command. Instead, click the combobox to open the dropdown, then click the desired option — a two-step process.
- **Monte Carlo loading state too brief:** The Monte Carlo simulation completes in ~50ms, making the loading state nearly impossible to capture via natural screenshot. Verify via code inspection or DOM injection.
- **Wealth Projection chart shows nominal values:** The Wealth Projection line chart shows nominal (not inflation-adjusted) values. Changing the inflation rate does NOT affect this chart. The Monte Carlo fan chart DOES use inflation-adjusted returns and is clearly affected by inflation changes.
- **GST tax $0 at low gift levels:** For scenarios where cumulative taxable gifts are below the GST exemption ($13.99M), the GST tax shows $0. The GST section is correctly displayed for grandchild recipients but the actual tax differential is zero at typical test gift amounts. To see non-zero GST, use gifts exceeding the exemption.
