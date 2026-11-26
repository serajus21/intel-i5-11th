# Progress

## Preparation — complete, 2026-11-14
- Inspected the empty target folder.
- Ran lscpu and confirmed the user's CPU model.
- Recorded hardware evidence and the agreed seven-unit roadmap.
- Added planning documents, a unit template, and reserved source directories.
- No application implementation, package installation, or server startup.

## Unit status
| Unit | Status |
| --- | --- |
| 1 — Rotatable overview | Accepted by user; navigation comfortable on laptop |
| 2 — Addition state model | Accepted by user: correct results and predictable stepping |
| 3 — Bit-level animation | Accepted by user: carry behavior matches calculation |
| 4 — Gates and transistors | Accepted by user: truth tables and switching agree |
| 5 — Intel instruction lesson | Accepted by user |
| 6 — C connection | Accepted by user |
| 7 — Extensions | Memory lesson accepted by user |

## Unit 1 — implemented, 2026-11-14
User authorized Unit 1 implementation. Added index.html, CSS, component data,
and a dependency-free orthographic 3D renderer using Canvas 2D projection.
Seven selectable blocks, depth-sorted faces, full horizontal orbit, vertical
view adjustment, zoom limits, top view, reset, keyboard and pointer controls.
Responsive layout; inspector buttons provide a keyboard alternative to picking.
Rendering is event-driven, device pixel ratio capped at 2; no idle animation loop.

Validation completed:
- JavaScript syntax checks passed for both scripts.
- tests/unit1.cjs passed: seven selections, render scheduling, zoom limits,
  reset, top view, keyboard/pointer orbit, and hidden-tab scheduling.
- All local HTML assets and documentation references exist.
- HTML/CSS/JS assets total 18,020 bytes before documentation and tests.

Verification limitation: browser automation rejected file:// navigation under
its URL policy. No browser screenshot, real pointer hit-testing validation,
responsive visual inspection, FPS, or actual memory/CPU benchmark was obtained.
The mock runtime verifies behavior but cannot establish browser appearance or
performance. User browser review remains required before calling acceptance done.

## Next action
User opens index.html and reviews Unit 1 Stage D internal views.
Units 1–7, the one-screen workspace, and upgrade Stages A–C are accepted.
Stage E remains unstarted.

## Unit 1 correction — far-side visibility
The user's screenshots exposed incorrect occlusion: sorting all faces by their
average depth placed large base-plate faces over far-side component tops.
The renderer now orders the three disjoint horizontal layers first (substrate,
inner plate, components), then sorts faces by depth within each layer. Layer
order reverses below the package, preserving natural underside occlusion.
Picking uses the same corrected paint order.

Added a regression checking seven component top selections through 108 camera
orientations (two elevations and full horizontal sweeps). It failed on core1
with the old renderer and passes after the correction. Existing interaction
checks and JavaScript syntax validation also pass. Browser visual review remains
with the user; no new browser screenshot or performance measurement was taken.


## Unit 2 — addition state model
User accepted Unit 1 navigation and authorized Unit 2. Added a separate addition
lab above the preserved overview, with navigation links between the two sections.
Pure addition model lives in src/simulation/addition.js; DOM controller lives in
src/ui/addition.js. The app remains buildless, offline, and directly file-openable.

Features:
- Decimal inputs restricted to unsigned four-bit operands (0–15).
- Ready, Load operands, Add, Store result: deterministic teaching steps.
- Separate operand slots, adder output, carry-out bit, and destination.
- Decimal, binary, and hexadecimal readouts; empty values differ from zero.
- Before/after inspector highlights values changed by the latest step.
- Backward stepping restores state; reset preserves inputs and empties storage.
- Editing inputs or choosing a preset starts a new run; invalid inputs clear the
  old run and disable stepping with an accessible error message.
- No clock-cycle, Intel register, or bit-level animation claims.

Validation:
- All 256 operand pairs checked against independent bitwise expected results.
- Intermediate states, carry reconstruction, immutable transitions, forward/back
  bounds, replay, reset, and invalid inputs pass.
- UI mock integration checks pass for stepping, zero, carry, presets, invalid
  input recovery, backward clearing, and reset.
