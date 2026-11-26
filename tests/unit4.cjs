'use strict';
const assert=require('node:assert/strict'),model=require('../src/simulation/nand.js');
for(const [a,b,y] of [[0,0,1],[0,1,1],[1,0,1],[1,1,0]]){
 const s=model.evaluate(a,b);assert.equal(s.output,y);assert.equal(s.pullUp,!!y);assert.equal(s.pullDown,!y);
 assert.notEqual(s.pullUp,s.pullDown,'exactly one rail connects in every stable input state');
 assert.deepEqual(s.devices,{pa:!a,pb:!b,na:!!a,nb:!!b});assert.ok(Object.isFrozen(s));assert.ok(Object.isFrozen(s.devices));
}
for(const v of [-1,2,'0',null,undefined,NaN,true]){assert.throws(()=>model.evaluate(v,0));assert.throws(()=>model.evaluate(0,v));}
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
class Element{constructor(){this.attrs={};this.dataset={};}setAttribute(k,v){this.attrs[k]=v}}
const els=new Map(),get=id=>{if(!els.has(id))els.set(id,new Element());return els.get(id)};
const cases=['0,0','0,1','1,0','1,1'].map(value=>{const e=new Element();e.dataset.nandCase=value;return e;});
const document={getElementById:get,querySelectorAll:()=>cases};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/ui/nand.js'),'utf8'),{document,NandModel:model});
for(const button of cases){button.onclick();const [a,b]=button.dataset.nandCase.split(',').map(Number),s=model.evaluate(a,b);assert.equal(get('nand-output').textContent,String(s.output));assert.equal(button.attrs['aria-pressed'],'true');
 for(const id of ['pa','pb','na','nb']){
  assert.equal(get('branch-'+id).attrs.class,s.devices[id]?'conducting':'blocked');
  const x=id==='pa'?200:id==='pb'?400:300;
  assert.equal(get('switch-'+id).attrs.x2,String(x+(s.devices[id]?0:30)));
  get('select-'+id).onclick();assert.equal(get('select-'+id).attrs['aria-pressed'],'true');assert.ok(get('transistor-info').textContent.includes(s.devices[id]?'now ON':'now OFF'));
 }
}
get('nand-reset').onclick();assert.equal(get('nand-output').textContent,'1');assert.equal(get('nand-a').textContent,'A = 0');assert.equal(get('select-pa').attrs['aria-pressed'],'true');
get('nand-a').onclick();assert.equal(get('nand-output').textContent,'1');get('nand-b').onclick();assert.equal(get('nand-output').textContent,'0');
console.log('PASS: all NAND states, rail exclusivity, transistor states, invalid inputs, switch geometry, truth-row application, device inspection, toggles and reset.');
