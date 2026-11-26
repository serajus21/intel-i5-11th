# Architecture

Unit 1 uses Three.js WebGL 2 with a perspective camera and OrbitControls.
Source modules are bundled by esbuild into `public/cpu-explorer.js`, a local
classic deferred script. Direct file opening still needs no server, module
fetch, CDN, or runtime network access. Rebuilding is a development task only.
The old Canvas 2D painter-order renderer has been replaced with depth-tested
meshes. The package view shows representative construction, not a core floorplan.

`src/data/package.mjs` describes the package guide. `package-model.mjs` builds
procedural geometry; `camera.mjs` fits bounds and keeps the camera outside the
package. `render-loop.mjs` owns coalesced, cancellable frame requests, and
`explorer.mjs` integrates the renderer, DOM, selection and lifecycle.
`exploration.mjs` owns visibility/isolation preferences and finite camera
transitions; `component-labels.mjs` projects surface anchors and lays out labels.
`processor.css` is scoped to Unit 1. The old conceptual metadata in
`src/data/components.js` is retained as historical metadata; it is not loaded.
`src/data/internals.mjs` supplies the current functional die/core descriptions
and level descriptors, independently of the package's physical-part guide.

WebGL initializes only when Unit 1 is first visible. The existing workspace
`cpuExplorer.refresh()` hook suspends/resumes drawing and preserves camera and
selection. Document visibility and resize events use the same hook. Inertia
requests frames only until it settles; reduced motion disables inertia.
Repeated contacts/passives use instancing. `render-quality.mjs` caps Balanced
rendering at ratio 1.5 / 2.5 million pixels, and Low power at ratio 1 / 1.25
million pixels. The effective ratio also respects the display ratio. Dimensions
are applied atomically with `setDrawingBufferSize`, cached across refreshes and
reapplied after context restoration. Hidden views defer resize work.
The lighting environment is generated locally once (again after context
restoration). No dynamic shadows, model downloads or continuous idle animation.
Context loss suspends drawing; successful restoration recreates the environment
without resetting lessons. No-WebGL failures leave the component guide usable.
GPU resources, observers and event listeners are disposed on page departure.

Stage B adds a bounded 0–100 assembly control. `package-model.mjs` stores local
layer groups with fixed assembled geometry and deterministic vertical offsets.
All groups use the same smoothstep separation parameter to maintain their
ordering. Top/bottom surface components and landing pads stay with their
substrate section. A cutaway perimeter represents underfill so die bumps are
visible. Dashed alignment guides are excluded from selection and camera bounds.

Per-layer bounds are cached once. Scrubbing translates those bounds and group
transforms; it does not recreate meshes, materials, instance buffers or guide
buffers. The controller adjusts its camera target and distance for the changed
envelope while retaining orbit orientation and relative zoom, subject to its
safety bounds. Selection outlines follow their components. Reset view changes
only the camera; Assembled changes separation to zero. Neither touches lessons.
The assembly control has no timer or autonomous animation. Native range-input
keyboard behavior is retained. Separation survives tab switches and graphics
context restoration, and its controls are disabled when WebGL is unavailable.

Stage C separates selection, camera focus, visibility and isolation. The guide
has an independent selection button and visibility button for each physical
part. Hidden meshes are explicitly excluded from raycasting. At least one
component stays visible. Isolation overrides visibility temporarily; leaving
isolation restores the user's hidden set. Show all clears the masks and focus.
Reset view retains masks/isolation and separation; Top/Underside retain focus.

Focus uses per-component cached bounds, a 420 ms eased orbit arc and a moving
target. Arc interpolation avoids flying through the package center on a
top-to-underside change. Input interrupts a flight; reduced motion snaps to
the destination. Hidden tabs/pages and lost graphics contexts suspend the
flight clock. A viewport aspect change finishes the flight before refitting.
Focus limits use the selected component's envelope, with additional clearance
against visible opaque slabs/dies. Focus leaves other parts visible; isolation
or the separation slider is needed to uncover enclosed geometry.

Seven sets of model-space surface anchors follow the existing layer transforms.
Labels are DOM buttons with SVG leader lines, updated only during requested
renders. A small screen-space layout gives the selected label priority, avoids
the HUD and viewport edges, and omits crowded labels. Seven opaque bounding
boxes provide conservative label occlusion; hundreds of contact instances are
not raycast on every frame. The stable component guide remains the keyboard
navigation path. Partial visibility suppresses whole-package alignment guides.
Stage C adds no physical meshes, runtime assets or dependencies.

Stage D adds `internal-model.mjs`: raised functional regions, instanced bank/lane
patterns, and selected relationship lines. The die view has eight selectable
regions; each core view has nine grouped functions. The drawing has no physical
scale, exact port/register/transistor counts, pipeline timing or live activity.
Cache sizes are checked against the captured lscpu evidence and Intel sources.

The controller switches among package, die and core descriptors. There is one
renderer and at most three lazily created model roots. All four core views reuse
one model; each keeps its own selection/focus/visibility/isolation and camera
pose in a bounded state map. Only one model root is visible. Cached roots are
reused on return, and all are disposed on departure. Guide reconstruction
removes its old listeners and labels. The Labels preference is global.