- Unit 1 checks, including all 108 rotation orientations, remain passing.
- New scripts pass syntax checks; local assets, anchor targets, and unique HTML
  IDs verified.
- No new browser visual inspection or laptop performance measurement. Prior
  browser-tool local-file URL restriction remains a verification limitation.

Unit 3 has not started.

## Unit 2 revision — unsigned eight-bit addition
User verified Unit 2 works and requested eight-bit width. This supersedes the
four-bit scope recorded above. Inputs now accept 0–255; output and destination
retain the low eight bits, with separate carry-out above 255. Binary values
use eight digits and hex uses two. Presets now include 255+1 and 255+255.
Updated current README and roadmap; historical entries above remain unchanged.
Reduced binary letter spacing to accommodate eight digits in the state cards.

Validation: all 65,536 operand pairs pass, including intermediate states,
reverse stepping and reset. UI checks pass for eight-digit padding, hex,
255+255 = 510 (destination 254, carry 1), and rejection of 256. JavaScript
syntax and the entire Unit 1 suite also pass. Browser visual review remains
with the user. Unit 3 has not started.


## Unit 3 — eight-bit ripple-carry trace
User accepted Unit 2 and authorized Unit 3. Added a pure bitwise model and a
separate trace controller, with its own section below the addition lab.
The trace shares operands but intentionally has independent playback; this is
explained in the UI. Input edits/presets reset both models, and invalid input
clears both. Unit 2 step/back/reset actions do not move the trace.

Eight full-adder stages show operand bits, carry-in, sum, carry-out, and status.
Bit 0 is rightmost. Unknown values stay blank and incomplete output stays dotted.
Next/Previous, Play/Pause, three durations, and Reset trace are provided.
Only one pending timeout is allowed; manual actions, operand changes, invalid
input, completion, and hidden tabs cancel it. Visibility restoration never
automatically restarts playback. Reduced motion disables color transitions.
The schematic scrolls horizontally on narrow screens. It is explicitly an
illustrative ripple-carry design, not Intel's circuit or clock timing.

Checks passed:
- All 65,536 pairs: each sum bit and carry, partial outputs, reverse replay,
  bounded stepping, and final agreement with Unit 2.
- Fake-clock UI integration: play/pause, speed, back/reset, completion, hidden
  tabs, invalid input and operand replacement; no pending timer after stopping.
- Unit 2 integration: shared operand notification and independent stepping.
- Full Unit 1 and Unit 2 suites, script syntax, assets, IDs and section anchors.

Browser-tool file URL restrictions prevent visual automation as before.
Actual visual layout and laptop comfort are pending user review. No CPU/memory
benchmark or browser screenshot claimed. Unit 4 has not started.


## Unit 4 — selected circuit: CMOS NAND
User accepted Unit 3 and authorized Unit 4. Implemented a two-input NAND
lesson with four ideal transistor switches: parallel pMOS pull-up and series
nMOS pull-down. A graph connectivity model derives output from connections to
VDD/ground rather than hardcoding the NAND output. The diagram uses labeled
switch equivalents, not physical transistor shapes or analog simulation.

Features: independent A/B toggles, selectable truth-table cases, output and
rail status, open/closed SVG geometry, and four transistor inspector buttons.
Text distinguishes an ON switch from a complete rail path. No timers or
continuous animations. It is a standalone selected circuit, explicitly not
a transistor expansion of Unit 3's adder or Intel's physical implementation.

Reference: https://computationstructures.org/notes/cmos/notes.html
Verified NAND series/parallel topology and ideal NFET/PFET switching rules.

Validation: all four states match NAND; each connects exactly one supply rail.
All transistor states, input rejection, immutable snapshots, UI toggles,
truth-row application, switch geometry, device inspection and reset checked.
Page IDs, controller targets, navigation anchors and assets checked. Browser
visual review remains pending due to prior local-file automation restriction.
Unit 5 has not started.


## One-screen workspace rework — implemented
User approved all three rework stages. Added src/ui/workspace.js and
src/ui/workspace.css. All four existing units mount once and are rearranged
into tabs, visual panes, inspectors, and persistent control bars. Original
nodes and IDs remain intact, preserving handlers and simulation state.
The shared operand bar appears in Addition and Bit trace. Long content uses
contained scrolling, not document scrolling. Small windows stack the inspector.

