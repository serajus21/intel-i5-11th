# Agreed roadmap

## Learning goal
Explain what changes, why it changes, and how each change connects to C.
Target processor: Intel Core i5-1135G7. Support 360-degree navigation and
progressive detail while keeping computation and rendering bounded.

## Units and acceptance gates
1. **Rotatable overview**: minimal processor scene, selection, reset, zoom,
   and component descriptions. Check rotation, zoom, reset, selection, resizing,
   readable labels, and idle rendering on the user's laptop. No arithmetic yet.
2. **Addition state model**: operands, result, deterministic forward/backward
   stepping and reset. Check all 65,536 input pairs for an eight-bit unsigned adder,
   distinguishing the low eight result bits from carry-out; reject invalid inputs.
3. **Bit-level animation**: visualize sum and carry from the tested state model.
   Check 1+2, 3+1, 255+1, and 255+255; pause and backward steps remain consistent.
4. **Gate/transistor explanation**: drill into one illustrative circuit.
   Verify gate truth tables and idealized switch behavior. Label abstraction;
   do not claim analog electrical accuracy or Intel's actual circuit layout.
5. **Intel instruction lesson**: a small documented instruction subset with
   architectural registers and relevant flags. Define the subset before coding;
   compare results with Intel references and independently computed cases.
6. **C-to-execution lesson**: curated source and instruction examples; distinguish
   preprocessing, compilation, assembly, linking, loading, and runtime. Label
   compiler settings and explain constant folding. No arbitrary C execution yet.
7. **Extensions**: agree on one component or lesson at a time, each with its own
   scope and validation. This is not blanket approval for every CPU feature.

## Interaction goals
Orbit/zoom, component selection, breadcrumbs between conceptual levels,
play/pause, forward/backward step, reset, speed control, decimal/binary/hex,
and a before/after state inspector. Introduce controls only with their unit.
Provide a flat schematic when it explains wiring better than a 3D view.

## Scope boundaries
No whole-chip transistor simulation, proprietary layout claims, real-time
hardware tracing, arbitrary code compiler, or exact cycle timing in the initial
scope. The eight-bit circuit is a teaching model, not the processor's word size.
RAM is external to the CPU; architectural registers are distinct from physical
implementation storage. Animation time is teaching time.

## Review cycle
Agree scope -> implement that unit -> verify -> report -> user review -> next
unit authorization. Do not automatically advance after passing checks.


## Approved presentation rule
All current and future units use the one-screen tabbed workspace. Keep primary
controls visible, preserve state between tabs, and pause hidden animations.
Permit contained pane scrolling for long explanations or small viewports;
never require document scrolling to reach another unit. Units 1–7 are implemented
and accepted by the user.


Unit 5 selected subset: MOV AL, imm8; MOV BL, imm8; ADD AL, BL;
MOV CL, AL, with CF/OF/SF/ZF/AF/PF. No arbitrary assembly execution.


Selected Unit 7 scope: four-byte little-endian memory with word/byte writes,
address inspection, unsigned reconstruction and one-level undo/reset. Further
extensions are not included in this authorization.

## Unit 1 visual upgrade — five approved stages

The user approved the proposal, accepted Stages A–D, and requested **Stage E**.
The Stage E implementation and automated checks are complete; final browser
and laptop performance review remains pending. Keep the existing theme,
one-screen workspace and Units 2–7 unchanged.

1. **A — 3D foundation:** WebGL/Three.js renderer, camera/navigation, lighting,
   representative processor package, responsive/offline integration. Accepted:
   user confirmed navigation, visual direction and laptop responsiveness.
2. **B — Package assembly:** richer package detail and assembled/exploded control.
   Accepted: user confirmed model clarity and separation behavior.
3. **C — Component inspection:** focus, isolation, visibility and labels.
   Accepted: comfortable close inspection and reliable navigation.
4. **D — Architecture:** educational processor/core internal views. Accepted:
   educational clarity and accurate labeling of simplifications. Package →
   processor die → selected core, with explanations and preserved return views.
5. **E — Polish and validation:** implemented rendering limits, view options,
   motion preference, focus/inspector refinements and complete regression review.
   CPU-only measurements are recorded; browser/GPU, accessibility and laptop
   performance checks remain pending final user review.

See `UNIT1-UPGRADE.md` for scope/accuracy and `VERIFICATION.md` for results and
remaining review steps. No additional unit or feature scope is authorized.
