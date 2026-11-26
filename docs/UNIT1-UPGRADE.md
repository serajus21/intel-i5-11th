# Unit 1 visual upgrade — Stage E

Stage A accepted: Serajus confirmed navigation, visual direction, and laptop
responsiveness. Stage B accepted: model clarity and separation behavior.
Stage C accepted: comfortable close inspection and reliable navigation.
Stage D accepted: educational clarity and accurate labeling of simplifications.
Stage E implemented and automatically checked; final browser/laptop review
pending. See [verification results and checklist](VERIFICATION.md).

## Included

- Three.js WebGL 2 renderer with depth testing, perspective, beveled surfaces,
  soft environment reflections and three-direction lighting.
- Original, procedural mobile package model: processor die, on-package PCH die,
  flip-chip bump arrays, cutaway underfill, layered substrate, copper routing
  and via samples, surface passives and solder contacts.
- Assembled-to-exploded range control (0–100%), endpoint buttons, deterministic
  reversible separation, fitted framing and dashed alignment guides. Landing
  pads and surface components stay with their substrate surfaces.
- Full horizontal orbit, top-to-underside navigation, bounded pan/zoom, keyboard
  and touch navigation, and fitted Top / Underside / Reset views.
- Eight-item package guide, visible-part selection and double-click focusing.
- Focus, temporary isolation, per-component visibility, Show all, and clickable
  surface labels with overlap/occlusion handling and a Labels toggle.
- Short eased camera transitions that follow an orbit arc, yield to user input,
  pause while hidden and become immediate with reduced motion.
- Processor-die and selected-core internal views, functional-region selection,
  explanations tied to C, and highlighted relationship lines.
- Breadcrumbs and Back navigation that retain each level's camera, selection,
  focus and visibility/isolation preferences. Package separation is preserved.
- Single-screen integration, camera/selection retention, lazy WebGL creation,
  render-on-demand behavior, reduced-motion support and context-loss handling.
- View options with rendering quality, reduced-motion preference and navigation
  help; persistent inspector breadcrumbs and clearer keyboard focus/announcements.
- Atomic, cached drawing-buffer sizing, bounded resolution and CPU-only benchmark
  evidence; complete regression and mixed-action lifecycle checks.
- Local classic-script bundle and license; direct opening of index.html remains
  supported without network access. No assets were copied from Branch Education.

Internal views group functions for learning. They do not reproduce an Intel
physical floorplan or implement a transistor/pipeline simulation.

## Exploration controls

| Control | Behavior |
| --- | --- |
| Select part / label / guide entry | Updates the inspector and outline; follows the new part if already focused or isolated |
| Focus / double-click / F in scene | Fits the selected visible part; solder contacts choose an underside angle |
| Isolate / I in scene | Temporarily shows only the selected part; selecting another part switches isolation |
| Exit isolation / Escape in scene | Restores previous hidden-part choices and frames the visible scope |
| Eye button | Hides/shows a physical part; disabled during isolation and for the last visible part |
| Show all | Shows all components in the current level and fits them; retains package separation |
| Labels | Toggles surface labels; the full guide always remains available |
| Top / Underside | Fits the focused part, or all visible parts when unfocused |
| Reset view / R / 0 | Clears camera focus and fits visible components; retains isolation, masks and separation |
| Open processor die | Opens the die's functional view from the package overview or Processor die selection |
| Open Core | Opens the selected core; Whole die offers Core 0 as the starting point |
| Breadcrumbs / Back | Returns to the remembered parent view; each core has independent viewing choices |
| View options | Rendering/motion preferences and keyboard/mouse/touch help; Close or Escape returns focus to the summary |
| Balanced / Low power | Caps 3D resolution; preserves geometry, camera and sharp DOM text |
| Follow system / Reduced | Follows OS motion preference, or explicitly removes focus animation and inertia |

Focus preserves the surrounding model. Use isolation, hiding or separation to
reveal enclosed structures. Labels disappear when covered or too crowded; this
keeps the scene readable and is independent of component visibility. Clicking
Whole package exits focus/isolation but retains manual visibility choices.
Camera gestures cancel an in-progress focus transition. A resize finishes the
transition and refits it to the new viewport. State persists between unit tabs.
Internal views hide the assembly slider because their blocks are functional
groupings, not package layers. The Labels setting is shared across all levels.

## Accuracy

