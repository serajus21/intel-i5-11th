'use strict';
(()=>{
 const $=id=>document.getElementById(id),model=globalThis.BitAdditionModel;
 let state=null,timer=null,playing=false;
 const cards=[];
 // Conventional binary order: most significant on the left, bit 0 on the right.
 for(let i=7;i>=0;i--){const card=document.createElement('div');card.className='bit-cell';
  const heading=document.createElement('h3');heading.textContent=`BIT ${i}`;card.append(heading);
  const weight=document.createElement('small');weight.textContent=`weight ${2**i}`;card.append(weight);
  const fields={};for(const [key,label] of [['a','A'],['b','B'],['carryIn','Carry in'],['sum','Sum'],['carryOut','← Carry out']]){const row=document.createElement('div'),name=document.createElement('span'),value=document.createElement('strong');name.textContent=label;row.append(name,value);card.append(row);fields[key]=value;}
  const status=document.createElement('p');card.append(status);$('bit-cells').append(card);cards[i]={card,fields,status};
 }
 function stop(){playing=false;if(timer!==null)clearTimeout(timer);timer=null;}
 function render(){const snap=state?model.snapshot(state):null,step=snap?snap.step:0;
  cards.forEach(({card,fields,status},i)=>{const bit=snap?snap.bits[i]:null;
   for(const key of Object.keys(fields)){const value=bit?bit[key]:null;fields[key].textContent=value===null?'—':String(value);}
   card.classList.toggle('bit-done',!!bit&&bit.done);card.classList.toggle('bit-active',!!state&&i===step-1);
   status.textContent=!state?'No input':i===step-1?'Just evaluated':i<step?'Evaluated':i===step?'Next':'Waiting';
  });
  $('bit-progress').textContent=`${step} / 8 bits evaluated`;$('bit-meter').value=step;
  $('bit-result').textContent=snap?[...snap.bits].reverse().map(b=>b.sum===null?'·':b.sum).join(''):'········';
  $('bit-carry').textContent=snap&&snap.carry!==null?String(snap.carry):'—';
  $('bit-total').textContent=snap&&step===8?`Final output: ${snap.output} / 0x${snap.output.toString(16).toUpperCase().padStart(2,'0')} · ${state.a} + ${state.b} = ${snap.carry} × 256 + ${snap.output}`:'Unknown bits remain dotted; this is not yet a complete numeric result.';
  $('bit-back').disabled=!state||step===0;$('bit-next').disabled=!state||step===8;$('bit-reset').disabled=!state||step===0;
  $('bit-play').disabled=!state||step===8;$('bit-play').textContent=playing?'Pause':'▶ Play';$('bit-play').setAttribute('aria-pressed',String(playing));
  $('bit-status').textContent=playing?'Playing':step===8?'Complete':'Paused';
  if(!state)$('bit-explanation').textContent='Enter valid operands in the shared input bar to prepare the bit trace.';
  else if(step===0)$('bit-explanation').textContent=`Ready to trace ${state.a} + ${state.b}. Start with bit 0 on the right, with carry-in 0. Each step evaluates one full-adder stage.`;
  else{const b=snap.bits[step-1];$('bit-explanation').textContent=`Bit ${b.index}: ${b.a} + ${b.b} + carry-in ${b.carryIn} = ${b.a+b.b+b.carryIn}. Write sum bit ${b.sum}; carry-out ${b.carryOut} ${b.index===7?'becomes the ninth bit beyond the eight-bit output.':`feeds bit ${b.index+1} to the left.`}`;}
 }
 function schedule(){if(!playing)return;timer=setTimeout(()=>{timer=null;if(!playing)return;state=model.move(state,1);if(state.step===8)stop();render();schedule();},Number($('bit-speed').value));}
 $('bit-play').onclick=()=>{if(!state||state.step===8)return;if(playing)stop();else{playing=true;schedule();}render();};
 for(const [id,delta] of [['bit-next',1],['bit-back',-1]])$(id).onclick=()=>{if(!state)return;stop();state=model.move(state,delta);render();};
 $('bit-reset').onclick=()=>{if(!state)return;stop();state=model.create(state.a,state.b);render();};
 $('bit-speed').addEventListener('change',()=>{if(playing){stop();playing=true;schedule();}render();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();render();}});
 globalThis.BitLab=Object.freeze({pause(){stop();render();},load(a,b){stop();state=a===null?null:model.create(a,b);render();}});
 render();
})();
