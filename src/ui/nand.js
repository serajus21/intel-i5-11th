'use strict';
(()=>{
 const $=id=>document.getElementById(id);let a=0,b=0,selected='pa';
 const descriptions={pa:['P-A','pMOS','A','A parallel pull-up branch connecting VDD to Y. Either pMOS branch can pull the output high.'],pb:['P-B','pMOS','B','The other parallel pull-up branch. Opening this branch does not prevent P-A from pulling Y high.'],na:['N-A','nMOS','A','The upper pull-down switch connects Y to the internal midpoint. Both nMOS switches must be closed to reach ground.'],nb:['N-B','nMOS','B','The lower pull-down switch connects the midpoint to ground. On its own it cannot pull Y low if N-A is open.']};
 function render(){const s=globalThis.NandModel.evaluate(a,b);
  for(const [key,value] of [['a',a],['b',b]]){$('nand-'+key).textContent=`${key.toUpperCase()} = ${value}`;$('nand-'+key).setAttribute('aria-pressed',String(value===1));}
  $('nand-output').textContent=String(s.output);$('nand-equation').textContent=`Y = NOT (${a} AND ${b}) = ${s.output}`;
  $('nand-svg-output').textContent=`Y = ${s.output}`;
  $('nand-up').textContent=s.pullUp?'CONNECTED to VDD':'DISCONNECTED from VDD';$('nand-down').textContent=s.pullDown?'CONNECTED to ground':'DISCONNECTED from ground';
  $('nand-explanation').textContent=s.output===0?'Both inputs are 1: both pMOS switches are open, and both nMOS switches are closed. The complete series path connects Y to ground, so Y is 0.':`At least one input is 0. ${a===0&&b===0?'Both pMOS branches are':a===0?'P-A is':'P-B is'} closed, connecting Y to VDD. The series path to ground is broken, so Y is 1.`;
  for(const id of Object.keys(descriptions)){
   const on=s.devices[id],isP=id[0]==='p',x=id==='pa'?200:id==='pb'?400:300,top=isP?130:id==='na'?310:390;
   $('switch-'+id).setAttribute('x2',String(on?x:x+30));$('switch-'+id).setAttribute('y2',String(top+40));
   $('branch-'+id).setAttribute('class',on?'conducting':'blocked');
   $('status-'+id).textContent=on?'ON / closed':'OFF / open';$('gate-'+id).textContent=`${descriptions[id][2]} = ${descriptions[id][2]==='A'?a:b}`;
   $('select-'+id).setAttribute('aria-pressed',String(id===selected));
  }
  document.querySelectorAll('[data-nand-case]').forEach(button=>{const active=button.dataset.nandCase===`${a},${b}`;button.setAttribute('aria-pressed',String(active));});
  const [name,type,input,role]=descriptions[selected],on=s.devices[selected];
  $('transistor-title').textContent=`${name} · ${type}`;$('transistor-info').textContent=`Controlled by ${input} = ${input==='A'?a:b}. ${type} is closed (ON) at logic ${type==='pMOS'?'0':'1'} in this idealized model. It is now ${on?'ON':'OFF'}. ${role}`;
 }
 $('nand-a').onclick=()=>{a=1-a;render();};$('nand-b').onclick=()=>{b=1-b;render();};$('nand-reset').onclick=()=>{a=0;b=0;selected='pa';render();};
 document.querySelectorAll('[data-nand-case]').forEach(button=>button.onclick=()=>{[a,b]=button.dataset.nandCase.split(',').map(Number);render();});
 for(const id of Object.keys(descriptions))$('select-'+id).onclick=()=>{selected=id;render();};
 render();
})();
