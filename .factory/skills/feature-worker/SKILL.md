---
name: feature-worker
description: Implements features for Heritage Calculator — UI components, financial engine logic, and data layers
---

# Feature Worker

NOTE: Startup and cleanup are handled by `worker-base`. This skill defines the WORK PROCEDURE.

## When to Use This Skill

Use for all features after initial project setup: layout, auth, data persistence, financial engine, scenario builder forms, CRUD operations, visualization charts, comparison views, and interactive polish.

## Work Procedure

### Phase 1: Understand the Feature

1. **Read the feature description** in features.json. Study every field: description, preconditions, expectedBehavior, verificationSteps, fulfills.
2. **Read AGENTS.md** for coding conventions, data model, and mission boundaries.
3. **Read relevant library files** in `.factory/library/` — especially `tax-rules.md` for engine features and `architecture.md` for all features.
4. **Explore existing code** to understand what's already built. Check imports, existing types, existing components.
5. **Check preconditions** — ensure dependencies exist. If a precondition isn't met, return to orchestrator.

### Phase 2: Write Tests First (TDD)

6. **Write failing tests BEFORE implementation.** This is mandatory.
   - For **engine/logic features**: Write comprehensive unit tests in `src/lib/engine/__tests__/` covering every expectedBehavior. Include edge cases: zero values, boundary values at tax bracket thresholds, maximum exemption, married vs single, child vs grandchild.
   - For **UI features**: Write component tests in the relevant `__tests__/` directory using React Testing Library. Test rendering, user interactions, validation errors, and state changes.
   - For **data layer features**: Write unit tests for CRUD operations, serialization, and edge cases.

7. **Run tests to verify they fail:**
   ```bash
   npx vitest run --reporter=verbose
   ```
   Tests MUST fail at this point (red phase). If they pass, your tests aren't testing the right thing.

### Phase 3: Implement

8. **Implement the feature** following the conventions in AGENTS.md:
   - Use shadcn/ui components for all UI elements
   - Use Tailwind CSS with `dark:` variants for theming
   - Follow the directory structure in `.factory/library/architecture.md`
   - For Nivo charts: use `Responsive*` wrappers, set parent container height, implement dark theme support via the `theme` prop
   - For Monte Carlo: pre-aggregate to percentiles (p10/p25/p50/p75/p90), use custom layers for confidence bands (see `.factory/research/nivo-charts.md`)
   - For financial calculations: use exact bracket data from `.factory/library/tax-rules.md`

9. **Run tests again to verify they pass:**
   ```bash
   npx vitest run --reporter=verbose
   ```
   All tests must pass (green phase).

### Phase 4: Verify Thoroughly

10. **Run all validators:**
    ```bash
    npx tsc --noEmit
    npm run lint
    npx vitest run --reporter=verbose
    ```
    ALL must pass with zero errors.

11. **Manual verification for UI features:**
    - Start the dev server: `npm run dev -- -p 3000`
    - Use agent-browser to verify each expectedBehavior:
      - Navigate to the relevant page
      - Interact with the feature (fill forms, click buttons, hover charts)
      - Take screenshots as evidence
      - Check browser console for errors
    - Stop the dev server when done: `lsof -ti :3000 | xargs kill -9 2>/dev/null || true`

12. **Manual verification for engine features:**
    - Pick 2-3 representative input sets from the test cases
    - Verify the computed output matches hand-calculated expected values
    - Document the verification in interactiveChecks

13. **Cross-check with existing features:** If your feature integrates with existing ones (e.g., charts reading from engine output), verify the integration works end-to-end.

### Phase 5: Clean Up

14. **Check for orphaned processes:** Ensure no dev servers or test watchers are left running.
15. **Final lint and typecheck pass.**

## Example Handoff (UI Feature)

