# Vigil of Ash

A small Souls-like for the browser, built with three.js: one mountain path, five kinds of enemy, two bonfires and a two-phase boss.

**[Play it in the browser](https://ftpud.github.io/vigil-of-ash/)** (desktop, about 35 MB to load)

## Run

```
npm install
npm run dev       # http://localhost:5188
npm run build     # static build in dist/, check it with: npm run preview
```

Needs a desktop browser with WebGL 2 and a real GPU. Quality is in the pause menu (Esc).

## Controls

| Input | Action | Input | Action |
|---|---|---|---|
| WASD / mouse | Move / look | Space | Roll (backstep when standing still) |
| Shift | Sprint | Q or middle click | Lock on; flick the mouse to switch target |
| Left click | Attack, chains up to 3 | F | Heavy attack |
| Right click | Block | C | Kick, breaks poise |
| R | Drink flask | E | Bonfire, fog gate, lost souls |

G, or the pause menu, toggles god mode: nothing damages you, and falling off a cliff puts you back on solid ground.

A gamepad also works. Attacking an unaware enemy from behind does extra damage. Resting refills flasks, revives enemies and lets you spend souls on levels. Dying drops your souls where you fell; you have one chance to collect them.

## Code

| File | What it does |
|---|---|
| `src/main.js` | Game loop, camera, lock-on, bonfires, death, fog gate, enemy placement (`SPAWNS`) |
| `src/player.js`, `src/enemies.js`, `src/entity.js` | Combat, stamina, enemy definitions (`DEFS`), movement and collision |
| `src/boss.js` | Boss phases, attacks, and the limbs that grow and walk procedurally |
| `src/bloom.js` | The phase change: cuts the first body into petals, peels them open, unfurls the second body |
| `src/anim.js` | Retargets Mixamo clips to the generated characters, locomotion blending |
| `src/world.js`, `src/render.js`, `src/fx.js` | Level, lighting, fog, sky, post-processing, particles |
| `src/audio.js` | Music tracks and their crossfades; all other sounds are synthesised at runtime |
| `tools/` | Asset pipeline, plus `play.mjs` and `bot.js` for automated playtests (need Chrome and the dev server) |

## Asset sources

| Asset | Source | Terms |
|---|---|---|
| Animations | Adobe Mixamo, converted to the game's own clip format in `public/anims/` | [Adobe's Mixamo terms](https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html): for use inside this game. Please don't extract or redistribute them as standalone animations. The original files are not in this repo. |
| Characters, boss, weapons, architecture | Concepts from Codex image generation (prompts in `art_src/prompts/`), turned into 3D and rigged with Tripo | Depends on your OpenAI and Tripo plans |
| Rocks, dead trunk, ground and wall textures | [Poly Haven](https://polyhaven.com) | CC0 |
| Music and the boss opening sound | Codex sound generation, prompts in `tools/gensound.py`, looped by `tools/loops.py` (needs numpy and ffmpeg) | Depends on your OpenAI plan |
| Sky painting, flesh texture, icons | Codex image generation | Depends on your OpenAI plan |
| Cinzel, EB Garamond | Fontsource | SIL OFL 1.1 |

No licence is granted for the generated art, audio or animation data. This is a fan-made technical demo and is not affiliated with any game studio.
