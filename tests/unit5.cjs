'use strict';
const assert=require('node:assert/strict'),m=require('../src/simulation/instructions.js');
const native=process.argv[2]?require('node:child_process').execFileSync(process.argv[2],{maxBuffer:200000}):null;if(native)assert.equal(native.length,131072);
for(let a=0;a<256;a++)for(let b=0;b<256;b++){
 const s=m.add(a,b),r=(a+b)%256,sa=a<128?a:a-256,sb=b<128?b:b-256;
 assert.equal(s.result,r);assert.deepEqual(s.flags,{CF:Number(a+b>=256),OF:Number(sa+sb< -128||sa+sb>127),SF:Number(r>=128),ZF:Number(r===0),AF:Number((a%16)+(b%16)>=16),PF:Number([...r.toString(2)].filter(v=>v==='1').length%2===0)});
 if(native){const offset=(a*256+b)*2;assert.equal(r,native[offset]);m.keys.forEach((k,i)=>assert.equal(s.flags[k],(native[offset+1]>>i)&1,`${a}+${b} ${k}`));}
 let state=m.create(a,b);const history=[m.snapshot(state)];for(let i=0;i<4;i++){state=m.move(state,1);history.push(m.snapshot(state));}
 assert.equal(history[0].registers.AL,null);assert.equal(history[1].registers.AL,a);assert.equal(history[1].registers.BL,null);assert.equal(history[2].registers.BL,b);assert.equal(history[2].flags.CF,null);assert.equal(history[3].registers.AL,r);assert.equal(history[3].registers.BL,b);assert.equal(history[3].registers.CL,null);assert.equal(history[4].registers.CL,r);assert.deepEqual(history[3].flags,history[4].flags);
 assert.equal(m.move(state,1).step,4);for(let i=3;i>=0;i--){state=m.move(state,-1);assert.deepEqual(m.snapshot(state),history[i]);}assert.equal(m.move(state,-1).step,0);
}
for(const x of ['',-1,256,1.5,null,'0xFF'])assert.throws(()=>m.create(x,0));
console.log('PASS: 65,536 ADD results and six flags, four instruction states, MOV flag preservation, reverse replay, bounds and validation'+(native?'; matched native x86 ADD/MOV.':'.'));
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
class Element{constructor(){this.children=[];this.attrs={};this.handlers={};this.dataset={};this.value='';this.classList={toggle(){}};}append(...xs){this.children.push(...xs)}replaceChildren(){this.children=[]}setAttribute(k,v){this.attrs[k]=v}addEventListener(k,f){this.handlers[k]=f}}
const els=new Map(),get=id=>{if(!els.has(id))els.set(id,new Element());return els.get(id)};get('instruction-a').value='1';get('instruction-b').value='2';const presets=['1,2','255,1','127,1','128,128'].map(s=>{const b=new Element();b.dataset.instructionExample=s;return b});const document={getElementById:get,createElement:()=>new Element(),querySelectorAll:()=>presets};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/ui/instructions.js'),'utf8'),{document,InstructionModel:m});
assert.equal(get('instruction-back').disabled,true);for(let i=0;i<4;i++)get('instruction-next').onclick();assert.equal(get('instruction-next').disabled,true);assert.equal(get('instruction-registers').children[2].children[1].textContent,'3 / 0x03');get('instruction-back').onclick();assert.equal(get('instruction-registers').children[2].children[1].textContent,'Not observed');
presets[2].onclick();for(let i=0;i<3;i++)get('instruction-next').onclick();assert.equal(get('instruction-flags').children[0].children[1].textContent,'0');assert.equal(get('instruction-flags').children[1].children[1].textContent,'1');get('instruction-reset').onclick();assert.equal(get('instruction-flags').children[1].children[1].textContent,'?');
get('instruction-a').value='256';get('instruction-a').handlers.input();assert.equal(get('instruction-next').disabled,true);get('instruction-a').value='0';get('instruction-a').handlers.input();assert.equal(get('instruction-next').disabled,false);
console.log('PASS: instruction UI steps, presets, overflow, reset, back, invalid inputs and recovery.');