| Feature | Basis |
| --- | --- |
| i5-1135G7, four cores/eight threads, FCBGA1449, 45.5 × 25 mm footprint | Intel product specification |
| Processor and Intel 500 Series PCH dies in the same mobile package | Intel Tiger Lake platform datasheet |
| Die sizes and locations, thickness, surface finish and markings | Illustrative geometry |
| Passives and contact arrangement | Illustrative sample; not a pin map |
| Substrate sections, two routing layers, vias and paths | Generic teaching geometry; actual i5 stack/routing is not reproduced |
| Underfill | Cut away to a perimeter to make bump connections visible |
| Exploded gaps and alignment guides | Exaggerated separation for explanation; no physical disassembly implied |
| Four Willow Cove cores, shared LLC, integrated graphics and memory control | Selected documented functions shown in an illustrative die arrangement |
| Core functional blocks | Grouped from public architecture descriptions; not exact dimensions or port topology |
| L1 instruction 32 KiB, L1 data 48 KiB, L2 1.25 MiB per core | Intel datasheet and captured lscpu totals/counts |
| Internal bank/lane patterns and relationship lines | Decorative storage/logic motifs and selected relationships; no physical counts or timing |

The larger die represents the processor; the smaller die represents the PCH,
not the integrated GPU. The drawn 832-contact pattern and 528 die bumps are reduced illustrative
samples, not actual pin or bump maps. The central underside clearance is
illustrative too. The real package structures are bonded; displayed gaps show
how parts fit together. The three insulating sections and two routing layers
do not specify the real i5 layer stack. There is no working electrical netlist
or live processor activity.

The internal overview omits many SoC functions. The shared 8 MiB LLC belongs to
this i5 SKU; larger capacities in family-level presentations do not apply here.
The front-end region includes the L1 instruction cache. Physical register
storage is distinguished from architectural names such as AL. Core identifiers
are teaching labels, not a live OS logical-CPU mapping. System RAM is external.
The four core views illustrate the same functional organization.

Sources:

