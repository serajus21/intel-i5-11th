'use strict';
(function(root){
 const addition=typeof module==='object'&&module.exports?require('./addition.js'):root.AdditionModel;
 const keys=Object.freeze(['CF','OF','SF','ZF','AF','PF']);
 function create(a,b){const inputs=addition.create(a,b);return Object.freeze({a:inputs.a,b:inputs.b,step:0});}
 function add(a,b){const result=(a+b)&255;return Object.freeze({result,flags:Object.freeze({CF:Number(a+b>255),OF:Number((~(a^b)&(a^result)&128)!==0),SF:result>>7,ZF:Number(result===0),AF:Number((a&15)+(b&15)>15),PF:Number(result.toString(2).split('1').length%2===1)})});}
 function program(state){return Object.freeze([`MOV AL, ${state.a}`,`MOV BL, ${state.b}`,'ADD AL, BL','MOV CL, AL']);}
 function snapshot(state){const calc=add(state.a,state.b);return Object.freeze({step:state.step,registers:Object.freeze({AL:state.step>=3?calc.result:state.step>=1?state.a:null,BL:state.step>=2?state.b:null,CL:state.step>=4?calc.result:null}),flags:state.step>=3?calc.flags:Object.freeze(Object.fromEntries(keys.map(k=>[k,null]))),next:state.step<4?program(state)[state.step]:null});}
 function move(state,delta){if(delta!==1&&delta!==-1)throw new RangeError('Step must be +1 or −1.');return Object.freeze({...state,step:Math.min(4,Math.max(0,state.step+delta))});}
 const api=Object.freeze({create,add,program,snapshot,move,keys});if(typeof module==='object'&&module.exports)module.exports=api;else root.InstructionModel=api;
})(globalThis);
