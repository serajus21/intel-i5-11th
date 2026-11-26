// Structural DOM integration; does not claim browser layout verification.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
class Element{
 constructor(tag,attrs={}){this.tagName=tag;this.attrs=attrs;this.children=[];this.parent=null;this.handlers={};this.hidden=false;this.value=attrs.value??'';this.classList={add:(...xs)=>{this.className=[...new Set([...this.className.split(' '),...xs])].join(' ').trim()}};}
 get id(){return this.attrs.id}set id(v){this.attrs.id=v}get className(){return this.attrs.class||''}set className(v){this.attrs.class=v}
 setAttribute(k,v){this.attrs[k]=v}addEventListener(k,f){this.handlers[k]=f}focus(){this.focused=true}
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(n=>n!==this);this.parent=null}
 append(...nodes){for(const n of nodes){n.remove();n.parent=this;this.children.push(n)}}prepend(...nodes){for(const n of nodes.reverse()){n.remove();n.parent=this;this.children.unshift(n)}}
 matches(s){return s[0]==='#'?this.id===s.slice(1):s[0]==='.'?this.className.split(' ').includes(s.slice(1)):this.tagName===s}
 querySelector(s){return this.all().find(n=>n.matches(s))||null}all(){return this.children.flatMap(n=>[n,...n.all()])}
}
function parse(html){const root=new Element('document'),stack=[root],voids=new Set(['meta','link','input','br','hr','img']);
 for(const token of html.match(/<!--[\s\S]*?-->|<[^>]+>/g)||[]){if(token.startsWith('<!'))continue;if(token.startsWith('</')){stack.pop();continue;}const tag=token.match(/^<([^\s/>]+)/)[1],attrs={};for(const m of token.matchAll(/([\w-]+)="([^"]*)"/g))attrs[m[1]]=m[2];const node=new Element(tag,attrs);stack.at(-1).append(node);if(!voids.has(tag)&&!token.endsWith('/>'))stack.push(node);}
 return root;
}
for(const initial of ['','#bit-lab','#unknown']){
 const root=parse(fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'));const original=root.all().filter(n=>n.id),input=root.querySelector('#operand-a'),canvas=root.querySelector('#scene');input.value='173';canvas.cameraMarker={yaw:2};
 let pauses=0,refreshes=0;const location={hash:initial},history={replaceState(a,b,h){location.hash=h}},document={body:root.querySelector('body'),querySelector:s=>root.querySelector(s),createElement:t=>new Element(t)};
 const sandbox={document,location,history,window:{addEventListener(){}},BitLab:{pause(){pauses++}},cpuExplorer:{refresh(){refreshes++}}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/ui/workspace.js'),'utf8'),sandbox);
 const tabs=root.querySelector('.unit-tabs').children,panels=['processor-overview','addition-lab','bit-lab','gate-lab','instruction-lab','journey-lab','memory-lab'].map(id=>root.querySelector('#'+id));
 assert.equal(tabs.length,7);assert.equal(panels.filter(p=>!p.hidden).length,1);assert.equal(panels[initial==='#bit-lab'?2:0].hidden,false);
 for(let i=0;i<7;i++){tabs[i].onclick();assert.equal(panels[i].hidden,false);assert.equal(panels.filter(p=>!p.hidden).length,1);assert.equal(root.querySelector('.shared-operands').hidden,i!==1&&i!==2);assert.equal(tabs[i].attrs['aria-selected'],'true');assert.equal(tabs.filter(t=>t.tabIndex===0).length,1);}
 tabs[6].handlers.keydown({key:'ArrowRight',preventDefault(){}});assert.equal(panels[0].hidden,false);assert.equal(tabs[0].focused,true);
 tabs[0].handlers.keydown({key:'End',preventDefault(){}});assert.equal(panels[6].hidden,false);
 tabs[6].handlers.keydown({key:'Home',preventDefault(){}});assert.equal(panels[0].hidden,false);
 assert.equal(root.querySelector('#operand-a'),input);assert.equal(input.value,'173');assert.equal(root.querySelector('#scene'),canvas);assert.equal(canvas.cameraMarker.yaw,2);
 for(const node of original){if(node.id==='processor-overview')continue;assert.equal(root.querySelector('#'+node.id),node,`existing node preserved: ${node.id}`);}
 for(const panel of panels){assert.ok(panel.querySelector('.unit-content'));assert.ok(panel.querySelector('.unit-inspector'));assert.ok(panel.querySelector('.unit-controls'));}
 assert.ok(pauses>=8);assert.equal(pauses,refreshes);
}
console.log('PASS: all seven panel transformations, single visible panel, tab semantics/keyboard, shared inputs, node/state preservation, pause/resize hooks and initial fragments.');