```json
{
  "salientSummary": "Built the wealth projection line chart with gift-vs-no-gift scenarios using @nivo/line. Chart renders with years on x-axis, dollar values on y-axis, tooltips on hover, and dark mode theme switching. Verified with agent-browser at localhost:3000 — chart renders correctly with test scenario data, tooltips show formatted values, dark mode switches chart theme.",
  "whatWasImplemented": "Created WealthProjectionChart component in src/components/charts/ using ResponsiveLine from @nivo/line. Takes projection data from the engine and renders two line series (gift and no-gift strategies). Supports dark/light theme via Nivo theme prop synced with app theme context. Added empty state when no scenario is loaded. Y-axis uses dollar formatting with scale suffixes ($1M, $2M). Legend identifies each strategy. Responsive via ResponsiveLine wrapper.",
  "whatWasLeftUndone": "",
  "verification": {
    "commandsRun": [
      { "command": "npx vitest run --reporter=verbose", "exitCode": 0, "observation": "14 tests passing including 6 new chart tests" },
      { "command": "npx tsc --noEmit", "exitCode": 0, "observation": "No type errors" },
      { "command": "npm run lint", "exitCode": 0, "observation": "No lint errors" }
    ],
    "interactiveChecks": [
      { "action": "Navigated to /dashboard with test scenario (donor age 55, $10M net worth, 2 recipients)", "observed": "Wealth projection chart rendered with two distinct lines — gift strategy line lower than no-gift line. Y-axis shows $0 to $25M range. X-axis shows years 2026-2056." },
      { "action": "Hovered over data point at year 2040 on gift strategy line", "observed": "Tooltip appeared showing 'Gift Strategy — 2040: $8,234,567'. Tooltip dismissed on mouse-out." },
      { "action": "Toggled dark mode", "observed": "Chart background changed to dark, axis labels and gridlines switched to light colors. Both lines remained visible with good contrast." },
      { "action": "Resized browser to 768px width", "observed": "Chart reflowed to fill container. Labels remained readable. No horizontal overflow." },
      { "action": "Navigated to /dashboard with no scenario loaded", "observed": "Chart area showed 'Configure your scenario to see projections' placeholder message." }
    ]
  },
  "tests": {
    "added": [
      {
        "file": "src/components/charts/__tests__/WealthProjectionChart.test.tsx",
        "cases": [
          { "name": "renders with projection data", "verifies": "chart renders two line series when data is provided" },
          { "name": "shows empty state without data", "verifies": "placeholder message shown when no projection data" },
          { "name": "formats y-axis as currency", "verifies": "y-axis labels use dollar formatting" },
          { "name": "renders legend with strategy names", "verifies": "legend shows Gift Strategy and No-Gift Strategy" },
          { "name": "applies dark theme", "verifies": "dark theme object applied when isDark prop is true" },
          { "name": "handles edge case of single year projection", "verifies": "chart renders without error for 1-year horizon" }
        ]
      }
    ]
  },
  "discoveredIssues": []
}
```

## Example Handoff (Engine Feature)

```json
{
  "salientSummary": "Implemented the complete tax calculation engine in src/lib/engine/tax.ts with functions for gift tax, estate tax (graduated brackets), income tax, capital gains (step-up vs carryover), GST, and NIIT. All 42 unit tests passing. Verified hand-calculated values for 3 representative scenarios.",
  "whatWasImplemented": "Created tax calculation module with: calculateEstateTax (progressive bracket schedule from tax-rules.md), calculateGiftTax (annual exclusion + lifetime exemption tracking), calculateIncomeTax (7-bracket system), calculateCapitalGains (step-up vs carryover basis), calculateGST (40% flat rate with exemption), calculateNIIT (3.8% above threshold). All functions accept configurable tax parameters (not hardcoded). Full TypeScript types in src/lib/engine/types.ts.",
  "whatWasLeftUndone": "",
  "verification": {
    "commandsRun": [
      { "command": "npx vitest run --reporter=verbose", "exitCode": 0, "observation": "42 tests passing — 38 new tax engine tests + 4 existing" },
      { "command": "npx tsc --noEmit", "exitCode": 0, "observation": "No type errors" },
      { "command": "npm run lint", "exitCode": 0, "observation": "No lint errors" }
    ],
    "interactiveChecks": [
      { "action": "Verified estate tax for $5M taxable estate (above exemption)", "observed": "Engine returns $1,845,800 — matches progressive bracket calculation: $10K*18% + $10K*20% + ... + $4M*40% = $1,845,800" },
      { "action": "Verified carryover basis: $1M gift with $200K cost basis to single filer earning $60K", "observed": "Capital gains = $800K * 15% = $120,000. Step-up scenario = $0. Net cost of gifting basis = $120,000." },
      { "action": "Verified GST for grandchild: $500K gift", "observed": "Gift tax portion + GST 40% on $481K (after $19K exclusion) = $192,400 GST. Correctly not applied to child recipient." }
    ]
  },
  "tests": {
    "added": [
      {
        "file": "src/lib/engine/__tests__/tax.test.ts",
        "cases": [
          { "name": "calculates estate tax with progressive brackets", "verifies": "graduated rate schedule from 18% to 40%" },
          { "name": "estate tax is zero when below exemption", "verifies": "no tax for estates under lifetime exemption" },
          { "name": "gift tax tracks lifetime exemption consumption", "verifies": "excess over annual exclusion reduces remaining exemption" },
          { "name": "carryover basis calculates correct capital gains", "verifies": "recipient owes CG on donor's appreciation" },
          { "name": "step-up basis eliminates capital gains", "verifies": "inheritance resets basis to FMV" },
          { "name": "GST applies to grandchildren only", "verifies": "40% GST on skip-person transfers" },
          { "name": "NIIT adds 3.8% above threshold", "verifies": "NIIT applied to single >$200K, married >$250K" },
          { "name": "married filing doubles exemption", "verifies": "married donors get 2x lifetime exemption" }
        ]
      }
    ]
  },
  "discoveredIssues": []
}
```

## When to Return to Orchestrator

- A precondition is not met (e.g., expected component/module doesn't exist)
- Feature requires changes to an already-built module that would break other features
- Requirements in the feature description are ambiguous or contradictory
- Build, typecheck, or lint fails due to issues outside this feature's scope
- Cannot start the dev server (port conflict, missing dependency)
- Financial calculation produces results that seem incorrect but match the formulas — may need domain expert review