Before leaving a level, the displayed camera pose is saved, then residual
inertia is cleared. A return restores it, refitting only if the viewport aspect
changed. The package retains its separation while internal diagrams hide and
disable assembly controls. Metadata navigation works during context loss or
WebGL failure; geometry is activated only when rendering is available. Internal
layout surfaces block both picking and labels, and disappear during isolation.

Read-only diagnostics are available as `cpuExplorer.snapshot()` in the browser
console: renderer state, frame count, pending frame, viewport, camera, selected
component, separation percentage, focused/isolated part, hidden/visible parts,
label setting, active transition, current level, cached model count, draw calls
and triangle count. Stage E adds quality, reduced-motion state, drawing-buffer
dimensions/pixels and renderer geometry/texture counts. Counts are not memory
sizes. These are diagnostics, not a real CPU monitor. The user accepted Stages
A–D; Stage E's final browser review remains pending. CPU-only benchmark results
are recorded separately; no browser/GPU performance measurements are claimed.

Stage E's native View options disclosure contains rendering/motion choices and
navigation help. Close/Escape restores focus to its summary. App reduced motion
is combined with the OS preference using logical OR, so the OS always wins.
Quality/motion preferences are session state shared across levels, with no local
storage or timers. Stable visibility-toggle names and one concise selection
status avoid reading the whole inspector on every selection. Projected label
selection transfers focus to the stable canvas before labels can be culled.
All settings listeners use the same disposal lifecycle as other controls.

Unit 1 has no arithmetic simulation. Unit 2 adds an independent pure model in
src/simulation/addition.js and a DOM controller in src/ui/addition.js. The model
uses immutable operand/step states and derives visible storage snapshots.
Only four teaching stages exist, so stepping backward needs no growing history.
There are no timers or rendering loops in the addition lab.

## Reserved boundaries
- src/simulation/: deterministic state transitions; no rendering dependencies.
- src/visualization/: scenes, camera navigation, selection, and state display.
- src/ui/: controls, inspector, explanations, and navigation.
- src/data/: sourced hardware descriptions and curated lesson data.
- public/: static assets, added only as needed.
- tests/: meaningful simulation and integration checks as units arrive.

## Efficiency
Load detail on demand. Render on change or while an animation is active.
Pause hidden tabs. Bound scene complexity and simulation history. Release unused
scene resources. Prefer simple geometry and avoid costly effects by default.
Measure idle activity, interaction frame rate, load time, and memory on the
user's laptop in Unit 1; record browser, viewport, and method before setting
numerical performance targets. Static pixel/geometry budgets and CPU-only
microbenchmarks are recorded in `VERIFICATION.md`; browser frame rate, browser
memory and power remain unmeasured.

## Model contracts
Define bit width and signedness explicitly. Preserve carry separately from
truncated result. Keep snapshots or deterministic replay for backward stepping.
Do not equate a teaching step with a real processor clock cycle. Every visual
component must identify whether it is documented, simplified, or illustrative.


## Unit 3 integration
src/simulation/bit-addition.js derives immutable snapshots from operands and an
0–8 cursor. XOR/AND/OR operations compute each full-adder stage independently
of Unit 2's whole-number addition. Tests cross-check both models exhaustively.
src/ui/bit-addition.js owns bounded timer playback and rendering. Unit 2's
prepare handler calls BitLab.load after validation; normal Unit 2 stepping
never changes the trace. Script order initializes both models and the trace
controller before the addition controller sends its first operands.


## Unit 4
src/simulation/nand.js builds a four-device graph and checks output-node
reachability to each supply rail. src/ui/nand.js renders this state into a
fixed SVG switch schematic and inspector. No dependency on adder state;
all four valid input combinations have exactly one connected rail. No timers.


## Workspace shell (applies to future units)
workspace.js runs after unit controllers and moves their existing DOM nodes;
it does not rebuild inputs or instantiate duplicate models. Each panel has a
heading, a unit-content area (visualization + scrollable inspector), and a
unit-controls bar. Exactly one panel is visible. workspace.css bounds the app
to the dynamic viewport height and confines overflow to content panes.
New units must join the tab configuration and this panel contract. Expose a
pause lifecycle hook for asynchronous units and preserve state while hidden.
Do not append additional full-page lessons below the workspace.


## Unit 5
instructions.js derives immutable architectural snapshots for a bounded
four-instruction program. ui/instructions.js owns independent operand fields
and renders registers, flags, instruction progress and diffs. The prestructured
panel follows the workspace contract without rearrangement. No timers.


## Units 6 and 7
C journey is a seven-stage read-only artifact viewer with bounded index state.
Build evidence is static local data, not generated on page load. Memory uses
immutable four-byte arrays and base-256 arithmetic, avoiding signed 32-bit JS
coercion for values above 2^31. Its controller retains only one prior write.
Both panels use the native workspace contract without timers or shared-input
coupling to earlier labs. All seven tabs remain mounted while hidden.