- [Intel Core i5-1135G7 specifications](https://www.intel.com/content/www/us/en/products/sku/208658/intel-core-i51135g7-processor-8m-cache-up-to-4-20-ghz/specifications.html)
- [Intel Tiger Lake datasheet, volume 1, revision 012](https://cdrdv2-public.intel.com/631121/631121_TGL%20Datasheet%20Volume1of2%20rev012_PUBLIC.pdf)
- [TI: generic flip-chip BGA construction, section 2](https://www.ti.com/lit/ug/spru811a/spru811a.pdf)
- [NXP: generic FC-PBGA package cross-sections, slides 4–5](https://www.nxp.com/docs/en/package-information/FC-PBGAPRES.pdf)
- [Intel: FCBGA packaging terminology, section 2](https://www.intel.com/content/dam/doc/application-note/82571eb-82572ei-thermal-appl-note.pdf)
- [Three.js WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer.html)
- [Three.js OrbitControls](https://threejs.org/docs/pages/OrbitControls.html)
- [Three.js rendering on demand](https://threejs.org/manual/en/rendering-on-demand.html)
- [Three.js Raycaster](https://threejs.org/docs/pages/Raycaster.html)
- [Intel Architecture Day 2020: Willow Cove and Tiger Lake](https://download.intel.com/newsroom/2020/client-computing/intel-2020-architecture-day-fact-sheet.pdf)
- [Intel Blueprint Series: Willow Cove core diagram](https://d1io3yog0oux5.cloudfront.net/_cb7ffeb97c69d918e4743d5940046e07/intel/db/861/8457/pdf/Intel-Blueprint-Series_11th-Gen-Intel-Core-Processors.pdf)
- [Intel optimization manual, volume 2: general execution concepts](https://cdrdv2-public.intel.com/821614/356477-Software-Optimization-Manual_V2.pdf)

The optimization manual's older-core discussions support general renaming,
scheduling and retirement concepts only; their numeric capacities, rates and
port mappings are not applied to Willow Cove. The Blueprint diagram supplies
the Willow Cove functional vocabulary. Geometry remains an original grouping.

## Local build

Three.js 0.187.0 and esbuild 0.28.2 are pinned in package.json/package-lock.json.
`npm ci` installs development tools; `npm run build` regenerates the shipped
bundle. Browser use needs neither command. Keep `src` and `public` beside
index.html. The Three.js MIT license is included in public/THREE-LICENSE.txt.

The model without its optional silkscreen contains 156,831 submitted triangles
across 22 meshes (including instances); the silkscreen adds one two-triangle
mesh. Alignment guides and an optional selection outline each add a line draw.
Contacts, bumps, passives, traces and vias use instancing. Device pixel ratio
is capped at 1.5 with a 2.5-million-pixel budget in Balanced mode, or 1.0 and
1.25 million pixels in Low power. The minified bundle is about 623 KiB.
Scrubbing reuses the same geometry and material resources. These are structural
budgets, not measured frame-rate, power, or memory claims.
Stage C adds DOM labels and controls, with no new physical meshes or assets.
Stage D's die view contains 4,272 submitted triangles / 25 meshes; its core view
contains 4,704 / 28. Both also draw a perimeter and relationship lines. A single
renderer shows one root at a time. The package, die and core models are created
on first use and reused; all four core views share one core geometry instance.
No model downloads, images or new dependencies are required.

## Verification performed

`npm test` covers all seven units and the workspace. The new Unit 1 checks use
actual Three.js geometry, raycasting and OrbitControls with a mock DOM/GPU:

- 432 combinations of view angle/aspect keep all eight fitted bounds corners
  inside the viewport with padding; camera safety works with a panned target.
- 96 die-top raycasts through a full orbit plus an underside-contact check.
- 202 forward/back assembly states preserve layer order and return exactly to
  assembled transforms. Cached bounds agree with an independent mesh walk.
- 54 additional preset/aspect combinations fit partially/fully exploded bounds.
- Geometry, material and instance/guide-buffer identities remain stable during
  scrubbing; invalid separation values preserve the last valid state.
- Range input/endpoints, automatic framing, moving selection outlines, picking
  separated parts, camera-only reset and separation retention across tabs and
  context loss/restoration.
- Pointer orbit/pan, touch pinch, keyboard controls, selection, view presets,
  zoom bounds, resizing, and camera retention across panel switching.
- Idle settling, hidden-panel/page suspension, lazy initialization, reduced
  motion, context-loss recovery and resource disposal.
- No-WebGL guide fallback and actual bundled-script bootstrap without network.
- 189 component/aspect/preset fits at three separation settings, with per-part
  cached bounds checked against actual geometry. Isolation leaves geometry intact.
- 216 label-layout configurations at varied orbits, separation and viewport
  sizes; overlap/edge/HUD avoidance, selected-label priority and surface occlusion.
- Focus/following, hidden-mesh hit filtering, last-visible protection, isolation
  restoration (including a previously hidden part), Show all, label selection
  and toggling, double-click focus, resize and disabled fallback controls.
- Paused/interrupted focus transitions, reduced-motion behavior, an orbit arc
  from top to underside, and retention of exploration state after context loss.
- 204 internal block/preset/aspect fits, 408 top-surface orbit picks and 144
  internal label layouts; opaque backdrop occlusion for both picking and labels.
- Documented cache values cross-checked against the saved local lscpu report.
- Package/die/all-four-core navigation; exact camera/inspection restoration;
  independent core choices; isolation, visibility and relationship-line hiding.
- Lazy creation of at most three model types, stable geometry/material identity
  across repeated visits, listener cleanup and disposal of all cached resources.
- Internal resize/refitting, hidden-tab preservation, metadata navigation during
  context loss, restoration into the requested level and navigable no-WebGL guides.
- 72 viewport/DPR/quality configurations; drawing-buffer reuse, hidden deferral,
  recovery, motion preferences, stable visibility names and keyboard focus.
- 600 mixed actions covering navigation, visibility, isolation, camera movement,
  resizing, quality/motion, hidden tabs and graphics recovery, with bounded
  resource identities and no idle rendering. See the Stage E verification report.
- Unchanged Units 2–7 logic/UI suites and the seven-panel workspace checks.

Units 2–7 markup, controllers, data, simulation logic, shared workspace JS/CSS,
and existing unit tests were left unchanged. The index.html changes are limited
to Unit 1 and its asset references.

The user approved Stages A–D in the browser. Stage E's automated results and
CPU-only measurements are recorded in [VERIFICATION.md](VERIFICATION.md).
Real browser pixel rendering, accessibility-tree inspection and GPU/laptop
measurements were not completed here. The existing browser restriction remains;
final browser review follows the checklist in that report.
