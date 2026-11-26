'use strict';
const assert=require('node:assert/strict'),m=require('../src/simulation/memory.js');
assert.deepEqual(m.word(0x12345678),[0x78,0x56,0x34,0x12]);
for(const value of [0,1,255,256,65535,65536,2147483648,4294967295])assert.equal(m.read(m.word(value)),value);
for(let i=0;i<4;i++)for(let b=0;b<256;b++){const original=m.word(0x12345678),next=m.write(original,i,b);for(let j=0;j<4;j++)assert.equal(next[j],i===j?b:original[j]);assert.equal(m.read(next),m.read(original)+(b-original[i])*256**i);assert.ok(Object.isFrozen(next));}
for(const value of ['',-1,4294967296,1.2,null,NaN])assert.throws(()=>m.word(value));assert.throws(()=>m.write([0,0,0,0],4,1));assert.throws(()=>m.write([0,0,0,0],0,256));
// Cross-check using the standard DataView little-endian conversion.
let seed=123;for(let i=0;i<4096;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const bytes=new Uint8Array(4);new DataView(bytes.buffer).setUint32(0,seed,true);assert.deepEqual(m.word(seed),Array.from(bytes));}
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');class E{constructor(){this.children=[];this.attrs={};this.handlers={};this.value='';this.classList={toggle(){}};this.dataset={}}append(...nodes){this.children.push(...nodes)}setAttribute(k,v){this.attrs[k]=v}addEventListener(k,f){this.handlers[k]=f}}
const els=new Map(),get=id=>{if(!els.has(id))els.set(id,new E());return els.get(id)};get('memory-word-input').value='305419896';get('memory-offset').value='0';get('memory-byte-input').value='120';
const presets=['0','4294967295'].map(v=>{const e=new E();e.dataset.memoryWord=v;return e});const document={getElementById:get,createElement:()=>new E(),querySelectorAll:()=>presets};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/ui/memory.js'),'utf8'),{document,MemoryModel:m});
assert.equal(get('memory-cells').children.length,4);assert.equal(get('memory-undo').disabled,true);get('memory-byte-input').value='0';get('memory-write').onclick();assert.equal(get('memory-value').textContent,'305419776 / 0x12345600');get('memory-undo').onclick();assert.equal(get('memory-value').textContent,'305419896 / 0x12345678');
get('memory-word-input').value='4294967296';get('memory-store').onclick();assert.equal(get('memory-value').textContent,'305419896 / 0x12345678');assert.ok(get('memory-error').textContent);
presets[1].onclick();assert.equal(get('memory-value').textContent,'4294967295 / 0xFFFFFFFF');get('memory-cells').children[3].onclick();assert.equal(get('memory-offset').value,'3');get('memory-reset').onclick();assert.equal(get('memory-value').textContent,'305419896 / 0x12345678');assert.equal(get('memory-undo').disabled,true);
console.log('PASS: Unit 7 boundaries, 1,024 byte writes, 4,096 DataView comparisons, invalid writes, inspection, UI undo and reset.');
