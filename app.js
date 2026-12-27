'use strict';
const $=id=>document.getElementById(id);
const names=['Licence Front','Licence Back','RC Front','Declaration'];
const items=Array(4).fill(null);
let selected=0, previewPage=0, cameraStream=null, pickSession=0, busy=false;
function show(id){
 if(!$(id).open) $(id).showModal();
}
document.querySelectorAll('[data-close]').forEach(btn=>btn.onclick=()=>btn.closest('dialog').close());
function message(title,copy,action='OK',callback=null){
 $('msgTitle').textContent=title;
 $('copy').textContent=copy;
 $('confirm').textContent=action;
 $('cancel').hidden=!callback;
 $('confirm').onclick=()=>{ $('message').close(); callback?.(); };
 show('message');
}
$('help').onclick=()=>message('How to use DriverPrint',
 '1. Add both sides of the licence, the RC front and the declaration. Use a dark, plain surface and show all four corners.\n\n2. Check each photo. Use Adjust corners or Rotate if needed, then tap Done.\n\n3. Print on A4, both sides, flip on long edge, at 100% / Actual size. If your phone has no scale option, print the PDF from a computer.\n\n4. Tap Next driver to clear the photos. Downloaded PDFs stay in your files.');
let toastTimer;
function toast(text){
 $('notice').textContent=text; $('notice').hidden=false;
 clearTimeout(toastTimer); toastTimer=setTimeout(()=>$('notice').hidden=true,4000);
}
function render(){
 const count=items.filter(Boolean).length;
 $('count').textContent=count+' of 4 added';
 [...$('meter').children].forEach((b,i)=>b.classList.toggle('on',i<count));
 $('slots').replaceChildren(); $('mini').replaceChildren(); $('printout').replaceChildren();
 items.forEach((item,i)=>{
   const slot=document.createElement('button');
   slot.className='slot'+(item?' filled':'');
   slot.setAttribute('aria-label', (item?'Edit ':'Add photo for ')+names[i]);
   slot.innerHTML=(item?'<span class="checked">'+icon('check')+'</span>':illustration(i))+
     '<span class="name">'+names[i]+'</span><span class="add">'+icon(item?'edit':'add')+(item?'Edit photo':'Add photo')+'</span>';
   if(item) slot.prepend(resizePhoto(item.result,500));
   slot.onclick=()=>{selected=i; if(item)edit(i,item,false); else pick(i);};
   slot.ondragover=e=>{e.preventDefault();slot.classList.add('over');};
   slot.ondragleave=()=>slot.classList.remove('over');
   slot.ondrop=e=>{e.preventDefault();slot.classList.remove('over');if(!busy&&e.dataTransfer.files[0]) addPhoto(e.dataTransfer.files[0],i);};
   $('slots').append(slot);
 });
 for(const n of [0,1]){
   const button=document.createElement('button'); button.className='page-button';
   button.append(pageView(items,n,'mini'));
   button.insertAdjacentHTML('beforeend','<span>Page '+(n+1)+'</span>');
   button.setAttribute('aria-label','Preview page '+(n+1));
   button.onclick=()=>zoom(n);
   $('mini').append(button);
   if(count===4) $('printout').append(pageView(items,n,'print'));
 }
 $('reset').disabled=count===0;
}
function zoom(n){
 previewPage=n; $('pageTitle').textContent='Page '+(n+1)+' of 2';
 $('other').textContent='View page '+(2-n);
 $('zoom').replaceChildren(pageView(items,n,'large'));
 show('large');
}
$('large').onclose=()=>$('zoom').replaceChildren();
$('other').onclick=()=>zoom(1-previewPage);
function ready(){
 const i=items.indexOf(null);
 if(i<0)return true;
 message('Add the remaining photos','Please add '+names[i]+' to complete both pages.','Add photo',()=>pick(i));return false;
}
$('download').onclick=()=>{
 if(!ready())return;
 try{downloadPDF(items);}catch{message('Couldn’t create PDF','Try Print and choose Save as PDF, or use smaller photos.');}
};
$('print').onclick=()=>{if(ready())window.print();};
function clearAll(){
 clearTimeout(toastTimer); $('notice').hidden=true;
 discardDraft();
 for(const item of items){free(item?.original);free(item?.result);}
 items.fill(null); $('zoom').replaceChildren(); stopOCR(); render();
}
$('reset').onclick=()=>message('Start next driver?','This clears all four photos from this page.','Clear photos',()=>{clearAll(); window.scrollTo(0,0); $('slots').firstChild.focus({preventScroll:true});});
function pick(i){
 selected=i; $('pickTitle').textContent=names[i];
 $('picker').classList.remove('live');
 $('feed').hidden=$('snap').hidden=true;
 show('picker');
}
function stopCamera(){
 pickSession++;
 cameraStream?.getTracks().forEach(t=>t.stop()); cameraStream=null; $('feed').srcObject=null;
}
$('picker').onclose=stopCamera;
$('camera').onclick=async()=>{
 if(/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)||!navigator.mediaDevices?.getUserMedia){
   $('capture').click();return;
 }
 const token=++pickSession;
 try{
   const stream=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:2560},height:{ideal:1920},facingMode:{ideal:'environment'}}});
   if(token!==pickSession||!$('picker').open){stream.getTracks().forEach(t=>t.stop());return;}
   cameraStream=stream; $('feed').srcObject=stream; $('picker').classList.add('live');
   $('feed').hidden=$('snap').hidden=false;
 }catch{if(token===pickSession)message('Camera unavailable','Allow camera access, or choose a photo from your files.');}
};
$('snap').onclick=()=>{
 const v=$('feed'); if(!v.videoWidth)return;
 const snap=makeCanvas(v.videoWidth,v.videoHeight);
 snap.getContext('2d').drawImage(v,0,0);
 $('picker').close(); addPhoto(snap,selected);
};
$('photos').onclick=()=>$('library').click();
$('files').onclick=()=>$('browse').click();
for(const id of ['capture','library','browse']){
 $(id).onchange=e=>{
   const f=e.target.files[0]; e.target.value='';
   if(!f||busy)return;
   $('picker').close();addPhoto(f,selected);
 };
}
const scripts=new Map();
function loadScript(filename){
 if(!scripts.has(filename))scripts.set(filename,new Promise((resolve,reject)=>{
   const tag=document.createElement('script');
   tag.src='vendor/'+filename;tag.onload=()=>resolve();tag.onerror=()=>{scripts.delete(filename);reject(new Error('Library unavailable'));};
   document.head.append(tag);
 }));
 return scripts.get(filename);
}
async function decode(file,maxSide){
 if(file instanceof HTMLCanvasElement){
   const image=resizePhoto(file,maxSide);free(file);return image;
 }
 const img=new Image();
 async function read(blob){
   const url=URL.createObjectURL(blob);
   try{img.src=url;await img.decode();}finally{URL.revokeObjectURL(url);}
 }
 try{await read(file);}
 catch{
   const sig=String.fromCharCode(...new Uint8Array(await file.slice(0,32).arrayBuffer()));
   if(!/heic|heif/i.test(file.type+file.name)&&!sig.includes('ftyp'))throw new Error('Format');
   await loadScript('heic-to.js');
   await read(await timeout(HeicTo({blob:file,type:'image/jpeg',quality:.98}),30000));
 }
 const scale=Math.min(1,maxSide/Math.max(img.naturalWidth,img.naturalHeight));
 const c=makeCanvas(img.naturalWidth*scale,img.naturalHeight*scale);
 const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);
 ctx.imageSmoothingQuality='high';ctx.drawImage(img,0,0,c.width,c.height);img.removeAttribute('src');
 return c;
}
async function addPhoto(file,i){
 if(busy)return;
 selected=i; busy=true;
 const slot=$('slots').children[i];
 slot.setAttribute('aria-live','polite');
 slot.innerHTML='<span class="spinner"></span><span class="name">'+names[i]+'</span><span id="status">Opening photo…</span>';
 slot.setAttribute('aria-busy','true');
 document.querySelectorAll('.slot,.actions button,.page-button').forEach(b=>b.disabled=true);
 let original;
 try{
   original=await decode(file,i===3?3100:2200);
   if(Math.min(original.width,original.height)<48)throw new Error('Too small');
   $('status').textContent='Finding corners…';
   const item=await scan(original,i);
   edit(i,item,true);
 }catch{
   free(original);
   message('Couldn’t open this photo','Try a clear JPG, PNG or HEIC photo. For a very large photo, try a smaller copy.');
 }finally{
   busy=false;
   $('download').disabled=$('print').disabled=false;
   render();
 }
}
render();
