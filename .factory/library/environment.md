# Environment

Environment variables, external dependencies, and setup notes.

**What belongs here:** Required env vars, external API keys/services, dependency quirks, platform-specific notes.
**What does NOT belong here:** Service ports/commands (use `.factory/services.yaml`).

---

## Current Environment

- **Node.js:** v20.20.0
- **npm:** v10.8.2
- **OS:** macOS (darwin 25.3.0)
- **RAM:** 18GB (moderate memory pressure, swap active)
- **CPUs:** 12 cores

## External Services

None required. All data stored in localStorage.

## Future: Supabase Integration

When ready to add Supabase:
1. Create `.env.local` with `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
2. Install `@supabase/supabase-js` and `@supabase/ssr`
3. Replace the localStorage storage adapter with a Supabase adapter
4. See `.factory/research/supabase-nextjs.md` for integration patterns
