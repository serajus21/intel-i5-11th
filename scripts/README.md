The browser uses the committed `public/cpu-explorer.js` bundle. Opening the app
does not require Node, npm, a server, or a network connection.

After editing the Unit 1 source, run `npm ci` once, then `npm run build`.
`npm test` runs all seven units and the workspace regression checks. Three.js
and esbuild are pinned development dependencies; no package manager is run by
the app. Keep `public/THREE-LICENSE.txt` with the bundle when distributing it.

`node scripts/benchmark-unit1.mjs` prints a CPU-only JSON benchmark report.
An optional output path saves it, for example `/tmp/unit1-benchmark.json`.
It measures actual geometry construction/disposal, label math and assembly
updates in Node, with warmup and recorded sample counts. It does not measure
browser/GPU rendering, startup, RAM or power. The recorded Stage E evidence
is in `docs/evidence/stage-e-benchmark.json`; see `docs/VERIFICATION.md`.
