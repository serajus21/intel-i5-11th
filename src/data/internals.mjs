// Functional teaching views, not a physical Intel floorplan. Capacities refer
// to this i5 SKU / the captured lscpu report; locations and patterns are ours.
const coreParts = Array.from({ length: 4 }, (_, index) => ({
  id: 'core' + index, label: 'Core ' + index, color: '#66c7b1', opens: 'core' + index,
  category: 'PROCESSOR / WILLOW COVE CORE', title: 'Core ' + index + ' · one physical core',
  description: 'A core fetches and executes machine instructions. Two hardware threads share its execution resources. Open this core to explore the functional blocks involved.',
  facts: [['Hardware threads', '2 per core'], ['L1 instructions / data', '32 / 48 KiB'], ['Private L2', '1.25 MiB']],
  connection: 'A single C thread runs on one logical processor at a time. Four physical cores do not automatically divide a + b into four pieces. Core numbers here identify teaching views, not live OS CPU assignments.',
}));

export const DIE_PARTS = Object.freeze([
  { id: 'die-overview', label: 'Whole die', color: '#83d6c6', opens: 'core0',
    category: 'INSIDE THE DIE / FUNCTIONAL ARCHITECTURE', title: 'Four cores. A shared system.',
    description: 'Explore the processor die’s main regions. Select a core and open it to look inside. These raised regions organize functions for learning; their sizes and positions do not reproduce the silicon floorplan.',
    facts: [['CPU cores', '4 Willow Cove cores'], ['Hardware threads', '8 total'], ['Shared last-level cache', '8 MiB']],
    connection: 'Compiled C code runs on CPU cores. Caches, interconnect and memory-control logic support instruction and data access. This view does not execute code or read live activity.',
  },
  ...coreParts,
  { id: 'l3', label: 'L3 cache', color: '#719fd7', category: 'MEMORY / SHARED LAST-LEVEL CACHE', title: 'A shared cache, outside each core.',
    description: 'The i5-1135G7 has 8 MiB of shared last-level cache. This one region groups that capacity for clarity; its drawn banks are not a measured slice layout.',
    facts: [['Capacity', '8 MiB total'], ['Level', 'L3 / LLC'], ['Sharing', 'Cores and processor graphics']],
    connection: 'A load may be satisfied by a nearby cache. Missing L1 does not mean going straight to RAM: other cache levels can provide data. Actual placement and timing are not simulated.',
  },
  { id: 'graphics', label: 'Graphics', color: '#b195d4', category: 'COMPUTE / INTEGRATED GRAPHICS', title: 'A different kind of execution.',
    description: 'Integrated Xe-LP graphics handles graphics and suitable parallel workloads. The specification lists 80 execution units for this SKU; the drawn pattern is decorative, not an EU map.',
    facts: [['Architecture', 'Xe-LP'], ['Specified execution units', '80'], ['Location', 'Inside processor die']],
    connection: 'Ordinary compiled C arithmetic uses CPU instructions. GPU work needs a suitable graphics or compute programming path; opening this region does not move your C program onto the GPU.',
  },
  { id: 'memory-control', label: 'Memory control', color: '#d6b16e', category: 'CONNECTION / EXTERNAL MEMORY', title: 'The route toward system RAM.',
    description: 'Memory-control logic coordinates access to external DRAM. The memory devices themselves are outside this processor die and are not drawn as an internal cache.',
    facts: [['Supported memory', 'DDR4 / LPDDR4x'], ['Memory channels', 'Up to 2'], ['DRAM location', 'External to the processor']],
    connection: 'A pointer is a software-visible address, not a wire or a DRAM channel number. Address translation and the memory hierarchy sit between that address and the physical memory devices.',
  },
  { id: 'fabric', label: 'Interconnect', color: '#83bfc5', category: 'COMMUNICATION / ON-DIE FABRIC', title: 'Communication between regions.',
    description: 'On-die interconnect links cores, cache and other processor regions. The highlighted relationship lines describe communication; they are not physical routes, cycle timing or moving electrical signals.',
    facts: [['Role', 'Communication'], ['Drawing', 'Simplified relationships'], ['Other SoC functions', 'Omitted from this overview']],
    connection: 'Work involving shared data can require communication beyond one core. C source does not directly name these interconnect paths.',
  },
]);

