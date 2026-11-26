'use strict';
(()=>{
 const $=id=>document.getElementById(id),e=globalThis.CBuildEvidence;let step=0;
 const stages=[
 ['Source','C text + directives',e.source,'The programmer writes C. INITIAL_A and INITIAL_B are preprocessor macros, not runtime variables. uint8_t is an eight-bit unsigned type on this target.'],
 ['Preprocess','Actual preprocessed excerpt',e.preprocessed,'The preprocessor expands includes and macros. Notice 255 and 1 replacing the macro names. Header declarations are omitted only from this displayed excerpt. No addition has executed.'],
 ['Compile','Actual generated assembly',e.assembly,'This build uses LEA EAX, [RDI+RSI] inside add8. Here LEA performs address-style arithmetic without reading memory and without updating arithmetic flags. The return byte is AL. The caller zero-extends AL with MOVZX. This differs from Unit 5’s deliberately chosen ADD lesson.'],
 ['Assemble','Actual object disassembly',e.object,'The assembler encodes instructions into an object file. Left-hand offsets belong to this object, not live process addresses. Some references still need relocation when linking. Object size: '+e.objectBytes+' bytes.'],
 ['Link','Actual linked-file metadata',e.linked,'The linker combines the object with startup code and required libraries into an ELF executable. Build succeeded; the executable was not run by this lesson. File size: '+e.executableBytes+' bytes.'],
 ['Load','Conceptual operating-system step','ELF executable\n  → map loadable segments into virtual memory\n  → arrange runtime environment and dynamic linking\n  → enter startup code\n  → call main','This is a conceptual loading view, not a trace of your process. Addresses vary between runs; no real address is claimed here. Loading is separate from the four build stages.'],
 ['Execute','Predicted result for this source','a = 255, b = 1\nC integer promotions: 255 + 1 = 256 (int)\nConversion to uint8_t: 256 modulo 256 = 0\nadd8 returns 0; main returns 0','This outcome is a checked language-level prediction, not captured runtime output. The C addition is performed after integer promotion; narrowing the return value keeps the low eight bits. The generated LEA does not produce the ADD flags demonstrated in Unit 5.']
 ];
 const buttons=stages.map(([name],i)=>{const b=document.createElement('button');b.textContent=name;b.onclick=()=>{step=i;render();};$('journey-stages').append(b);return b;});
 function render(){const [title,kind,code,explanation]=stages[step];$('journey-title').textContent=title;$('journey-kind').textContent=kind;$('journey-code').textContent=code;$('journey-explanation').textContent=explanation;$('journey-progress').textContent=`${step+1} / ${stages.length} stages`;buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===step)));$('journey-back').disabled=step===0;$('journey-next').disabled=step===stages.length-1;$('journey-reset').disabled=step===0;}
 $('journey-back').onclick=()=>{step=Math.max(0,step-1);render();};$('journey-next').onclick=()=>{step=Math.min(stages.length-1,step+1);render();};$('journey-reset').onclick=()=>{step=0;render();};$('journey-compiler').textContent=e.compiler+' · '+e.options;render();
})();
