'use strict';
const assert=require('node:assert/strict'),model=require('../src/simulation/bit-addition.js'),addition=require('../src/simulation/addition.js');
for(let a=0;a<256;a++)for(let b=0;b<256;b++){
 let state=model.create(a,b),history=[];
 for(let step=0;step<=8;step++){
  const s=model.snapshot(state);history.push(s);let expectedCarry=0;
  for(let i=0;i<8;i++){
   const total=((a>>i)&1)+((b>>i)&1)+expectedCarry;
   assert.equal(s.bits[i].sum,i<step?total%2:null);
   assert.equal(s.bits[i].carryIn,i<=step?expectedCarry:null);
   assert.equal(s.bits[i].carryOut,i<step?Math.floor(total/2):null);
   expectedCarry=Math.floor(total/2);
  }
  assert.equal(s.partial,(a+b)&((1<<step)-1));
  assert.equal(s.output,step===8?(a+b)%256:null);
  assert.equal(s.carry,step===8?Math.floor((a+b)/256):null);
  const old=state;state=model.move(state,1);assert.equal(old.step,step);
 }
 const final=addition.snapshot({...addition.create(a,b),step:3});
 assert.equal(history[8].output,final.destination);assert.equal(history[8].carry,final.carry);
 assert.equal(state.step,8);
 for(let i=7;i>=0;i--){state=model.move(state,-1);assert.deepEqual(model.snapshot(state),history[i]);}
 assert.equal(model.move(state,-1).step,0);
}
for(const pair of [[1,2],[3,1],[255,1],[255,255]]){
 let state=model.create(...pair);for(let i=0;i<8;i++)state=model.move(state,1);
 assert.equal(model.snapshot(state).output,(pair[0]+pair[1])&255);
}
assert.throws(()=>model.create(256,0));assert.throws(()=>model.create('',1));
console.log('PASS: 65,536 bit traces, every intermediate sum/carry, backward replay, bounds and agreement with Unit 2.');
// Fake-clock controller integration: tests scheduling without wall-clock waits.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
class Element{constructor(){this.children=[];this.attrs={};this.handlers={};this.value='900';this.classList={toggle(){}};}append(...nodes){this.children.push(...nodes)}setAttribute(k,v){this.attrs[k]=v}addEventListener(k,f){this.handlers[k]=f}}
const els=new Map(),get=id=>{if(!els.has(id))els.set(id,new Element());return els.get(id)};
let timers=new Map(),serial=0;
const document={hidden:false,getElementById:get,createElement:()=>new Element(),addEventListener(k,f){this[k]=f}};
const sandbox={document,BitAdditionModel:model,setTimeout(fn,ms){timers.set(++serial,{fn,ms});return serial},clearTimeout(id){timers.delete(id)}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/ui/bit-addition.js'),'utf8'),sandbox);
function tick(){assert.equal(timers.size,1);const [id,t]=timers.entries().next().value;timers.delete(id);t.fn();}
assert.equal(get('bit-play').disabled,true);sandbox.BitLab.load(3,1);
assert.equal(get('bit-result').textContent,'········');assert.equal(timers.size,0);
get('bit-play').onclick();assert.equal(timers.size,1);tick();assert.equal(get('bit-result').textContent,'·······0');
get('bit-play').onclick();assert.equal(timers.size,0);assert.equal(get('bit-status').textContent,'Paused');
get('bit-next').onclick();assert.equal(get('bit-result').textContent,'······00');get('bit-back').onclick();assert.equal(get('bit-result').textContent,'·······0');
get('bit-play').onclick();get('bit-speed').value='350';get('bit-speed').handlers.change();assert.equal(timers.size,1);assert.equal([...timers.values()][0].ms,350);
document.hidden=true;document.visibilitychange();assert.equal(timers.size,0);document.hidden=false;document.visibilitychange();assert.equal(timers.size,0);
get('bit-play').onclick();sandbox.BitLab.load(255,1);assert.equal(timers.size,0);assert.equal(get('bit-result').textContent,'········');
get('bit-play').onclick();for(let i=0;i<8;i++)tick();assert.equal(timers.size,0);assert.equal(get('bit-result').textContent,'00000000');assert.equal(get('bit-carry').textContent,'1');assert.equal(get('bit-play').disabled,true);
get('bit-back').onclick();assert.equal(get('bit-carry').textContent,'—');assert.equal(get('bit-result').textContent,'·0000000');
get('bit-reset').onclick();assert.equal(get('bit-result').textContent,'········');
get('bit-play').onclick();sandbox.BitLab.load(null,null);assert.equal(timers.size,0);assert.equal(get('bit-next').disabled,true);
console.log('PASS: playback, pause, speed rescheduling, backward unknowns, reset, completion, hidden-tab pause and input invalidation.');
sandbox.BitLab.load(3,1);get('bit-play').onclick();tick();const preserved=get('bit-result').textContent;
sandbox.BitLab.pause();assert.equal(timers.size,0);assert.equal(get('bit-result').textContent,preserved);assert.equal(get('bit-status').textContent,'Paused');
console.log('PASS: workspace pause preserves trace progress and cancels playback.');
