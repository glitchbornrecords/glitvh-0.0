# Crypt Extractor: GlitchBorn (`v0.12.0`)

4-Biome 3D Cel-Shaded Audio Roguelite built with React 19, TypeScript, Tailwind CSS v4, and Three.js, framed inside a retro **VCR/CRT Television Monitor (`VCR-900`)**.

- **GitHub Repository**: `https://github.com/glitchbornrecords/glitvh-0.0` (`main` branch)
- **Anchor Tag**: `v0.12.0-vcr-anchor`

## Architecture Highlights

- **VCR/CRT Broadcast & 6-Channel Sanctuary (`src/ui/VcrTvFrame.tsx`, `src/ui/SanctuaryHub.tsx`)**:
  - **`CH-01 TAPE DECK`**: All 4 Act I tracks unlocked for playtest (*Feed King*, *Fateful*, *Cursery Rhymez*, *Steel and Flesh*), Exclusive Starter Rune (`Glitch Bolt` vs. `Siphon Edge`), Difficulty Balance (`D1`–`D4`), and 5 Stacked Risk Seals (`Seal I`–`Seal V`).
  - **`CH-02 GLITCH-GRID BAG`**: Persistent `6x5` spatial inventory grid carried into combat alongside Weapon / Armor / Relic slots and shard salvage (`src/meta/progression.ts`).
  - **`CH-03 SKILLS & MYTHICS`**: **6 Arcane Magic** skills, **3 Physical 0-MP Siphon** skills, and **10 Mythic Skill Powers** (`src/data/skills.ts`, `src/data/mythics.ts`).
  - **`CH-04 BOUNTIES` & `CH-05 LEXICON`**: Connected biome bounty quests (`src/data/bounties.ts`), codex, and seal tracking.
  - **`CH-06 LAGER FORGE`**: Deterministic shard crafting recipes (`src/data/items.ts`).
- **Four Uniquely Shaped Wireframe-Inked 3D Biomes (`src/data/levelLayouts.ts`, `src/world/ToonWorld3D.ts`)**:
  - *Feed King* — Sunken Ossuary & Black-Water Causeway (twin arched bridges, West Ossuary Well dais, Lager Bot Forge Hearth, perimeter skyline spires)
  - *Fateful* — Fractured Midnight Trauma Ward (MRI crater & partition walls)
  - *Cursery Rhymez* — Possessed Dollhouse & Nursery (Music-Box Crib & Gear Crater)
  - *Steel and Flesh* — Cyber-Forge Foundry (Dragon-Core chasm & dual catwalks)
- **2D Asset & Sprite Processing Pipeline (`tools/sprite_pipeline.py`)**:
  - Automated background stripping (`rembg`), palette quantization, auto-trimming, and uniform sprite-sheet + JSON metadata export.

## Local Development

```bash
npm install
npm run dev       # Starts Vite on http://localhost:3000
npm run lint      # Runs tsc --noEmit
npm run build     # Builds production bundle into dist/
```

## Importing / Syncing in Google AI Studio

1. Open [Google AI Studio](https://aistudio.google.com/) -> **Build** (Apps).
2. Choose **Import from GitHub** (or **Connect GitHub Repository**) and select `glitchbornrecords/glitvh-0.0` on branch **`main`** (anchored at tag `v0.12.0-vcr-anchor`).
3. `metadata.json`, `package.json`, `index.html`, and `vite.config.ts` are configured at the repository root so AI Studio can install dependencies, run Vite on port `3000`, and preview or iterate directly on the app.
