# Crystal Vale — Open World

A small, complete 3D open-world browser game built with TypeScript + Three.js.
Explore a sunlit valley, collect 12 sky crystals scattered around landmarks,
fight the slimes guarding them, and win before your health runs out.

All geometry, colours and UI are generated in code — no external assets,
no copyrighted material, nothing to download at runtime.

## Run

```bash
npm install
npm run dev      # local development
npm run build    # type-check + production build into dist/
npm run preview  # preview the production build
```

Entry point: `main.ts` (repository root), mounted into `#app` in `index.html`.

## Controls

| Action | Keyboard / Mouse | Touch |
| --- | --- | --- |
| Move | W A S D / arrow keys | Left virtual joystick |
| Camera | Drag with mouse | Drag on right half of screen |
| Jump | Space | JUMP button |
| Attack | Left click / F | ATK button |
| Sprint | Shift | Push joystick to edge |
| Pause | P / Esc | ⏸ button |

## Gameplay

- **Objective:** collect all 12 crystals (HUD tracks progress and score).
- **Enemies:** slimes chase and damage you; two sword hits defeat one (+50 pts).
- **Health:** 100 HP, shown as a bar; hearts dropped by slimes heal +25.
- **Win / Lose:** collect every crystal to win; reach 0 HP to lose. Either way
  an end screen shows score + time with a Play Again button.
- **World:** rolling terrain with a lake, a village, a lighthouse, a castle
  tower, windmill, stone arch, pine forest, mountains, clouds and a slowly
  cycling sky. Minimap in the corner shows crystals, enemies and you.

## License

MIT — see `LICENSE`.
