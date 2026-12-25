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
| `src/camera.js` | The scroll: from the opening, into each project, and on to the list |
| `src/pager.js` | One wheel turn or key press moves one stop |
| `src/store.js` | Short messages with Undo |
| `src/motion.js` | Rubber band and magnetic pull |
| `src/scenes/` | The Second Look lens, the page's one 3D scene |
| `resume/resume.tex` | Résumé source. The built PDF is `public/osama-ayaz-resume.pdf` |

## How the scroll works

The small screens under the name are the real project sections, seen from far away. Scrolling
moves one camera: into a project, back out, across, and into the next. It follows the scroll
position, so it also runs backwards. People who prefer reduced motion get direct cuts.
