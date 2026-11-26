// Outer package dimensions and the two-die architecture are documented.
// All internal dimensions/placement in package-model.mjs are illustrative.
export const PACKAGE = Object.freeze({ width: 45.5, depth: 25, thickness: 1 });

export const PARTS = Object.freeze([
  {
    id: 'package', label: 'Whole package', color: '#81dfc8',
    category: 'OVERVIEW / MOBILE PROCESSOR', title: 'Small package. Entire system.',
    description: 'Two silicon dies share this representative mobile package: the processor and a platform controller. Move the assembly slider to separate the dies, their connections, substrate sections, routing layers, and motherboard contacts.',
    facts: [['Processor', 'Intel Core i5-1135G7'], ['Package', 'FCBGA1449'], ['Footprint', '45.5 × 25 mm']],
    connection: 'Your compiled C instructions execute inside the processor die. The package provides the physical connections for power and communication with the rest of the computer.',
  },
  {
    id: 'processor', label: 'Processor die', color: '#82b8cf',
    category: 'SILICON / COMPUTATION', title: 'Where instructions execute.',
    description: 'The larger die represents the processor silicon: CPU cores, caches, integrated graphics, and memory-control logic. Its polished surface is shown here; the internal architecture is not exposed in this package view.',
    facts: [['CPU', '4 cores / 8 threads'], ['Shared L3 cache', '8 MiB'], ['Graphics', 'Intel Iris Xe eligible']],
    connection: 'An expression such as a + b is translated into machine instructions. Its operands may be in registers or memory; the CPU cores and caches work together to execute the program.',
  },
  {
    id: 'controller', label: 'Controller die', color: '#b4a2d5',
    category: 'SILICON / PLATFORM CONNECTIONS', title: 'The platform controller.',
    description: 'The mobile Tiger Lake platform includes a Platform Controller Hub (PCH) die in the same package. It supports platform functions and I/O. It is separate from the CPU cores and from the processor’s memory controller.',
    facts: [['Type', 'Intel 500 Series PCH'], ['Location', 'On the same package'], ['Die placement', 'Illustrative']],
    connection: 'Operations involving files and peripherals can require work beyond the CPU cores. The operating system and device drivers coordinate those transfers with the platform hardware.',
  },
  {
    id: 'connections', label: 'Die connections', color: '#b7ccda',
    category: 'PACKAGE / FLIP-CHIP CONNECTIONS', title: 'From silicon to substrate.',
    description: 'Small conductive bumps connect each face-down die to pads on the substrate. Underfill supports the connections. Here it is cut away to a perimeter to reveal the bumps; in a package it occupies the gap around them. Explode the model to see this sample array.',
    facts: [['Connects', 'Die ↔ substrate'], ['Underfill view', 'Illustrative cutaway'], ['Bump count & spacing', 'Simplified sample']],
    connection: 'These connections carry power and signals between silicon and package routing. They are a physical connection layer beneath the circuitry that executes C instructions.',
  },
  {
    id: 'substrate', label: 'Substrate', color: '#53ad94',
    category: 'PACKAGE / ELECTRICAL ROUTING', title: 'The connection between scales.',
    description: 'Insulating substrate material supports the dies and separates conductive routing. The exploded view divides it into three teaching sections so the copper can be seen. The real layer count, materials, and thicknesses are not specified by this model.',
    facts: [['Role', 'Support & insulation'], ['Shown sections', '3 illustrative sections'], ['Exploded spacing', 'Exaggerated for clarity']],
    connection: 'A C program does not directly address substrate traces. Machine instructions use architectural resources; electrical signals travel through the physical structures underneath.',
  },
  {
    id: 'routing', label: 'Copper routing', color: '#d9a36b',
    category: 'PACKAGE / TRACES & VIAS', title: 'Connections across the package.',
    description: 'Copper traces route signals and power across the substrate; vias join routing at different depths. Two illustrative routing layers and embedded via samples become visible as the package separates. Their patterns explain construction, not a working circuit or Intel’s actual routing.',
    facts: [['Traces', 'Across a layer'], ['Vias', 'Between layers'], ['Shown pattern', 'Illustrative geometry']],
    connection: 'Package routing helps electrical signals reach their destinations. A C pointer describes an address in the program’s address space, not a particular copper trace.',
  },
  {
    id: 'contacts', label: 'Solder contacts', color: '#d4b77a',
    category: 'PACKAGE / MOTHERBOARD CONNECTION', title: 'A grid of solder connections.',
    description: 'BGA means ball grid array. The larger solder balls connect the package to the motherboard. Their landing pads stay on the substrate when this view separates the balls. Choose Underside to see the sampled grid and a central clearance for small components.',
    facts: [['Package style', 'Ball grid array'], ['Connection', 'Soldered to board'], ['Drawn pattern', 'Illustrative sample']],
    connection: 'The contacts carry power and signals. A memory address in C is not a solder-ball number; software addresses and physical electrical connections are different layers of the system.',
  },
  {
    id: 'passives', label: 'Small components', color: '#c8cdd0',
    category: 'PACKAGE / SUPPORT COMPONENTS', title: 'Supporting the silicon.',
    description: 'The small components on the top and underside represent package passives, including capacitors used to help stabilize power. They stay with their substrate surface during separation. Their quantity, placement, and individual functions are illustrative.',
    facts: [['Representation', 'Package passives'], ['Example role', 'Power decoupling'], ['Layout', 'Illustrative']],
    connection: 'Reliable switching needs stable electrical conditions. These components support the hardware that executes your program; they do not store C variables or execute instructions.',
  },
]);
