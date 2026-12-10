# Revolve-3D (v3)

An interactive teaching aid for volumes of revolution and areas between curves (Matriculation Mathematics), built for the i-Math Innovation Competition 2026. It helps students choose the setup of an integral: the axis, the disk or washer method, which curve is outer, the limits and the integrand. Then it shows the solid in 3D. The Area pages cover the same setup for areas, without the solid.

Working title: **Revolve-3D**. English and Bahasa Melayu (BM) are both included.

## Open it

1. Unzip the folder, keep all sub-folders together.
2. Double-click `index.html`. It runs offline in any modern browser, on a phone or a computer.
3. Keep the `vendor/` folder next to `index.html`. It holds the 3D library (three.js) and the maths library (math.js), so no internet connection is needed.

## What is inside

| Page | What it does |
|---|---|
| **Home** | Explains the problem and how to use the site in class. |
| **Formulas** | A volume guide (disk or washer, dx or dy, which radius is R) and 12 integration formulas. Each formula has a slider and a live check: the slope of the answer must equal the original function. |
| **Volume** | Three sub-pages. **Practice**: six checked steps (variable, method, outer radius, limits, integrand, volume); the 3D solid appears when the problem is solved. **Simulator**: four steps. (1) Input: any curve (or two), the axis and the limits; about the y-axis, shells (y = f(x)) or disks (x = f(y)). (2) Intersections: where the curves meet, and confirm the limits. (3) Formula: pick the outer curve (disks) or the upper curve (shells), then see the working. (4) 3D & Slice: drag the solid, move the slice, and check with Simpson's rule. **Quiz**: three parts of five questions. |
| **Area** | Three sub-pages. **Simulator**: the same four steps (Input, Intersections, Formula, 2D Area & Slice), with a strip of width dx, no π. **Practice**: five checked steps (variable, upper curve, limits, integrand, area), 2D only. **Quiz**: part 1 is the setup (multiple choice), part 2 is the area as a number. |
| **Derivative Lab** | Type any function of x (or pick an example) and see f, f′ and f″ as formulas, as values at x, and as graphs. 2D: split view or the same axes, with the tangent at x. 3D: a ribbon through f, f′ and f″, or the phase path. Drag x, or press Animate. α and β in a function become sliders. `log` is base 10 and `ln` is base e. |
| **Volume Lab** | Type any curve of x (or pick an example) and the limits. See the volume as a formula and a value, a slice at x, and a 2D or 3D picture. Revolve about the x-axis (disks and washers) or the y-axis (shells). |
| **Area Lab** | Type one or two curves of x and the limits. See the area between them as a formula and a value, a strip at x, and a 2D or 3D picture. Where the curves cross, the upper curve changes. |

The language switch (EN / BM) is at the top right. The choice is remembered on the device. The Theme button switches between the light theme (off-white #F7F3EC with mint #B3D1C5) and the dark theme.

## Using it in class

1. Open **Volume ▸ Simulator**, pick a preset and rotate the solid (about 5 minutes).
2. Students work through **Volume ▸ Practice**, one problem at a time.
3. Use the **Formulas** volume guide to explain which method to choose and why.
4. Finish with **Volume ▸ Quiz**. Part 2 tests the setup, not only the final number.
5. For areas, use **Area ▸ Practice**, then **Area ▸ Quiz**.

## Changes from v2

- Volume and Area are separate pages. Each has its own Practice and Quiz. Old links such as `#practice` and `#quiz` still open the Volume pages.
- New Area Practice and Area Quiz (`js/area.js`).
- Theme: mint #B3D1C5 and off-white #F7F3EC. Text on mint fills is dark ink, so it stays readable.
- The tutor prompt (u-substitution and integration by parts) is saved as `docs/tutor-prompt.md`. It is not part of the app's pages. Paste it into Gemini or Claude as a custom instruction.

## Changes from v1

- The Laws tab is removed. Formulas, Volumes (now Practice and Simulator) and the Quiz remain.
- Practice mode, "choose the setup", built around the lecturer's feedback that students struggle with the setup, not only with the calculation.
- English / Bahasa Melayu switch.
- The volume guide is on the Formulas page.
- Corrected washer preset: y = 4 and y = x² now run from −2 to 2 (they meet at x = ±2). The v1 range from 0 to 2 covered only half the region.
- Added a y-axis washer preset (x = 1 and x = y²).

## Files

```
index.html          the page (all sections)
css/style.css       layout, colours, light and dark themes, print styles
js/core.js          all English and BM text, language switch, DOM helper
js/engine.js        volume engine: polynomial fit, exact working, numerical check
js/problems.js      the shared volume problem list used by Practice and the Quiz
js/viewer.js        2D region plot and 3D solid (three.js)
js/sim-shared.js    shared simulator maths, plots, tap picking and the shape match
js/simulator.js     Volume Simulator page (four steps; disks, washers and shells)
js/area-simulator.js Area Simulator page (four steps; 2D strip)
js/practice.js      Volume practice (six checked steps)
js/quiz.js          Volume quiz (three parts)
js/area.js          Area practice and Area quiz (2D only)
js/formulas.js      Formulas page (volume guide and formula cards)
js/derivative-engine.js  Derivative Lab maths: reading, differentiating (math.js), MathML
js/derivative-plot.js    Derivative Lab graphs (2D and 3D, both on a plain canvas)
js/derivative.js    Derivative Lab page
js/labs.js    Volume Lab and Area Lab pages (built like the Derivative Lab)
js/app.js           routing, language and theme switches, start-up checks
docs/tutor-prompt.md  AI tutor instructions, to paste into Gemini or Claude
vendor/             three.js r128 and math.js 12.4.1 (licences included)
```

## Limits

- The step-by-step working covers polynomials up to degree 4, a single c·eᵏˣ term and a single c·ln x term. Other functions show the numerical volume only, and the site says so.
- The Simulator's shell and area working covers polynomial curves only. Other functions show the numerical result.
- Area practice and quiz use polynomial boundaries whose area is a rational number. The semicircle problem is left out because its area contains π.
- The 3D view needs WebGL. Without it, the 2D views still work and a notice appears.
- The Derivative Lab was moved here from the Matriculation-Maths project. Its photo scanner (Take Photo, Live Camera) was not migrated: it needs a server and an AI key, and this site works offline.

## Maintaining it

- **Text:** every sentence is in `js/core.js`, in two blocks (`en` and `bm`). Add a key to both.
- **Volume problems:** the practice problems are in `PROBLEMS` in `js/problems.js`. Each one needs `ax` (the axis variable), `f`, `g` (empty for a disk), `a` and `b`. Area reuses this list and skips any problem whose boundary has a square root.
- **Libraries:** if you replace the files in `vendor/`, keep the same names and versions. The site was tested with three.js r128 and math.js 12.4.1.

## Credits and licences

- Three.js (MIT). Licence: `vendor/LICENSE-three.txt`
- math.js 12.4.1 (Apache-2.0). Licence: `vendor/LICENSE-mathjs.txt`
- Team: [group member names to be added]
