'use strict';
(()=>{
 const $=id=>document.getElementById(id),model=globalThis.AdditionModel;
 const inputs=[$('operand-a'),$('operand-b')];let state=null;
 function format(value){return value===null?'—':`${value} / ${value.toString(2).padStart(8,'0')} / 0x${value.toString(16).toUpperCase().padStart(2,'0')}`;}
 function card(id,value){const el=$(id);el.querySelector('.decimal').textContent=value===null?'—':String(value);el.querySelector('.binary').textContent=value===null?'--------':value.toString(2).padStart(8,'0');el.querySelector('.hex').textContent=value===null?'Not loaded':`0x${value.toString(16).toUpperCase().padStart(2,'0')}`;el.classList.toggle('has-value',value!==null);}
 function validate(){let valid=true;inputs.forEach(input=>{try{model.create(input.value,0);input.setAttribute('aria-invalid','false');}catch{valid=false;input.setAttribute('aria-invalid','true');}});$('addition-error').textContent=valid?'':'Both operands must be whole decimal numbers from 0 to 255 (inclusive).';return valid;}
 function render(previous=null){
  const s=state?model.snapshot(state):{step:0,a:null,b:null,sum:null,output:null,carry:null,destination:null};
  card('state-a',s.a);card('state-b',s.b);card('state-output',s.output);card('state-destination',s.destination);
  $('carry-value').textContent=s.carry===null?'—':String(s.carry);
  $('carry-box').classList.toggle('overflow',s.carry===1);
  $('addition-back').disabled=!state||s.step===0;$('addition-next').disabled=!state||s.step===3;$('addition-reset').disabled=!state||s.step===0;
  $('addition-next').textContent=s.step===3?'Complete':s.step===0?'Load operands →':s.step===1?'Perform addition →':'Store result →';
  document.querySelectorAll('#addition-stages li').forEach((el,i)=>{el.classList.toggle('active',i===s.step);el.classList.toggle('complete',i<s.step);if(i===s.step)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current');});
  const explanations=[
   'Choose two unsigned eight-bit operands. The model is ready; its operand slots, adder output, and destination are still empty.',
   `Loaded ${s.a} and ${s.b} into the teaching model’s operand slots. The result has not been computed.`,
   `The adder produced ${s.sum}. Its eight-bit output is ${s.output}, with carry-out ${s.carry}. The destination is still empty.`,
   `Stored ${s.destination} in the eight-bit destination. Carry-out remains ${s.carry}. This teaching sequence is complete.`
  ];
  $('addition-explanation').textContent=state?explanations[s.step]:'Correct the highlighted input to prepare a new addition. Previous execution state has been cleared.';
  $('full-sum').textContent=s.sum===null?'The full sum will appear after Add.':`${state.a} + ${state.b} = ${s.sum} = ${s.carry} × 256 + ${s.output}`;
  $('overflow-explanation').textContent=s.carry===null?'Carry-out holds the extra bit beyond the eight-bit result.':s.carry===1?'The full sum exceeds 255. The low eight bits are stored; the extra bit is retained separately as carry-out.':'The full sum fits in eight bits. No extra carry bit is needed.';
  const body=$('state-changes');body.replaceChildren();
  [['Operand A','a'],['Operand B','b'],['Adder output','output'],['Carry-out','carry'],['Destination','destination']].forEach(([label,key])=>{
   const row=document.createElement('tr');const before=previous?previous[key]:s[key];
   [label,key==='carry'?(before===null?'—':String(before)):format(before),key==='carry'?(s[key]===null?'—':String(s[key])):format(s[key])].forEach(text=>{const cell=document.createElement('td');cell.textContent=text;row.append(cell);});
   if(before!==s[key])row.classList.add('changed');body.append(row);
  });
  $('transition-title').textContent=previous?`${previous.stage} → ${model.stages[s.step]}`:'Current state · no transition yet';
 }
 function prepare(){state=validate()?model.create(inputs[0].value,inputs[1].value):null;globalThis.BitLab?.load(state?state.a:null,state?state.b:null);render();}
 inputs.forEach(input=>input.addEventListener('input',prepare));
 $('addition-next').onclick=()=>{if(!state)return;const before=model.snapshot(state);state=model.move(state,1);render(before);};
 $('addition-back').onclick=()=>{if(!state)return;const before=model.snapshot(state);state=model.move(state,-1);render(before);};
 $('addition-reset').onclick=()=>{if(!state)return;const before=model.snapshot(state);state=model.reset(state);render(before);};
 document.querySelectorAll('[data-example]').forEach(button=>button.onclick=()=>{const values=button.dataset.example.split(',');inputs.forEach((input,i)=>input.value=values[i]);prepare();});
 prepare();
})();
