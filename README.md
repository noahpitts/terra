# Terra

**Live: https://noahpitts.github.io/terra/**

A legacy project from 2019, kept running. Draw a stream, and a landscape rises around it. Terra turns rough drawings into terrain, in the browser.

Thesis project by Noah Pitts, Master of Architecture and Master of Landscape Architecture, UC Berkeley, 2019: *Machine learning techniques for topographic form making*. Committee: Richard Hindle (chair), Kyle Steinfeld, Nicholas de Monchaux.

## Run it
On Windows, double-click `START TERRA.cmd`. Anywhere else: `python3 -m http.server 8080 -d docs`, then open http://localhost:8080.
It has to be served. Opening `index.html` as a file won't load the models.

## Host it
GitHub Pages serves `docs/` from this repository. To host it elsewhere, upload everything in `docs/` to any static host. There is no server code and nothing to build. All paths are relative, so it works in a subfolder such as `/terra/`. The app is about 475 MB, and no file is over 20 MB. A visitor downloads one 55 MB model when they start drawing, and nothing that size before then.

After changing `docs/terra.css` or `docs/terra.js`, run `python3 version.py` before committing, so browsers pick up the new files at once.

## What's here
| Folder | What it is |
|---|---|
| `docs/` | The web page, written in 2026 around the 2019 models. Weights are stored in 8 bits. |
| `docs/terra-thesis.pdf` | The thesis as filed, August 2019. Live at `/terra/terra-thesis.pdf`. |
| `docs/proposal/` | The 2018 research proposal, live at `/terra/proposal/`. |
| `app-2019/` | The original thesis app, unchanged. It expects a `models/` folder that isn't included. |
| `training/` | The original Python: `build_dataset.py` makes the drawings, `pix2pix1.py` trains the models. |
| `models-full/` | The nine final models at full size, 1.9 GB. Not in Git. |
| `data/` | Source rasters, training patches and training samples, 2.9 GB. Not in Git. |

## Credits
Method: pix2pix (Isola and others, 2017). Elevation: U.S. Geological Survey. Libraries: TensorFlow.js 4.22.0 (Apache 2.0) and three.js r147 (MIT). Typefaces: Source Code Pro, Source Sans Pro and Source Serif Pro (SIL Open Font License).

License: GPL-3.0, as in the 2019 repositories.
