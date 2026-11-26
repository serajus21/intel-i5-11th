'use strict';
(()=>{
 const $=s=>document.querySelector(s),create=(tag,cls)=>{const el=document.createElement(tag);el.className=cls;return el;};
 const main=$('main'),tabs=create('nav','unit-tabs'),shared=create('div','shared-operands');
 tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Learning units');
 $('.intro').remove();$('.section-links').remove();$('.overview-heading').remove();
 const processor=create('section','unit-panel');processor.id='processor-overview';
 const heading=create('div','lab-heading');heading.innerHTML='<div><p class="eyebrow">UNIT 01 / EXPLORE THE HARDWARE</p><h2>Processor overview</h2></div><span class="tag">i5-1135G7 · 4 CORES / 8 THREADS</span>';
 const cpu=$('.workspace'),footer=$('footer');processor.append(heading,cpu);cpu.classList.add('unit-content');
 const cpuAside=cpu.querySelector('aside');cpuAside.classList.add('unit-inspector');cpuAside.append(footer);
 const toolbar=cpu.querySelector('.toolbar');toolbar.classList.add('unit-controls');processor.append(toolbar);
 main.append(processor);shared.append($('.operand-controls'));main.prepend(tabs,shared);
 const configs=[['processor-overview','01','Processor'],['addition-lab','02','Addition'],['bit-lab','03','Bit trace'],['gate-lab','04','Gates'],['instruction-lab','05','Instructions'],['journey-lab','06','C journey'],['memory-lab','07','Memory']];
 function disclosure(parent,node,title){if(!node)return;const details=create('details','workspace-note'),summary=create('summary','');summary.textContent=title;details.append(summary,node);parent.append(details);}
 function arrange(id){const panel=$('#'+id);panel.classList.add('unit-panel');const body=panel.querySelector('.lab-body');if(!body)return;
  const content=create('div','unit-content'),visual=create('div','study-main'),inspector=create('aside','unit-inspector');content.append(visual,inspector);
  let controls;
  if(id==='addition-lab'){
   for(const selector of ['#addition-stages','.state-grid','.sum-strip'])visual.append(panel.querySelector(selector));
   inspector.append(panel.querySelector('.step-story'),panel.querySelector('.state-details'));
   controls=panel.querySelector('.step-controls');
  }else if(id==='bit-lab'){
   for(const selector of ['.bit-direction','.bit-scroll','.bit-readout','.bit-progress-row'])visual.append(panel.querySelector(selector));
   inspector.append(panel.querySelector('.step-story'));disclosure(inspector,panel.querySelector('.bit-intro'),'How this trace works');controls=panel.querySelector('.step-controls');
  }else{
   visual.append(panel.querySelector('.circuit-panel'));inspector.append(panel.querySelector('.gate-inspector'));disclosure(inspector,panel.querySelector('.bit-intro'),'About this circuit');inspector.append(panel.querySelector('.state-details'));controls=panel.querySelector('.gate-controls');
  }
  disclosure(inspector,panel.querySelector('.model-note'),'Model scope & accuracy');
  controls.classList.add('unit-controls');body.remove();panel.append(content,controls);
 }
 configs.forEach(([id])=>arrange(id));
 const panels=configs.map(([id])=>$('#'+id)),buttons=configs.map(([id,num,label])=>{const b=create('button','unit-tab');b.id='tab-'+id;b.textContent=`${num} / ${label}`;b.setAttribute('role','tab');b.setAttribute('aria-controls',id);tabs.append(b);const panel=$('#'+id);panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',b.id);return b;});
 function activate(id,focus=false){let index=configs.findIndex(c=>c[0]===id);if(index<0)index=0;
  globalThis.BitLab?.pause();
  panels.forEach((panel,i)=>{panel.hidden=i!==index;buttons[i].setAttribute('aria-selected',String(i===index));buttons[i].tabIndex=i===index?0:-1;});
  shared.hidden=index!==1&&index!==2;
  $('.unit').textContent=`UNIT ${configs[index][1]} · ${configs[index][2]}`;
  if(focus)buttons[index].focus();
  // Replace the fragment without anchor scrolling, and keep state in the mounted DOM.
  try{history.replaceState(null,'','#'+configs[index][0]);}catch{/* Restricted file contexts still support tabs. */}
  globalThis.cpuExplorer?.refresh();
 }
 buttons.forEach((button,i)=>{button.onclick=()=>activate(configs[i][0]);button.addEventListener('keydown',event=>{
  let next;if(event.key==='ArrowRight')next=(i+1)%buttons.length;else if(event.key==='ArrowLeft')next=(i+buttons.length-1)%buttons.length;else if(event.key==='Home')next=0;else if(event.key==='End')next=buttons.length-1;else return;
  event.preventDefault();activate(configs[next][0],true);
 });});
 window.addEventListener('hashchange',()=>activate(location.hash.slice(1)));
 document.body.classList.add('workspace-ready');activate(location.hash.slice(1));
})();
