---
name: setup-worker
description: Scaffolds the Next.js project with all dependencies and configuration
---

# Setup Worker

NOTE: Startup and cleanup are handled by `worker-base`. This skill defines the WORK PROCEDURE.

## When to Use This Skill

Use for the initial project scaffolding feature only. This worker creates the Next.js project, installs all dependencies, configures Tailwind CSS, shadcn/ui, Vitest, and ESLint.

## Work Procedure

1. **Read the feature description** carefully. Check preconditions (the project directory should not exist yet or should be empty except for .factory/).

2. **Create the Next.js project** in the current directory. Since .factory/ already exists, use a temp directory then move files:
   ```bash
   cd /Users/davidtell
   npx create-next-app@latest heritage-calculator-tmp --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm --yes
   # Move all files from tmp to the real directory (preserving .factory/)
   cp -r heritage-calculator-tmp/* heritage-calculator/
   cp heritage-calculator-tmp/.eslintrc* heritage-calculator/ 2>/dev/null || true
   cp heritage-calculator-tmp/.gitignore heritage-calculator/ 2>/dev/null || true
   cp heritage-calculator-tmp/tsconfig* heritage-calculator/
   cp heritage-calculator-tmp/next.config* heritage-calculator/
   cp heritage-calculator-tmp/postcss* heritage-calculator/
   cp -r heritage-calculator-tmp/.next heritage-calculator/ 2>/dev/null || true
   rm -rf heritage-calculator-tmp
   ```
   Alternatively, if you can run `create-next-app` directly in the directory without losing .factory/, do that instead.

3. **Install all dependencies:**
   ```bash
   cd /Users/davidtell/heritage-calculator
   npm install @nivo/core @nivo/line @nivo/bar d3-shape
   npm install -D vitest @testing-library/react @testing-library/jest-dom @vitejs/plugin-react jsdom @types/d3-shape
   ```

4. **Initialize shadcn/ui:**
   ```bash
   npx shadcn@latest init --defaults
   ```
   Then install needed components:
   ```bash
   npx shadcn@latest add button card input label select dialog alert sidebar sheet separator dropdown-menu form toast
   ```

5. **Configure Vitest:** Create `vitest.config.ts` at the project root:
   ```typescript
   import { defineConfig } from 'vitest/config'
   import react from '@vitejs/plugin-react'
   import path from 'path'

   export default defineConfig({
     plugins: [react()],
     test: {
       environment: 'jsdom',
       setupFiles: ['./src/test/setup.ts'],
       globals: true,
     },
     resolve: {
       alias: {
         '@': path.resolve(__dirname, './src'),
       },
     },
   })
   ```
   Create `src/test/setup.ts`:
   ```typescript
   import '@testing-library/jest-dom/vitest'
   ```

6. **Add test script to package.json:** Ensure `"test": "vitest run"` is in scripts.

7. **Configure dark mode in Tailwind:** Ensure `darkMode: 'class'` is set in the Tailwind config.

8. **Create placeholder directories:** Create the directory structure specified in `.factory/library/architecture.md`:
   - `src/components/{layout,auth,scenario,dashboard,charts}/`
   - `src/lib/{engine,storage,auth}/`
   - `src/hooks/`

9. **Verify everything works:**
   - `npm run build` — must succeed
   - `npx vitest run` — must succeed (0 tests is OK)
   - `npm run lint` — must succeed
   - `npx tsc --noEmit` — must succeed
   - `npm run dev -- -p 3000` — start, verify http://localhost:3000 responds, then stop

10. **Write a basic smoke test** in `src/test/smoke.test.ts` that imports from the project to verify the test setup works.

## Example Handoff

```json
{
  "salientSummary": "Scaffolded Next.js project with TypeScript, Tailwind CSS (dark mode class), shadcn/ui (12 components), Nivo charts, and Vitest. All validators pass: build OK, lint OK, typecheck OK, vitest 1 passing.",
  "whatWasImplemented": "Created heritage-calculator Next.js project with App Router, src/ directory, TypeScript strict mode, Tailwind CSS with class-based dark mode, shadcn/ui with button/card/input/label/select/dialog/alert/sidebar/sheet/separator/dropdown-menu/form/toast components. Installed @nivo/core, @nivo/line, @nivo/bar, d3-shape. Configured Vitest with jsdom, React Testing Library, and path aliases. Created directory structure for components, lib/engine, lib/storage, lib/auth, hooks. Added smoke test.",
  "whatWasLeftUndone": "",
  "verification": {
    "commandsRun": [
      { "command": "npm run build", "exitCode": 0, "observation": "Build succeeded, no warnings" },
      { "command": "npx vitest run", "exitCode": 0, "observation": "1 test passing (smoke test)" },
      { "command": "npm run lint", "exitCode": 0, "observation": "No lint errors" },
      { "command": "npx tsc --noEmit", "exitCode": 0, "observation": "No type errors" },
      { "command": "curl -sf http://localhost:3000", "exitCode": 0, "observation": "Dev server responds with HTML" }
    ],
    "interactiveChecks": []
  },
  "tests": {
    "added": [
      { "file": "src/test/smoke.test.ts", "cases": [{ "name": "smoke test passes", "verifies": "project setup is correct" }] }
    ]
  },
  "discoveredIssues": []
}
```

## When to Return to Orchestrator

- `npx create-next-app` fails (Node/npm version issue)
- shadcn/ui init fails or is incompatible with the Next.js version
- Cannot install Nivo packages due to peer dependency conflicts
- Build or typecheck fails after setup and you cannot resolve it
