'use strict';
let draft=null;
function discardDraft(){
 if(!draft)return;
 if(draft.fresh)free(draft.original);
 free(draft.result);
 $('photo').replaceChildren(); draft=null;
}
function edit(i,item,fresh){
 draft={...item,i,fresh,q:item.q.map(p=>({...p})),result:null,adjusting:false};
 $('reviewTitle').textContent=names[i];
 show('review');
 drawEditor();
}
function drawEditor(){
 const {q,original,turns,i,adjusting,weak,unsure}=draft;
 const host=$('photo');
 host.replaceChildren();
 free(draft.result);draft.result=null;
 $('stage').classList.toggle('adjusting',adjusting);
 $('corners').querySelector('span').textContent=adjusting?'Full photo':'Adjust corners';
 $('save').textContent=adjusting?'Apply crop':'Done';
 $('tip').textContent=adjusting?'Drag the four circles to the document corners.':
   weak?'Check the edges. Adjust corners if needed.':unsure?'Check the rotation before saving.':'Check that all the text is visible and upright.';
 $('tip').classList.toggle('warning',!adjusting&&(weak||unsure));
 let view;
 if(adjusting){
   const small=resizePhoto(original,1400);
   view=rotated(small,turns);free(small);
 }else{
   draft.result=rectify(original,q,turns,i!==3);
   view=resizePhoto(draft.result,1450);
 }
 host.append(view);
 const fit=()=>{
   const area=$('stage');
   const padding=adjusting?54:22;
   const factor=Math.min((area.clientWidth-padding)/view.width,(area.clientHeight-padding)/view.height);
   host.style.width=view.width*factor+'px'; host.style.height=view.height*factor+'px';
 };
 fit();
 if(adjusting)mountHandles(host);
 draft.fit=fit;
}
function mountHandles(host){
 const {q,original,turns}=draft;
 const w=original.width-1,h=original.height-1;
 function turn(x,y,n){
   for(let i=0;i<n;i++) [x,y]=[1-y,x];
   return {x,y};
 }
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('preserveAspectRatio','none');
 svg.innerHTML='<path fill="#0c202a99" fill-rule="evenodd"/><polygon fill="none" stroke="#23ffd0" stroke-width="2.5" vector-effect="non-scaling-stroke"/>';
 host.append(svg);
 const handles=q.map((_,i)=>{
   const b=document.createElement('button');
   b.type='button';b.className='handle';b.setAttribute('aria-label','Corner '+(i+1)+'. Drag or use arrow keys.');
   host.append(b);return b;
 });
 function paint(){
   const points=q.map((p,i)=>{
     const {x,y}=turn(p.x/w,p.y/h,turns);
     handles[i].style.left=100*x+'%';handles[i].style.top=100*y+'%';
     return x*100+','+y*100;
   }).join(' ');
   svg.firstChild.setAttribute('d','M0,0H100V100H0Z M'+points+'Z');
   svg.lastChild.setAttribute('points',points);
 }
 function move(i,x,y){
   const p=turn(Math.min(1,Math.max(0,x)),Math.min(1,Math.max(0,y)),4-turns);
   const old=q[i];q[i]={x:w*p.x,y:h*p.y};
   if(!validQuad(q))q[i]=old;
   else {draft.weak=false;paint();}
 }
 handles.forEach((b,i)=>{
   let drag=null;
   b.onpointerdown=e=>{
     e.preventDefault();b.setPointerCapture(e.pointerId);
     const p=turn(q[i].x/w,q[i].y/h,turns);
     drag={...p,x0:e.clientX,y0:e.clientY,id:e.pointerId};b.classList.add('moving');
   };
   b.onpointermove=e=>{
     if(!drag||drag.id!==e.pointerId)return;
     const rect=host.getBoundingClientRect();
     move(i,drag.x+(e.clientX-drag.x0)/rect.width,drag.y+(e.clientY-drag.y0)/rect.height);
   };
   b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>{drag=null;b.classList.remove('moving');};
   b.onkeydown=e=>{
     const step={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
     if(!step)return;
     e.preventDefault();
     const p=turn(q[i].x/w,q[i].y/h,turns),k=e.shiftKey ? .02 : .003;
     move(i,p.x+step[0]*k,p.y+step[1]*k);
   };
 });
 paint();
}
document.addEventListener('DOMContentLoaded',()=>{
 new ResizeObserver(()=>{if(draft)$('review').open&&draft.fit?.();}).observe($('stage'));
 $('review').onclose=discardDraft;
 $('corners').onclick=()=>{if(draft.adjusting){draft.q=bounds(draft.original);draft.weak=false;}
   else draft.adjusting=true;
   drawEditor();};
 $('rotate').onclick=()=>{
   draft.turns=(draft.turns+1)%4;draft.unsure=false;drawEditor();
 };
 $('replace').onclick=()=>{const i=draft.i;$('review').close();pick(i);};
 $('save').onclick=()=>{
   if(draft.adjusting){draft.adjusting=false;draft.weak=false;drawEditor();return;}
   const {i,q,original,turns,result}=draft;
   if(i!==3 && result.height>result.width){
     message('Card is sideways','Use Rotate 90° so the long edge of the card runs across the page.');
     return;
   }
   const old=items[i];
   if(old?.original!==original)free(old?.original);
   free(old?.result);
   items[i]={q,original,turns,result};
   draft=null; $('photo').replaceChildren();$('review').close();
   render();
   if(items.every(Boolean))toast('All four photos are ready.');
 };
});
