# Intel i5-1135G7 CPU Learning Simulator

An interactive educational web application connecting C, instructions, registers,
bit operations, gates, and illustrative transistor circuits.

## Current status
Units 1–7 and the one-screen workspace accepted by the user.
Unit 1 visual upgrade: Stages A–D accepted. Stage E polish and automated
verification are complete; final browser/laptop review is pending.
See `docs/VERIFICATION.md` for results, measurement limits and review steps.

Open `index.html` directly in a modern desktop browser (Ctrl+O, then select the
file). Keep the `src` and `public` folders beside it. No server, installation,
CDN, or internet connection is required to use the app. Unit 1 requires WebGL 2;
its component guide remains usable if 3D is unavailable.

Unit 1 now shows a representative mobile processor package using Three.js:
two dies, flip-chip connections, a layered substrate, illustrative copper
routing/vias, surface passives, and underside solder contacts. Drag to
orbit; right-drag or Shift-drag to pan; scroll or use − / + to zoom. Touch:
one finger orbits, two fingers pan/pinch. Select a visible part or a guide
button. Focus frames the selected component; Isolate temporarily shows only
that part. Eye buttons hide/show individual components. Exit isolation restores
those visibility choices; Show all restores and fits the whole package.
Clickable labels follow visible surfaces and avoid overlap; toggle them with
Labels. Enclosed surfaces need separation, isolation or hiding a covering part.
Top view and Underside fit the current focus; Reset view fits the visible parts.
With the canvas focused: arrows orbit, Shift + arrows pan, + / − zoom, T/B
select top/bottom, F focuses, I toggles isolation, Escape leaves isolation or
focus, and R or 0 resets the camera. Double-clicking a visible part focuses it.

Use the **Assembled ↔ Exploded** slider to separate the package, or click its
endpoint buttons. With the slider focused, arrows adjust it; Home/End select
the endpoints. Camera framing follows the expanding bounds while preserving
the viewing angle and relative zoom. Reset view fits the current separation;
Assembled returns the parts to their original positions. Separation is retained
when switching units. The guide explains the simplified layer stack and the
cutaway underfill. Focus, visibility, isolation and labels also persist between
units.

Choose **Open processor die** from the package overview or Processor die entry.
Inside, inspect four cores, shared L3, graphics, memory control and interconnect.
Select a core, then **Open Core** to inspect its front end, scheduling,
register storage, integer/vector execution, load/store, L1 data, L2 and retirement.
These are 3D functional diagrams; their placements, dimensions and repeated
bank patterns do not reproduce Intel's physical floorplan. Select a region to
read its role and connection to C; relationship lines are not live signals.

Breadcrumbs and **Back** restore your previous level, including camera,
selection, hidden parts and isolation. Each core has independent viewing
choices. The Labels setting applies across levels. The assembly slider belongs
only to the package and its separation is retained while exploring internals.
Focus, isolation and visibility work in all three levels. Internal guides remain
available if WebGL is unavailable.

**View options** beside the model contains navigation help, **Balanced / Low
power** rendering and **Follow system / Reduced** camera motion. Low power caps
3D resolution for large or high-density displays; text stays sharp. Reduced
motion removes focus animation and orbit inertia, and your system preference
is always respected. These options persist across units and levels for the
current page session. Escape or the Close button closes the options panel.
Inspector breadcrumbs stay visible while reading longer explanations.

The addition lab accepts operands 0–255. Step through loading, addition, and
storing; use Back or Reset addition to inspect earlier states. Editing inputs
starts a fresh run. Try 255 + 1 to see a zero result with carry-out 1.

Run local logic checks from this directory:
- `node tests/unit1.cjs`
- `node tests/unit1-internals.cjs`
- `node tests/unit1-polish.cjs`
- `node tests/unit2.cjs`
- `node tests/unit3.cjs`
- `node tests/unit4.cjs`
- `node tests/unit5.cjs`
- `node tests/unit6.cjs`
- `node tests/unit7.cjs`
- `node tests/workspace.cjs`
Or run `npm test` for the complete suite. Unit 1 tests use actual Three.js
geometry, raycasting and OrbitControls with a mock DOM/renderer. The other
units use logic and mock-DOM checks. These do not verify browser pixels or
performance on the user's laptop.

