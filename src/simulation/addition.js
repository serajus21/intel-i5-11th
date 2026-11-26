/* Pure eight-bit teaching model. No DOM, timing, or Intel implementation claims. */
'use strict';
(function(root){
 const stages=Object.freeze(['Ready','Load operands','Add','Store result']);
 function operand(raw){
  if(typeof raw!=='number'&&typeof raw!=='string')throw new RangeError('Enter a whole decimal number from 0 to 255.');
  const text=String(raw).trim();
  if(!/^\d+$/.test(text)||Number(text)>255)throw new RangeError('Enter a whole decimal number from 0 to 255.');
  return Number(text);
 }
 function create(a,b){return Object.freeze({a:operand(a),b:operand(b),step:0});}
 function move(state,delta){if(delta!==1&&delta!==-1)throw new RangeError('Step must be +1 or −1.');return Object.freeze({...state,step:Math.max(0,Math.min(3,state.step+delta))});}
 function reset(state){return create(state.a,state.b);}
 function snapshot(state){
  const loaded=state.step>=1,computed=state.step>=2,stored=state.step>=3;
  const sum=state.a+state.b;
  return Object.freeze({stage:stages[state.step],step:state.step,a:loaded?state.a:null,b:loaded?state.b:null,sum:computed?sum:null,output:computed?sum%256:null,carry:computed?Math.floor(sum/256):null,destination:stored?sum%256:null});
 }
 const api=Object.freeze({create,move,reset,snapshot,stages});
 if(typeof module==='object'&&module.exports)module.exports=api;else root.AdditionModel=api;
})(globalThis);
