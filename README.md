# The Damped Oscillator — a mathematical notebook

One equation, `m y'' + c y' + k y = 0`, presented as a **mass–spring–damper** and as a **series RLC circuit**,
inside an interactive, paper-and-ink research notebook.

The mathematics is done entirely by the Python engine (`oscillator/`). The front end never solves anything:
it requests `POST /api/solve`, typesets what comes back, and draws it.

## Screenshots

The notebook cover introduces the two physical interpretations of the equation:

![Notebook cover showing the oscillator equation](./docs/images/notebook-cover-cropped.jpg)

Inside, the system page compares the mechanical and electrical models:

![System page with the equation, mass-spring-damper, and RLC circuit](./docs/images/system-page.jpg)

The parameter page shows solver-generated curves for the four damping regimes:

![Experimental damping presets with their response curves](./docs/images/parameter-presets.jpg)

Parameter values can be entered directly or adjusted with the sliders:

![Parameter table with editable values and sliders](./docs/images/parameter-controls.jpg)

## Architecture

```
app.py                     Flask: /api/solve, /api/health, serves dist/index.html
oscillator/                the original maths engine (unchanged) …
  analysis.py              … plus a structured, additive analysis block (no new maths, see below)
tests/                     unittest suite (backend + API extensions)
scripts/export_archive.py  records real backend responses for the offline archive
src/
  App.tsx / NotebookApp.jsx   entry, notebook shell, central state
  services/api.js             the only code that talks to the backend
  state/ClockContext.jsx      ONE playback clock; everything reads t from it
  state/useSolution.js        debounced solving, model construction
  utils/format.js             number formatting (fixed, sig, fractions, TeX)
  utils/texify.js             backend plain text -> TeX (never alters values)
  utils/trajectory.js         cubic-Hermite interpolation of backend samples
  utils/presets.js            parameter vocabulary + the four experimental conditions
  components/                 NotebookCover, NotebookNavigation, NotebookPage, EquationBlock,
                              SystemSelector, ParameterEntry, ParameterSlider, ExperimentalPreset,
                              MechanicalDiagram, CircuitDiagram, SimulationStage, Readouts,
                              PlaybackControls, ResponseGraph (Plotly), DerivationPage,
                              DerivationSection, MatrixVisualization, VerificationSection,
                              PhysicalInterpretation, MarginalNote, Tex (KaTeX), BackendText
  sections/                   pages 01-04
  styles/                     self-hosted fonts (woff2) and a woff2-only KaTeX stylesheet
```

### Backend additions (additive, backward compatible)

`POST /api/solve` still returns `steps` and `plot.points[].{t,y}` exactly as before. It now also returns:

* `plot.points[].v`, `.a` — `y'` and `y''` from the existing `solve()` (used for velocity / current and for interpolation).
* `analysis` — built by `oscillator/analysis.py` from the existing modules: damping case, discriminant, roots,
  natural frequency, damping ratio, state matrix, eigenvalues, Wronskian check, initial-condition check,
  residual rows and an **RK4 trajectory** on the plot grid (via the existing `rk4_integrate`).
  `analysis.status` is one of `verified | comparison | skipped | error`, and is `skipped` whenever the
  existing RK4 step-count limit applies.

`GET /` serves `dist/index.html` when it exists.

## Run

```bash
pip install -r requirements.txt
npm install
npm run build          # writes dist/index.html (single file)
python app.py          # http://127.0.0.1:5000 — notebook + API on one origin
python -m unittest discover
```

Development with hot reload: run `python app.py` and `npm run dev`, then open the Vite URL with
`?api=http://127.0.0.1:5000` (the API allows localhost origins), or set `VITE_API_URL`.

### Offline archive

If the page is opened without a server (for example `dist/index.html` from disk), the four preset experiments
fall back to **recorded backend responses** in `src/data/archive.json`. The header then reads
*Archive · solver offline*, and any other parameters show an explanatory note instead of invented numbers.
Regenerate the archive with `python scripts/export_archive.py`.

## Honesty rules the interface follows

* Presets are drawn from real solver output, never from hand-made curves.
* Matrices and row operations in step 06 are the backend's trace, rendered verbatim.
* Verification status comes from `analysis.status`; without it the page never says "verified".
* The mass, the circuit carriers, the graph cursor, the readouts and the timeline all read one clock.
  Circuit carriers move by the charge that has flowed, `q(t) - q(0)`.

## Accessibility

Semantic landmarks and headings, a skip link, labelled controls, native range inputs (arrow keys scrub),
radio groups with arrow-key navigation for systems and presets, `aria-current` in the index, visible focus,
`prefers-reduced-motion` support (no auto-play, no page movement), and no horizontal scrolling down to 390 px.