For development only: `npm ci`, then `npm run build` after changing Unit 1's
modules. The generated `public/cpu-explorer.js` is already included. No build
step is needed to open the app. See `docs/UNIT1-UPGRADE.md` for scope, sources,
implementation details and `docs/VERIFICATION.md` for the final review checklist.
For a CPU-only development benchmark, run `node scripts/benchmark-unit1.mjs`.
It measures geometry and label calculations, not browser/GPU performance.

## Start here
- docs/PLAN.md — scope, roadmap, and acceptance checks
- docs/HARDWARE.md — observed hardware and interpretation
- docs/ARCHITECTURE.md — module boundaries and efficiency principles
- docs/PROGRESS.md — current status and review log
- docs/templates/UNIT.md — reusable unit brief and review checklist
- docs/evidence/lscpu.txt — captured hardware report

## Working agreement
Work only in this project folder. Obtain user authorization before implementing
or modifying a unit. Implement one agreed unit, verify it, report results, and
wait for review and authorization before the next unit. Do not build all units
at once. Future units require their own authorization.

## Accuracy
Label documented Intel behavior, simplified CPU models, and illustrative
circuits separately. This is not an exact physical replica, a cycle-accurate
Intel emulator, or a live view of the host processor. Simulation state drives
visuals, never the reverse.


## Unit 3: bit trace
Choose operands in Unit 2, then use the Bit trace navigation link. Step through
bits 0–7, or press Play and adjust step duration. Try 3 + 1 to see carry move
through the first two bits, or 255 + 1 for a carry chain through all eight bits.
Previous bit restores unknown outputs; Reset trace returns to the start.
Input edits/presets reset both labs. Their playback controls are independent.
Hidden tabs pause playback; resume explicitly. Narrow screens can horizontally
scroll the eight-stage schematic. This illustrates ripple carry, not Intel's
actual adder implementation.


## Unit 4: inside a NAND gate
Select “04 / Gates.” Toggle A and B or apply truth-table rows. Both
inputs at 1 pull the output low; every other combination pulls it high.
Inspect P-A/P-B/N-A/N-B to understand the parallel pull-up and series pull-down.
Closed switches and open gaps update with the inputs. The schematic models
ideal stable connections, not current flow, analog behavior, or Intel layout.


## One-screen workspace
Open index.html and hard-refresh after updates (Ctrl+Shift+R). Persistent tabs
switch between Processor, Addition, Bit trace, Gates, Instructions, C journey, and Memory. State stays mounted
and is preserved while switching. Arrow keys, Home, and End navigate focused
tabs. A URL fragment can select an initial unit without scrolling the page.

The viewport has a visualization pane, an inspector, and a persistent control
bar. Long explanations scroll within the inspector; constrained windows may
also scroll inside the visualization pane. Narrow screens stack the inspector
beneath the visualization. The document itself no longer scrolls between units.
Units 2 and 3 share the input bar. Changing inputs resets both models; switching
tabs does not. Leaving Bit trace pauses it; returning requires explicit Play.
Future units must use the same shell and must not extend the document vertically.


## Unit 5: Instructions
Select 05 / Instructions. Execute the four-line MOV/ADD lesson, inspect register
and flag changes, then step backward or reset. Try 255 + 1 (CF=1, OF=0),
127 + 1 (CF=0, OF=1), and 128 + 128 (CF=1, OF=1). The final MOV preserves
ADD's flags. Inputs are independent of the earlier addition/bit-trace labs.
The example is fixed Intel-syntax assembly, not an arbitrary assembler/emulator.

Optional native verification on a compatible x86-64 development machine:
compile tests/unit5-native.c with `cc -O2 -mno-red-zone` to a temporary binary,
then pass that absolute executable path to `node tests/unit5.cjs`. This optional
cross-check was not completed here due to an execution permission error.


## Unit 6: C journey
Follow Source, Preprocess, Compile, Assemble, Link, Load, and Execute.
examples/add8.c is the real source. src/data/c-build.js records actual local
build artifacts and compiler options. This compiler uses LEA for addition;
loading is conceptual and execution output is predicted, not a captured run.
The executable was built successfully but not executed. Stages are selectable
and reversible; no arbitrary code compilation happens inside the browser.

## Unit 7: selected memory extension
Store an unsigned 32-bit decimal word and inspect its four little-endian bytes.
Click a byte, select a simulated address, write a value 0–255, and inspect the
reconstructed word. Undo reverses the latest successful write only. Reset
restores 0x12345678. Addresses 0x1000–0x1003 are teaching labels, not process
addresses. Unit 7 is this one bounded extension; further features need new scope.
