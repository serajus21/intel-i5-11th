'use strict';
(function(root){
 function evaluate(a,b){
  if(![0,1].includes(a)||![0,1].includes(b))throw new RangeError('Gate inputs must be 0 or 1.');
  const devices=Object.freeze({pa:a===0,pb:b===0,na:a===1,nb:b===1});
  const edges=[['vdd','y',devices.pa],['vdd','y',devices.pb],['y','mid',devices.na],['mid','gnd',devices.nb]];
  function connected(target){const seen=new Set(['y']),pending=['y'];while(pending.length){const node=pending.pop();for(const [u,v,on] of edges){if(!on)continue;const next=u===node?v:v===node?u:null;if(next&&!seen.has(next)){seen.add(next);pending.push(next);}}}return seen.has(target);}
  const pullUp=connected('vdd'),pullDown=connected('gnd');
  return Object.freeze({a,b,devices,pullUp,pullDown,output:pullUp&&!pullDown?1:pullDown&&!pullUp?0:null});
 }
 const api=Object.freeze({evaluate});if(typeof module==='object'&&module.exports)module.exports=api;else root.NandModel=api;
})(globalThis);
