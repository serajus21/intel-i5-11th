'use strict';
(()=>{
 const $=id=>document.getElementById(id),model=globalThis.InstructionModel;let state=null;
 const names={CF:'Unsigned carry',OF:'Signed overflow',SF:'Result bit 7',ZF:'Zero result',AF:'Carry from bit 3',PF:'Even parity of result byte'};
 const lines=[],registers={},flags={};
 for(let i=0;i<4;i++){const li=document.createElement('li');$('instruction-list').append(li);lines.push(li);}
 for(const name of ['AL','BL','CL']){const card=document.createElement('div');card.className='register-card';const title=document.createElement('h3');title.textContent=name;const value=document.createElement('strong'),binary=document.createElement('code'),signed=document.createElement('p');card.append(title,value,binary,signed);$('instruction-registers').append(card);registers[name]={card,value,binary,signed};}
 for(const name of model.keys){const card=document.createElement('div');card.className='flag-card';const title=document.createElement('span');title.textContent=name;const value=document.createElement('strong'),desc=document.createElement('small');desc.textContent=names[name];card.append(title,value,desc);$('instruction-flags').append(card);flags[name]={card,value};}
 function number(value){return value===null?'Not observed':`${value} / 0x${value.toString(16).toUpperCase().padStart(2,'0')}`;}
 function render(before=null){const s=state?model.snapshot(state):{step:0,registers:{AL:null,BL:null,CL:null},flags:Object.fromEntries(model.keys.map(k=>[k,null])),next:null};
  const code=state?model.program(state):['MOV AL, ?','MOV BL, ?','ADD AL, BL','MOV CL, AL'];
  lines.forEach((li,i)=>{li.textContent=`${i+1}. ${code[i]}${i===s.step&&state?'  ← next':''}`;li.classList.toggle('current',!!state&&i===s.step);li.classList.toggle('executed',!!state&&i<s.step);});
  for(const name of Object.keys(registers)){const value=s.registers[name],el=registers[name];el.value.textContent=number(value);el.binary.textContent=value===null?'········':value.toString(2).padStart(8,'0');el.signed.textContent=value===null?'Initial value not modeled':`Signed interpretation: ${value<128?value:value-256}`;el.card.classList.toggle('changed',!!before&&before.registers[name]!==value);}
  for(const name of model.keys){const value=s.flags[name],el=flags[name];el.value.textContent=value===null?'?':String(value);el.card.classList.toggle('flag-set',value===1);el.card.classList.toggle('changed',!!before&&before.flags[name]!==value);}
  $('instruction-next').disabled=!state||s.step===4;$('instruction-back').disabled=!state||s.step===0;$('instruction-reset').disabled=!state||s.step===0;
  $('instruction-progress').textContent=`${s.step} / 4 instructions executed`;
  const explanations=['Ready. Initial register values and status flags are deliberately not modeled. Execute the first MOV to load AL.',`MOV AL copies the immediate value ${state?.a} into AL. MOV leaves status flags unchanged.`,`MOV BL copies ${state?.b} into BL. AL stays unchanged; flags remain unobserved.`,`ADD AL, BL replaces AL with the low eight result bits and updates CF, OF, SF, ZF, AF and PF. BL stays unchanged.`,`MOV CL, AL copies the result to CL. AL and BL remain intact, and all six flags retain their ADD values.`];
  $('instruction-explanation').textContent=state?explanations[s.step]:'Correct the operands to prepare a fresh instruction lesson.';
  $('instruction-comparison').textContent=state&&s.step>=3?`Unsigned: ${state.a} + ${state.b} = ${state.a+state.b}; CF = ${s.flags.CF}. Signed: ${state.a<128?state.a:state.a-256} + ${state.b<128?state.b:state.b-256}; OF = ${s.flags.OF}. Same bits, different interpretations.`:'ADD sets CF for unsigned overflow and OF for signed overflow. Neither flag is a general error indicator.';
  const body=$('instruction-changes');body.replaceChildren();for(const key of [...Object.keys(registers),...model.keys]){const isReg=key in registers,value=isReg?s.registers[key]:s.flags[key],previous=before?(isReg?before.registers[key]:before.flags[key]):value;const row=document.createElement('tr');for(const text of [key,isReg?number(previous):previous===null?'?':String(previous),isReg?number(value):value===null?'?':String(value)]){const cell=document.createElement('td');cell.textContent=text;row.append(cell);}if(previous!==value)row.className='changed';body.append(row);}
 }
 function prepare(){let valid=true;for(const id of ['instruction-a','instruction-b']){try{model.create($(id).value,0);$(id).setAttribute('aria-invalid','false');}catch{valid=false;$(id).setAttribute('aria-invalid','true');}}state=valid?model.create($('instruction-a').value,$('instruction-b').value):null;$('instruction-error').textContent=valid?'':'Enter whole decimal values from 0 to 255 in both fields.';render();}
 for(const id of ['instruction-a','instruction-b'])$(id).addEventListener('input',prepare);
 for(const [id,delta] of [['instruction-next',1],['instruction-back',-1]])$(id).onclick=()=>{if(!state)return;const before=model.snapshot(state);state=model.move(state,delta);render(before);};
 $('instruction-reset').onclick=()=>{if(!state)return;const before=model.snapshot(state);state=model.create(state.a,state.b);render(before);};
 document.querySelectorAll('[data-instruction-example]').forEach(button=>button.onclick=()=>{const [a,b]=button.dataset.instructionExample.split(',');$('instruction-a').value=a;$('instruction-b').value=b;prepare();});
 prepare();
})();
