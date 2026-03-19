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
