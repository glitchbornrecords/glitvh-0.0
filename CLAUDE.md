# CLAUDE.md — Master Game-Dev AI Operating Rules (*Crypt Extractor: GlitchBorn*)

Follow all rules in `AGENTS.md` in this repository root.

## Core Operating Directives
- **Engine:** Three.js 2.5D + React 19 + TypeScript + Vite 8 + Tailwind v4 + Capacitor Android.
- **Verification:** Always run `npx tsc --noEmit && npm run build` and test via `npm run dev` (`http://localhost:3000`) before claiming work is done.
- **Visual Standard:** Cartoony *Hades* simplicity × *Darkest Dungeon* heavy `#09090D` ink contours & gritty shading × R-rated humour & *GlitchBorn* VHS static + shifting 3D toon-shaded atmosphere (`src/engine/ThreeWorldRenderer.ts`).
- **Hard Guardrails:**
  - Never delete `src/assets/images/` or replace painted sprites with basic geometric placeholders.
  - Recalibrate collision boundaries, Sanctuary hotspots, and sprite slices whenever artwork changes.
  - Keep `PAYWALL_ENFORCEMENT_ENABLED: false` and `PLAYTEST_ALL_FEATURES_OPEN: true` in `src/config/releaseFlags.ts` until explicitly requested.
  - Preserve the 3-Act × 4-Song Season canon (silent nameless husk, Lilbot invisible until end of Act III, cold-open slam-in → Lilbot wake-up, Hidden Glitch-Echoes, Tape 01–04 unlock ladder & mandatory first-boss auto-extract).
- **MCP & Skills:** Use the installed `gamedev-skills` router and `blender` MCP (`uvx mcp-for-blender`) when creating 3D assets or specialized game systems.
