'use strict';
const assert=require('node:assert/strict');
const model=require('../src/simulation/addition.js');
for(let a=0;a<256;a++)for(let b=0;b<256;b++){
 let state=model.create(a,b);const history=[model.snapshot(state)];
 assert.equal(history[0].a,null);assert.equal(history[0].destination,null);
 for(let i=1;i<=3;i++){const old=state;state=model.move(state,1);assert.equal(old.step,i-1);history.push(model.snapshot(state));}
 assert.equal(history[1].a,a);assert.equal(history[1].b,b);assert.equal(history[1].output,null);
 assert.equal(history[2].destination,null);
 assert.equal(history[2].sum,a+b);assert.equal(history[2].output,(a+b)&255);assert.equal(history[2].carry,(a+b)>>8);
 assert.equal(history[3].destination,(a+b)&255);
 assert.equal(history[3].carry*256+history[3].destination,a+b);
 assert.deepEqual(model.snapshot(model.move(state,1)),history[3]);
 for(let i=2;i>=0;i--){state=model.move(state,-1);assert.deepEqual(model.snapshot(state),history[i]);}
 assert.deepEqual(model.snapshot(model.move(state,-1)),history[0]);
 for(let i=0;i<4;i++){assert.deepEqual(model.snapshot(model.reset(state)),history[0]);state=model.move(state,1);}
}
for(const value of ['', ' ', '-1','256','1.5','1e1','0xF','Infinity','NaN',NaN,Infinity,null,undefined,true,{},[]]){
 assert.throws(()=>model.create(value,1),RangeError);assert.throws(()=>model.create(1,value),RangeError);
}
assert.equal(model.create(' 15 ','00').a,15);
console.log('PASS: exhaustive 65,536 pairs, intermediate states, carry, immutability, reverse replay, bounds, reset and invalid operands.');
// UI integration: execute the real controller with a minimal DOM, no browser claims.
const fs=require('node:fs'),vm=require('node:vm');
class Element{
 constructor(){this.children=[];this.attrs={};this.handlers={};this.dataset={};this.value='';this.disabled=false;this.textContent='';this.parts={};this.classList={toggle(){},add(){}};}
 querySelector(s){return this.parts[s]??=new Element();}append(e){this.children.push(e)}replaceChildren(){this.children=[]}setAttribute(k,v){this.attrs[k]=v}removeAttribute(k){delete this.attrs[k]}addEventListener(k,v){this.handlers[k]=v}
}
const els=new Map(),get=id=>{if(!els.has(id))els.set(id,new Element());return els.get(id)};
get('operand-a').value='1';get('operand-b').value='2';
const stages=Array.from({length:4},()=>new Element()),examples=['1,2','3,1','255,1','255,255'].map(value=>{const e=new Element();e.dataset.example=value;return e;});
const document={getElementById:get,createElement:()=>new Element(),querySelectorAll:s=>s==='#addition-stages li'?stages:examples};
const traceLoads=[];
vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../src/ui/addition.js'),'utf8'),{document,AdditionModel:model,BitLab:{load(a,b){traceLoads.push([a,b]);}}});
const decimal=id=>get('state-'+id).querySelector('.decimal').textContent;
assert.equal(decimal('a'),'—');assert.equal(get('addition-back').disabled,true);
get('addition-next').onclick();assert.equal(decimal('a'),'1');assert.equal(decimal('output'),'—');
get('addition-next').onclick();assert.equal(decimal('output'),'3');assert.equal(decimal('destination'),'—');
get('addition-next').onclick();assert.equal(decimal('destination'),'3');assert.equal(get('addition-next').disabled,true);
get('addition-back').onclick();assert.equal(decimal('destination'),'—');assert.equal(decimal('output'),'3');
examples[2].onclick();assert.equal(decimal('output'),'—');assert.equal(get('operand-a').value,'255');
for(let i=0;i<3;i++)get('addition-next').onclick();assert.equal(decimal('destination'),'0');assert.equal(get('carry-value').textContent,'1');
get('operand-a').value='';get('operand-a').handlers.input();assert.equal(get('operand-a').attrs['aria-invalid'],'true');assert.equal(get('addition-next').disabled,true);assert.equal(decimal('destination'),'—');
get('operand-a').value='0';get('operand-a').handlers.input();assert.equal(get('addition-next').disabled,false);assert.equal(get('addition-error').textContent,'');
get('addition-next').onclick();get('addition-reset').onclick();assert.equal(decimal('a'),'—');assert.equal(get('operand-a').value,'0');
console.log('PASS: UI stepping, disabled endpoints, backward clearing, presets, zero result, carry display, edit invalidation, recovery and reset.');

examples[3].onclick();
for(let i=0;i<3;i++)get('addition-next').onclick();
assert.equal(decimal('destination'),'254');
assert.equal(get('state-a').querySelector('.binary').textContent,'11111111');
assert.equal(get('state-destination').querySelector('.binary').textContent,'11111110');
assert.equal(get('state-destination').querySelector('.hex').textContent,'0xFE');
assert.equal(get('carry-value').textContent,'1');
assert.equal(get('full-sum').textContent,'255 + 255 = 510 = 1 × 256 + 254');
examples[0].onclick();get('addition-next').onclick();
assert.equal(get('state-a').querySelector('.binary').textContent,'00000001');
assert.equal(get('state-a').querySelector('.hex').textContent,'0x01');
get('operand-a').value='256';get('operand-a').handlers.input();
assert.equal(get('addition-next').disabled,true);
console.log('PASS: eight-bit display padding, two-digit hex, 255 + 255 and rejection of 256.');

assert.deepEqual(traceLoads.at(-1),[null,null]);
examples[3].onclick();assert.deepEqual(traceLoads.at(-1),[255,255]);
const loadCount=traceLoads.length;
get('addition-next').onclick();get('addition-back').onclick();get('addition-reset').onclick();
assert.equal(traceLoads.length,loadCount,'Unit 2 stepping does not alter independent bit playback');
console.log('PASS: shared operand updates and invalidation reach Unit 3; Unit 2 steps leave trace unchanged.');
