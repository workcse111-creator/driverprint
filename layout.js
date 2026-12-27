'use strict';
const A4 = {width:210, height:297};
const cardWidth = 85.6, cardHeight = 54, gap = 8;
const leftMargin = (A4.width - 2 * cardWidth - gap) / 2;
const topMargin = 12;

// Single source of truth in millimetres for preview, jsPDF and browser print.
function placement(i, canvas){
 if(i<3) return {x:leftMargin+(i===1?cardWidth+gap:0),
   y:topMargin+(i===2?cardHeight+gap:0), w:cardWidth, h:cardHeight};
 const w=canvas?.width || 190, h=canvas?.height || 277;
 const scale=Math.min(190/w,277/h);
 return {x:(210-w*scale)/2, y:(297-h*scale)/2, w:w*scale, h:h*scale};
}
function makeCanvas(w,h){
 const c=document.createElement('canvas');
 c.width=Math.max(1,Math.round(w)); c.height=Math.max(1,Math.round(h));
 return c;
}
function resizePhoto(source,maxSide){
 const scale=Math.min(1,maxSide/Math.max(source.width,source.height));
 const c=makeCanvas(source.width*scale,source.height*scale), ctx=c.getContext('2d');
 ctx.fillStyle='white'; ctx.fillRect(0,0,c.width,c.height);
 ctx.imageSmoothingQuality='high'; ctx.drawImage(source,0,0,c.width,c.height);
 return c;
}
function free(c){ if(c){c.width=0;c.height=0;} }
function rotated(source,turns){
 const odd=turns%2;
 const c=makeCanvas(odd?source.height:source.width,odd?source.width:source.height);
 const ctx=c.getContext('2d');
 ctx.translate(c.width/2,c.height/2);
 ctx.rotate(turns*Math.PI/2);
 ctx.drawImage(source,-source.width/2,-source.height/2);
 return c;
}
function pageView(items,page,mode){
 const sheet=document.createElement('div'); sheet.className='sheet';
 for(const i of page===0?[0,1,2]:[3]){
   const source=items[i]?.result;
   const {x,y,w,h}=placement(i,source);
   if(!source && mode==='print') continue;
   const node=source ? (mode==='print'?source:resizePhoto(source,mode==='mini'?320:1350)) : document.createElement('div');
   if(!source)node.className='ghost g'+i;
   Object.assign(node.style,{left:x/210*100+'%',top:y/297*100+'%',width:w/210*100+'%',height:h/297*100+'%'});
   sheet.append(node);
 }
 return sheet;
}
function downloadPDF(items){
 const pdf=new window.jspdf.jsPDF({unit:'mm',format:'a4',orientation:'portrait',precision:8});
 pdf.setProperties({title:'Driver documents'});
 items.forEach(({result},i)=>{
   if(i===3)pdf.addPage('a4','portrait');
   const {x,y,w,h}=placement(i,result);
   pdf.addImage(result.toDataURL('image/jpeg',.96),'JPEG',x,y,w,h,'document'+i);
 });
 pdf.save('Driver-documents.pdf');
}
