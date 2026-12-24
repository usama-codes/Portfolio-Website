# osamaayaz.dev

My portfolio: [www.osamaayaz.dev](https://www.osamaayaz.dev)

Built with React, Vite and three.js.

## Run it

```bash
npm install
npm run dev       # development server
npm run build     # production build in dist/
npm run lint
```

## Where things are

| Path | What it holds |
|---|---|
| `src/content.js` | Projects, jobs, certificates and links. Most text changes happen here |
| `src/components/` | Page sections |
| `src/scenes/` | The two 3D scenes: the chess board in the hero and the Second Look lens |
| `public/sea/` | The picture behind the contact section, for day and night, wide and tall screens |
| `art/` | Blender scripts that made that picture. Textures and skies are from Poly Haven (CC0) |
| `resume/resume.tex` | Résumé source. The built PDF is `public/osama-ayaz-resume.pdf` |

## The 3D scenes

They are plain three.js and load after the text, only when they are about to be seen. They
stop drawing when off screen and skip the animation for people who prefer reduced motion.

The board shows Paul Morphy's 1858 Opera Game, paused before the finish. To use another
game, change `GAME` and `PAUSE` in `src/scenes/chess.js`.
