'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
class E{constructor(){this.children=[];this.attrs={}}append(e){this.children.push(e)}setAttribute(k,v){this.attrs[k]=v}}
const nodes=new Map(),get=id=>{if(!nodes.has(id))nodes.set(id,new E());return nodes.get(id)};
const sandbox={document:{getElementById:get,createElement:()=>new E()}};vm.createContext(sandbox);
for(const file of ['src/data/c-build.js','src/ui/c-journey.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),sandbox);
assert.equal(get('journey-stages').children.length,7);assert.equal(get('journey-back').disabled,true);const content=[];
for(let i=0;i<7;i++){content.push(get('journey-code').textContent);get('journey-next').onclick();}
assert.equal(get('journey-next').disabled,true);assert.ok(content[1].includes('a = 255'));assert.ok(content[2].includes('lea'));assert.ok(content[3].includes('file format'));assert.ok(content[4].includes('ELF'));assert.ok(content[6].includes('= 0'));
for(let i=5;i>=0;i--){get('journey-back').onclick();assert.equal(get('journey-code').textContent,content[i]);}
get('journey-stages').children[4].onclick();assert.equal(get('journey-title').textContent,'Link');get('journey-reset').onclick();assert.equal(get('journey-title').textContent,'Source');
console.log('PASS: Unit 6 seven stages, artifact presence, forward/back replay, selection, reset and bounds.');
