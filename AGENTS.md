# Master Game-Dev AI Operating Rules — *Crypt Extractor: GlitchBorn*

## 1. Project & Engine Identity
- **Project:** *Crypt Extractor: GlitchBorn* (`glitchv0.1` / synced with `glitvh-0.0`)
- **Engine:** Web / Three.js 2.5D (`three` + React 19 + TypeScript + Vite 8 + Tailwind v4 + Capacitor Android)
- **Live Preview / Verification:** Always verify edits with `npx tsc --noEmit && npm run build` and test in the local Vite dev server (`npm run dev` on `http://localhost:3000`).

## 2. Natural-Language Game-Dev Workflow
1. **Plan & Inspect First:** Read the relevant data/engine files before editing; never guess symbol names, file paths, or sprite slice coordinates.
2. **Preserve Working Assets & Logic:** NEVER delete or empty `src/assets/images/` or replace painted sprites/animations with placeholder squares. Only replace an existing image plate when a real replacement image in the locked art style is ready.
3. **Recalibrate Boundaries on Art Changes:** Whenever a background drop, arena, or sprite plate changes, recalibrate matching collision polygons (`src/data/levelLayouts.ts`), clickable Sanctuary hotspots (`src/components/Camp25DView.tsx`), and sprite slice cells (`src/engine/GothicUnitSprites.ts`).
4. **Use Installed Game-Dev Skills & MCP Bridges:**
   - Route specialized tasks (shaders, level design, audio, UI, combat feel, mobile optimization) through the installed `gamedev-skills` router.
   - Use the **Blender MCP** (`uvx mcp-for-blender`) whenever 3D models, custom beveled meshes, or normal-baked props are requested.
5. **Verify Before Reporting Done:** Run `npx tsc --noEmit`, `npm run build`, and check for zero console errors and zero orphan assets before claiming completion.

## 3. Locked Creative & Technical Canon (DO NOT VIOLATE)
- **Visual Identity:** Cartoony ***Hades* simplicity of design × *Darkest Dungeon* heavy `#09090D` ink contours & gritty shading × R-rated humour & *GlitchBorn* VHS static** + shifting 3D atmosphere (`ThreeWorldRenderer.ts`, `VhsBroadcastFx.ts`).
- **Character Canon:**
  - **Protagonist:** Nameless, completely silent empty husk (bearded survivor in backwards black cap & rune obsidian armor); Lilbot explicitly mocks their silence.
  - **Lilbot:** Interdimensional rupture of the protagonist's consciousness; weathered teal-copper bot with glowing amber eye + X-screw eye; **invisible to everyone except the player until the end of Act III**.
  - **Lager Bot:** Horned barrel-chested forge robot (*"Yeah, whatever, I'm just gonna smash things to death until they're cooler."*).
- **3-Act × 4-Song Season Progression (`src/data/longevity.ts`):**
  - Brand-new save (`tutorialPhase === 'cold_open'`) skips Sanctuary on Enter and slams straight into Tape 01 (*Feed King*), then wakes up to Lilbot's `"Oh, hey dipshit, you're finally awake."`
  - Tapes 01 & 02 start unlocked; Difficulty 2 locks until Main Boss kill with **mandatory first-boss auto-extract**; Tape 03 (*Cursery Rhymez*) unlocks after D1 & D2 on Tapes 01 & 02; Tape 04 (*Steel and Flesh*) unlocks after D1 & D2 on Tape 03.
- **Release & Paywall Flags (`src/config/releaseFlags.ts`):** Keep `PAYWALL_ENFORCEMENT_ENABLED: false` and `PLAYTEST_ALL_FEATURES_OPEN: true` until explicitly told to lock monetization.
