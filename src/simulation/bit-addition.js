/* Illustrative ripple-carry trace, not Intel's physical adder or clock timing. */
'use strict';
(function(root){
 const addition=typeof module==='object'&&module.exports?require('./addition.js'):root.AdditionModel;
 function create(a,b){const operands=addition.create(a,b);return Object.freeze({a:operands.a,b:operands.b,step:0});}
 function move(state,delta){if(delta!==1&&delta!==-1)throw new RangeError('Step must be +1 or −1.');return Object.freeze({...state,step:Math.max(0,Math.min(8,state.step+delta))});}
 function snapshot(state){
  let carry=0,partial=0;
  const bits=[];
  for(let i=0;i<8;i++){
   const a=(state.a>>i)&1,b=(state.b>>i)&1,known=i<state.step;
   const incoming=carry,sum=a^b^incoming,outgoing=(a&b)|(incoming&(a^b));
   if(known)partial|=sum<<i;
   bits.push(Object.freeze({index:i,a,b,carryIn:i<=state.step?incoming:null,sum:known?sum:null,carryOut:known?outgoing:null,done:known}));
   carry=outgoing;
  }
  return Object.freeze({step:state.step,bits:Object.freeze(bits),partial,output:state.step===8?partial:null,carry:state.step===8?carry:null});
 }
 const api=Object.freeze({create,move,snapshot});
 if(typeof module==='object'&&module.exports)module.exports=api;else root.BitAdditionModel=api;
})(globalThis);
