# Unit 1 — Stage E verification

Stage D was accepted by Serajus: educational clarity and accurate labeling of
simplifications. Stage E implementation and automated verification are complete;
the final browser/laptop review is still pending. Units 2–7 remain outside the
change scope.

## What changed

- **View options** puts rendering, camera motion and navigation help beside
  the model. Its native disclosure supports keyboard use; Close and Escape
  return focus to the summary. The panel scrolls within the available scene
  height, and the orientation badge is omitted in narrower windows.
- **Balanced / Low power** bounds drawing-buffer resolution without changing
  model detail, camera position or DOM text. Low power is useful on larger or
  high-density displays; both modes can look identical in small, 1× views.
- **Reduced motion** makes focus immediate and removes orbit inertia. Follow
  system is the default; the app never overrides an OS request to reduce motion.
- Inspector breadcrumbs stay at the top while its explanation scrolls.
  Visibility buttons have larger targets and stable accessible names. Selection
  announces a short status instead of the whole inspector. Clicking a projected
  label transfers keyboard focus to the stable scene element.
- Buffer dimensions are applied atomically, only when dimensions or effective
  resolution change. Hidden views defer this work; context restoration reapplies
  it. Drawing still stops after movement settles.

Settings last for the current page session and survive unit/level switches.
Reloading restores Balanced, Follow system and visible labels. No network
services, new runtime dependencies or model assets were introduced.

## Automated results

| Check | Result and evidence |
| --- | --- |
| Production build | Pass; local classic bundle is 637,812 bytes (622.9 KiB) |
| Bundle/source agreement | Pass; an in-memory rebuild exactly matched the shipped file |
| Complete regression suite | All 10 suites pass; [captured output](evidence/stage-e-tests.txt) |
| Rendering limits | 72 viewport/DPR/quality combinations; bounded pixels and valid dimensions |
| Lifecycle/quality | No-op refresh does not resize; hidden resize defers; recovery reapplies once; camera preserved |
| Motion and focus | System/app preference combinations, interrupted focus, stable toggle names, options Close/Escape and label focus |
| Mixed interaction stress | 600 deterministic actions; valid cameras, at least one component visible, bounded cached resources and settled frame scheduling |
| Existing package/internal checks | Fitted bounds, full-orbit picking, separation, visibility, labels, four core contexts, context recovery and resource disposal pass |
| Units 2–7 and workspace | All existing logic/UI suites pass, including exhaustive 8-bit addition and flag checks |
| Static integration | 168 unique page IDs, 34 valid ID references, 17 existing local runtime assets; Unit 1 CSS parses without warnings |
| Offline fallback | Shipped bundle boots with no WebGL or network; component guides remain navigable |

Unit 1 tests use real Three.js geometry, raycasting and OrbitControls with a mock
DOM and renderer. They check state and geometry, not browser pixels, native
focus announcements, accessibility-tree output or GPU behavior. Existing
Units 2–7 tests also use deterministic models/mock DOMs.

Edits are limited to Unit 1's controller, rendering utility, scoped stylesheet,
markup, bundle, test support and project documentation/verification scripts.
No Unit 2–7 controller, simulation, data, test or shared workspace file was
edited. The temporary pre-Stage-E snapshot did not survive the interrupted
session, so a final byte-for-byte comparison against it could not be completed.
The release manifest records current hashes for future comparisons.

## Resource limits and CPU measurements

| Mode | Maximum device-pixel ratio | Maximum drawing-buffer pixels |
| --- | --- | --- |
| Balanced | 1.5 | 2,500,000 |
| Low power | 1.0 | 1,250,000 |

The effective ratio is further limited by the actual display ratio and pixel
budget. At a 3840 × 2160 CSS viewport and device ratio 2, the buffers are
2108 × 1185 and 1490 × 838 respectively. These are resolution limits, not
measured GPU time, memory or battery savings.

Geometry remains unchanged: package 156,831 submitted triangles / 22 meshes,
die 4,272 / 25, core 4,704 / 28. The optional package silkscreen adds two
triangles / one mesh. Lines are separate. At most three model roots are cached;
only one is visible, and all four core contexts reuse one core model.

[Raw CPU benchmark](evidence/stage-e-benchmark.json) records the environment,
sample counts, warmup, medians, percentiles and bundle hash. The execution host
reports an i5-1135G7 with Node 24.18.0 / Three.js 0.187.0. Selected results:

| CPU-only operation | Median (ms) | p95 (ms) |
| --- | --- | --- |
| Package construction and disposal | 5.2654 | 10.9494 |
| Die construction and disposal | 0.9927 | 1.4348 |
| Core construction and disposal | 1.1128 | 1.7998 |
| Core label math, 900 × 550 | 0.0132 | 0.0422 |
| Assembly update and cached bounds | 0.0133 | 0.0408 |

These are single-process Node wall-clock microbenchmarks. Label measurements
include camera fit, projection, occlusion and placement, but exclude DOM updates.
Construction excludes the canvas silkscreen texture. Scheduling, warmup and
garbage collection affect results. They do not establish browser frame rate,
startup time, WebGL rendering time, browser RAM use or power consumption.

Reproduce from the project directory:

```sh
npm run build
npm test
node scripts/benchmark-unit1.mjs
```

An optional output path saves a new JSON report. Keep the existing evidence
when comparing runs; do not infer browser FPS from these CPU-only timings.

## Final browser review

The connected tools expose no local app/browser session, and the recorded
local-file URL restriction remains. No browser pixels, accessibility tree or
graphics performance were inspected here. Stages A–D have the user's previous
browser acceptance; the following checks apply to this final polish:

1. Open `index.html`, hard-refresh with **Ctrl+Shift+R**, choose **01 / Processor**.
   Test at your laptop's normal zoom and on your external monitor, if used.
2. Open **View options**. Change rendering modes, select **Reduced** motion,
   focus a component and orbit it. The camera should stay put when changing
   rendering mode; reduced-motion focus should be immediate. Text should stay
   sharp. Close the panel with its button and with Escape.
3. Use Tab/Shift+Tab through controls. Verify visible focus, native select/range
   keyboard operation and a logical path through the guide. If using a screen
   reader, confirm one short selection announcement and clear visibility state.
4. Visit package → die → a core. Read a long explanation; breadcrumbs should
   remain reachable. Return, isolate components, change separation and switch
   units. Each view's inspection state should return as before.
5. Resize to a narrow and a shorter window; also try 200% browser zoom. Ensure
   the options panel, inspector and bottom controls remain reachable through
   their contained scrolling. The page should not grow into a stack of units.
6. Leave the view untouched after movement settles, then open another unit.
   `cpuExplorer.snapshot().frames` should stop increasing in both cases.
   Its `drawingBuffer`, `quality`, `resources` and `modelCount` fields can help
   compare rendering modes and repeated visits. Renderer resource counts are
   counts, not byte measurements.

For quantitative laptop verification, record browser/version, window size,
device ratio, rendering mode, power source and whether DevTools is open. Capture
the same orbit/separation/level-navigation sequence in the browser Performance
panel for each mode, then compare an equal idle interval. Browser task-manager
memory can be sampled before and after repeated visits; raw renderer counts
are not total process memory. Record observations without treating this Node
benchmark as a substitute. Stage E's browser/performance gate remains open
until those results are available.