Leaving the Bit trace tab pauses playback without resetting it. CPU refresh
handles canvas resizing when its panel becomes visible. Tabs support keyboard
arrows, Home/End, roving focus, ARIA selection and initial URL fragments.
A structural test caught and fixed a toolbar lookup on a detached CPU subtree.

Verification completed after resuming the interrupted work:
- Workspace DOM integration passes for all four panel transformations, single
  visibility, original node preservation, shared inputs, keyboard tab behavior,
  fragment fallback, and pause/resize hooks.
- Actual bit-controller pause test preserves trace values and clears its timer.
- All Unit 1–4 suites pass, including exhaustive 65,536 addition/bit-trace pairs.
- Workspace syntax and local references/unique HTML IDs pass.

Limit: no browser visual/responsive measurements were made; prior browser-tool
file URL restrictions still apply. Structural tests do not prove pixel layout.
User visual review is pending. Unit 5 remains paused.


## Unit 5 — fixed Intel instruction lesson
User accepted the one-screen workspace and authorized Unit 5. Added a fifth
Instructions tab using the same panel/inspector/control contract.
Supported lesson only: MOV AL, imm8; MOV BL, imm8; ADD AL, BL; MOV CL, AL.
Independent decimal operand inputs 0–255, register displays, six status flags,
next-instruction marker, backward replay, reset, presets, and before/after table.
Byte register aliases and preserved/unmodeled upper bits are explained.
Unobserved initial values use ?/Not observed, not invented hardware zeros.
No parser, memory instructions, full RFLAGS, RIP, or execution timing claims.

References checked: Intel SDM Vol. 2 ADD and MOV entries and Vol. 1 status flags.
ADD writes the destination and updates CF/OF/SF/ZF/AF/PF; these MOV forms leave
flags unchanged. Reference links are included in the lesson.

Validation passed:
- All 65,536 pairs checked for ADD result and all six flags against independent
  unsigned/signed range, nibble carry, bit-count parity and result-bit calculations.
- Four instruction snapshots, source preservation, MOV flag preservation,
  backward replay, endpoints, invalid input, UI reset/presets/recovery.
- Five-tab structural tests and complete Unit 1–4 test suites.
- Script syntax, page IDs, controller references and local assets.
Optional native oracle source compiled, but Node's execution attempt returned
EPERM; the native cross-check is NOT counted as verified. This is separate from
all passing JS checks. Browser visual review remains with the user; no new
browser layout or performance measurements claimed.
Unit 6 has not started.


## Units 6 and 7 — sequential implementation
User accepted Unit 5 and authorized Units 6/7 one after another for joint review.
Selected Unit 7 scope: four-byte little-endian memory, not every CPU extension.

Unit 6 completed and tested first. A real C example was preprocessed, compiled
with -std=c11 -O1 -fno-inline -S -masm=intel, assembled and linked successfully.
Compiler and artifact evidence saved in src/data/c-build.js; source saved in
examples/add8.c. Actual assembly uses LEA, explicitly contrasted with Unit 5's
ADD flags. Loading is conceptual; execution is a predicted C-language result.
No claim that the resulting executable was run. Seven-stage UI tests pass.

Unit 7 then implemented: pure four-byte memory model, unsigned word storage,
byte selection/edit, address labels, reconstructed value, one-level undo/reset.
All 1,024 byte/offset combinations pass; 4,096 words match independent DataView
little-endian conversion. Boundary, invalid write preservation, selection,
undo, reset and UI tests pass.

All seven workspace panels and all Unit 1–7 suites pass. Assets, controller IDs,
unique IDs and scripts checked. Existing browser automation limitation remains:
no new rendered browser measurements, screenshots or performance claims.
Joint visual review is the next action. Any further extension needs new scope.


## Unit 1 upgrade — Stage A (2026-11-15)

User accepted Units 6/7, approved the five-stage Unit 1 proposal, and authorized
Stage A only before review. Work resumed after the usage interruption.