export function coreGuide(index) {
  if (!Number.isInteger(index) || index < 0 || index > 3) throw new RangeError('Choose core 0–3.');
  return [
    { id: 'core-overview', label: 'Whole core', color: '#66c7b1',
      category: 'INSIDE CORE ' + index + ' / FUNCTIONAL VIEW', title: 'Core ' + index + ' · from instructions to results',
      description: 'Inspect a Willow Cove core through grouped functions. Instructions are broken into internal work, scheduled, executed and retired. Several operations can overlap; this arrangement is not a four-step pipeline or a timing simulation.',
      facts: [['Hardware threads', '2 sharing this core'], ['Architecture', 'Willow Cove'], ['Geometry / bank patterns', 'Illustrative']],
      connection: 'A C statement can produce zero, one or several machine instructions. Units 2–4 explain selected arithmetic and logic; this view locates related roles within a core without claiming those teaching circuits are Intel’s implementation.',
    },
    { id: 'front-end', label: 'Front end', color: '#80b8df', category: 'INSTRUCTIONS / FETCH & DECODE', title: 'Supply work to the core.',
      description: 'The front end fetches instruction bytes, predicts control flow and supplies micro-operations. Decoding and a micro-op cache are grouped here. The private L1 instruction cache is included in this region.',
      facts: [['L1 instruction cache', '32 KiB'], ['Includes', 'Fetch, prediction, decode'], ['Internal work', 'Micro-operations (µops)']],
      connection: 'An if statement or loop affects which machine instructions execute. Prediction lets a core work ahead; a wrong prediction requires recovery. This display does not predict branches.',
    },
    { id: 'schedule', label: 'Rename / schedule', color: '#6dc8b5', category: 'CONTROL / DEPENDENCIES', title: 'Find work that is ready.',
      description: 'Renaming separates register names from temporary storage. Scheduling chooses ready operations when their inputs and execution resources are available. Independent operations can execute out of program order.',
      facts: [['Inputs', 'Decoded internal work'], ['Checks', 'Dependencies and readiness'], ['Grouping', 'Several control structures']],
      connection: 'If b depends on a, the core must respect that dependency. Independent arithmetic can overlap without changing the program’s required results.',
    },
    { id: 'registers', label: 'Register storage', color: '#a7c99b', category: 'STATE / PHYSICAL STORAGE', title: 'Values close to execution.',
      description: 'Physical register storage holds operands and results used by internal operations. The drawn banks are a conceptual grouping; their number and size do not specify Intel’s register files.',
      facts: [['Architectural names', 'For example RAX / AL'], ['Physical storage', 'Managed through renaming'], ['Exact layout / capacity', 'Not modeled']],
      connection: 'AL in Unit 5 is an architectural name. It is not the label of one fixed cell in this drawing, and one C variable does not necessarily occupy one dedicated register.',
    },
    { id: 'integer', label: 'Integer ALUs', color: '#d9b572', category: 'EXECUTION / INTEGER OPERATIONS', title: 'Arithmetic, logic and shifts.',
      description: 'Integer execution resources perform operations such as addition, Boolean logic and shifts. This region groups several resources; its decorative lanes do not claim an execution-port count or adder topology.',
      facts: [['Examples', 'ADD, AND, shifts'], ['Inputs / outputs', 'Operand values / results'], ['Circuit detail', 'Not exposed in this view']],
      connection: 'The eight-bit adder in Units 2–3 illustrates sum and carry. A real integer execution unit is more complex; this view does not assume it uses that ripple-carry circuit.',
    },
    { id: 'vector', label: 'Vector / FP', color: '#b69bd6', category: 'EXECUTION / VECTOR & FLOATING POINT', title: 'Other kinds of arithmetic.',
      description: 'Vector and floating-point resources support arithmetic on floating-point values and packed data. This region summarizes their role without modeling individual execution ports or timing.',
      facts: [['Work', 'Floating point and SIMD'], ['SIMD idea', 'Packed data operations'], ['Drawing', 'Grouped resources']],
      connection: 'A double addition differs from integer addition. A compiler may also vectorize suitable array loops, depending on the source, options and target.',
    },
    { id: 'load-store', label: 'Load / store', color: '#d39b80', category: 'MEMORY / ADDRESSES & TRANSFERS', title: 'Bring data in. Send data out.',
      description: 'Address-generation and load/store resources connect execution to the data-memory hierarchy. Buffers and translation machinery are grouped here rather than modeled individually.',
      facts: [['Load', 'Read a memory operand'], ['Store', 'Write a memory value'], ['Address handling', 'Generation and translation']],
      connection: 'Reading array[i] or writing through a pointer can produce memory operations. A register-only ADD need not perform a load or store itself.',
    },
    { id: 'l1-data', label: 'L1 data cache', color: '#6ca7d1', category: 'MEMORY / PRIVATE L1 DATA', title: 'Nearby copies of data.',
      description: 'This core’s 48 KiB L1 data cache serves data accesses. It is separate from the instruction cache represented in the front end. The little banks show storage conceptually, not individual bytes.',
      facts: [['Capacity', '48 KiB per core'], ['Contains', 'Cached data'], ['Scope', 'Private to this physical core']],
      connection: 'Repeated accesses to nearby array elements can benefit from locality. The drawing is not a guarantee that a particular C variable is currently in L1.',
    },
    { id: 'l2', label: 'L2 cache', color: '#6689c2', category: 'MEMORY / PRIVATE L2', title: 'Another level within the core’s hierarchy.',
      description: 'The private 1.25 MiB L2 can hold both instructions and data. It supports the first-level caches and connects toward the shared cache and the rest of the memory system.',
      facts: [['Capacity', '1.25 MiB per core'], ['Contents', 'Instructions and data'], ['Beyond this view', 'Shared L3, then memory system']],
      connection: 'A cache miss is relative to a level. Missing L1 does not by itself tell you the eventual latency or mean that DRAM must be accessed.',
    },
    { id: 'retire', label: 'Retirement', color: '#c3b88d', category: 'CONTROL / ARCHITECTURAL COMMIT', title: 'Preserve the program’s order.',
      description: 'Completed instructions retire in program order even when internal execution overlaps or occurs out of order. Reorder tracking supports precise architectural state and recovery.',
      facts: [['Execution', 'Can occur out of order'], ['Retirement', 'In program order'], ['Not shown', 'Timing and speculative state']],
      connection: 'The programmer sees defined instruction behavior, not the temporary order of every internal action. Retirement is not a claim that a stored value instantly becomes visible everywhere.',
    },
  ];
}

export function internalView(key) {
  if (key === 'die') return { key, kind: 'die', overview: 'die-overview', parts: DIE_PARTS, title: 'PROCESSOR DIE / FUNCTIONAL VIEW', guide: 'DIE REGIONS', parent: 'package' };
  if (/^core[0-3]$/.test(key)) {
    const index = Number(key.slice(-1));
    return { key, kind: 'core', index, overview: 'core-overview', parts: coreGuide(index), title: 'CORE ' + index + ' / WILLOW COVE', guide: 'CORE FUNCTIONS', parent: 'die' };
  }
  throw new RangeError('Unknown internal view.');
}
