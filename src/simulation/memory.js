'use strict';
(function(root){
 function integer(value,max){if(!['number','string'].includes(typeof value)||!/^\d+$/.test(String(value).trim())||Number(value)>max)throw new RangeError('Value must be a whole decimal number from 0 to '+max+'.');return Number(value);}
 function word(value){const n=integer(value,4294967295);return Object.freeze(Array.from({length:4},(_,i)=>Math.floor(n/256**i)%256));}
 function read(bytes){if(bytes.length!==4)throw new RangeError('Exactly four bytes required.');return bytes.reduce((n,b,i)=>n+integer(b,255)*256**i,0);}
 function write(bytes,offset,value){const i=integer(offset,3),b=integer(value,255);read(bytes);return Object.freeze(bytes.map((old,index)=>index===i?b:old));}
 const api=Object.freeze({word,read,write});if(typeof module==='object'&&module.exports)module.exports=api;else root.MemoryModel=api;
})(globalThis);