Replaced the Canvas 2D overview renderer with a bundled Three.js/WebGL 2 package
viewer. Added an original representative two-die mobile package, substrate,
passives and underside contacts; lighting/reflections; mouse/touch/keyboard
orbit, pan and zoom; top/underside/reset fits; and basic component inspection.
The inspector distinguishes documented package facts from illustrative geometry.

The generated classic script and local assets preserve direct index.html use.
Rendering initializes on first visibility, settles to idle, suspends while hidden,
and handles context loss without changing lesson data. Reduced motion removes
inertia. Dependencies and their integrity metadata are pinned, and the Three.js
license accompanies the bundle. See UNIT1-UPGRADE.md for details and sources.

New Unit 1 geometry/camera/lifecycle and shipped-bundle fallback checks pass.
Existing Unit 2–7 suites and the workspace integration suite pass. Units 2–7
markup and source files remain unchanged. No rendered browser-pixel or laptop
performance result is claimed; browser review is still required.

Stages B–E have not started. Next action: user reviews Stage A in the browser.


## Unit 1 upgrade — Stage A accepted; Stage B implementation (2026-11-15)

The user confirmed Stage A's navigation, visual direction and laptop
responsiveness, then authorized Stage B: detailed package and assembled/exploded
control. Work resumed after an interruption; Stage C remains unstarted.

Added representative flip-chip bump connections, cutaway underfill, three
insulating substrate sections, two copper routing layers and via samples.
Added underside passives and an illustrative central clearance in the sampled
BGA contact grid. Package dimensions remain 45.5 × 25 mm; construction and
separation distances are explicitly illustrative. Generic package construction
references are linked in UNIT1-UPGRADE.md and in the package view.

A native 0–100 range input and Assembled/Exploded buttons separate the model
reversibly. Camera framing follows its bounds without changing orbit orientation;
selection outlines follow parts. Landing pads/passives remain on their substrate
surfaces. Reset view fits the current state without resetting separation. The
existing one-screen dock accommodates both camera and assembly controls.

Geometry/material/instance buffers are reused during scrubbing. There is no
assembly playback timer. The controls follow the existing WebGL fallback and
context recovery behavior. Separation, selection and camera survive tab changes.

Stage B automated checks cover 202 assembly states, independent bounds, stable
resources, layer ordering, attachment relationships, 54 extra fit cases, input
validation, endpoints, moved-part selection and context/tab preservation.
All Unit 1–7 and workspace checks pass. Units 2–7 source/markup and shared shell
files remain unchanged. No new browser pixels or laptop measurements are claimed.

Next action: user browser review of Stage B. Stages C–E have not started.


## Unit 1 upgrade — Stage B accepted; Stage C implementation (2026-11-15)

The user confirmed Stage B's model clarity and separation behavior, then
authorized Stage C component exploration. Work resumed after an interruption.

Added Focus and double-click focusing, temporary Isolate/Exit isolation,
per-component eye buttons, Show all, and clickable surface labels with a Labels
toggle. The camera follows new guide selections while focused or isolated.
Hidden visibility choices return after isolation; the last visible component
cannot be hidden. Focus on solder contacts chooses an underside angle.

Focus transitions use eased orbit arcs and settle to idle. User camera input
interrupts them; hidden tabs/pages and graphics loss pause their clock; reduced
motion removes animated movement. Scope-aware camera bounds and solid clearance
permit closer component views. Labels omit covered/crowded surfaces and avoid
one another, scene headers and the caption. Hidden parts cannot intercept picks.
No physical model geometry or dependencies were added.

Validation: npm run build and npm test pass. New checks cover 189 component
fits, 216 label layouts, occlusion, isolation/visibility restoration, focus
following, interrupt/pause/reduced-motion behavior, context-state retention,
hidden-mesh hit filtering, label actions, resize and no-WebGL fallback. Earlier
assembly/navigation checks and all Unit 2–7/workspace suites pass. The bundle
remains local/offline; meshes and instancing budgets are unchanged.

Changes are confined to Unit 1 source/markup/styles, its bundled output/tests,
and project documentation. Units 2–7 and the shared workspace remain unchanged.
No rendered browser-pixel, accessibility-tree or laptop-performance verification
was completed here; the recorded browser local-file restriction remains.

Next action: user reviews Stage C using UNIT1-UPGRADE.md. Stop before Stage D.


## Unit 1 upgrade — Stage C accepted; Stage D implementation (2026-11-16)

The user confirmed comfortable close inspection and reliable navigation, then
authorized internal views. Work continued from the saved implementation after
an interruption.

Added Package → Processor die → Core 0/1/2/3 navigation. The die view exposes
four cores, shared L3, graphics, memory control and interconnect. A core view
groups front end, rename/scheduling, physical register storage, integer ALUs,
vector/FP execution, load/store, L1 data, L2 and retirement. Inspectors connect
each role to C and distinguish architectural names from physical storage.

Internal geometry is a functional teaching layout, with explicit scale/layout
limits. Intel product/platform documents, the Willow Cove Blueprint diagram,
general execution references and local cache evidence support the descriptions.
No exact Intel floorplan, full transistor circuit, execution timing or live CPU
monitoring is claimed. Relationship lines are static and highlight on selection.

Focus/isolation/visibility/labels work across levels. Breadcrumbs and Back restore
each view's camera and inspection choices; package separation survives the
round trip. The assembly slider is hidden/disabled for internal diagrams.
Only three model types are created lazily and reused; four core contexts keep
independent choices. Rebuilt guides release their listeners. The component
guides remain navigable without WebGL and during graphics-context loss.

Targeted checks pass: 204 block fits, 408 orbit picks, 144 internal label layouts,
cache values against hardware evidence, backdrop occlusion, relationship hiding,
exact view restoration, per-core state, model reuse, resize, fallback/context
navigation and disposal. A return-pose regression caught residual inertia; the
displayed pose is now saved before clearing it.

Final verification: npm run build and npm test pass for both Unit 1 suites,
Units 2–7 and the workspace. A hash/markup comparison with the Stage C baseline
confirms Units 2–7 source, markup, tests and the shared shell are unchanged.
All 160 page IDs are unique and local references exist. The shipped bundle is
636,332 bytes. No runtime dependency or asset download was introduced.

Next action: user browser review using the Stage D checklist in UNIT1-UPGRADE.md.
No real browser-pixel or laptop-performance measurements were made here; the
recorded local-file browser restriction remains. Stop before Stage E.


## Unit 1 upgrade — Stage D accepted; Stage E polish (2026-11-16)

The user confirmed educational clarity and accurate labeling of simplifications,
then authorized the final polish/verification stage. Work resumed from the saved
Stage E implementation after an interruption.

Added View options with navigation help, Balanced/Low power rendering and an
explicit Reduced motion choice that always respects OS preferences. Pixel
budgets bound large/high-density viewport work. Drawing-buffer size updates
are atomic and skipped when unchanged, deferred when hidden and reapplied after
graphics restoration. Inspector breadcrumbs stay reachable while scrolling.
Visibility toggles have stable accessible names/larger targets; short selection
status replaces whole-article announcements. Projected labels return keyboard
focus to the canvas; options Close/Escape returns it to the summary.

Build and all 10 regression suites pass. Stage E adds 72 quality/viewport/DPR
cases and 600 mixed lifecycle/interaction actions. Existing package, internal,
Units 2–7 and workspace checks pass. The shipped bundle exactly matches an
in-memory rebuild; 168 page IDs, 34 ID references and 17 local runtime assets
pass static checks. Unit 1 CSS parses without warnings. The bundle is 637,812
bytes. No additional runtime dependency or model asset was introduced.

CPU-only benchmark script and raw results cover construction/disposal, label
math and assembly/bounds. The host reports i5-1135G7; these are Node timings,
not browser frame rate, GPU time, browser RAM or battery measurements. See
VERIFICATION.md for exact results, methods and remaining manual checks.

No Unit 2–7 source/data/test or shared workspace file was edited. The temporary
pre-Stage-E snapshot was unavailable after resumption, so the planned final
byte-for-byte baseline comparison could not be completed. Current release
hashes are saved with the verification evidence for future comparisons.

Stage E implementation/automated verification is complete. Final browser,
keyboard/screen-reader, responsive layout and laptop performance review remains
pending: no connected local app session is exposed, and the prior local-file
browser restriction remains. Stop for the user's final review.
