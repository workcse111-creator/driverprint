'use strict';
// All points are in source pixel coordinates, clockwise. Keep the uncropped source for edits.
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const cross=(a,b,c)=>(b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x);
const edges=q=>q.map((p,i)=>distance(p,q[(i+1)%4]));
const bounds=c=>[{x:0,y:0},{x:c.width-1,y:0},{x:c.width-1,y:c.height-1},{x:0,y:c.height-1}];
function ordered(q){
 const x=q.reduce((s,p)=>s+p.x,0)/4, y=q.reduce((s,p)=>s+p.y,0)/4;
 q.sort((a,b)=>Math.atan2(a.y-y,a.x-x)-Math.atan2(b.y-y,b.x-x));
 let first=0;
 q.forEach((p,i)=>{if(p.x+p.y<q[first].x+q[first].y)first=i;});
 return q.slice(first).concat(q.slice(0,first));
}
function dimensions(q){
 const [a,b,c,d]=edges(q);
 return [(a+c)/2+1,(b+d)/2+1];
}
function validQuad(q){
 return q.every((p,i)=>distance(p,q[(i+1)%4])>=8 && cross(p,q[(i+1)%4],q[(i+2)%4])>40);
}
function timeout(promise,ms){
 let timer;
 return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('Timeout')),ms);})]).finally(()=>clearTimeout(timer));
}
let cvReady=false;
async function loadCV(){
 if(cvReady)return;
 await loadScript('opencv.js');
 if(!window.cv.Mat)await new Promise(resolve=>window.cv.then(()=>resolve()));
 cvReady=true;
}
function detect(original,card){
 const small=resizePhoto(original,1000), w=small.width,h=small.height;
 const mats=[],keep=m=>{mats.push(m);return m;};
 let best=null;
 try{
   const src=keep(cv.imread(small)),gray=keep(new cv.Mat()),mask=keep(new cv.Mat());
   const kernel=keep(cv.Mat.ones(5,5,cv.CV_8U));
   cv.cvtColor(src,gray,cv.COLOR_RGBA2GRAY);
   cv.GaussianBlur(gray,gray,new cv.Size(5,5),0);
   // Edges catch coloured cards. Both Otsu polarities also find faint paper boundaries.
   for(let pass=0;pass<4;pass++){
     if(pass===0||pass===3)cv.Canny(gray,mask,pass===0?42:12,pass===0?125:45);
     else cv.threshold(gray,mask,0,255,(pass===1?cv.THRESH_BINARY:cv.THRESH_BINARY_INV)|cv.THRESH_OTSU);
     cv.morphologyEx(mask,mask,cv.MORPH_CLOSE,kernel);
     const contours=keep(new cv.MatVector()),hierarchy=keep(new cv.Mat());
     cv.findContours(mask,contours,hierarchy,cv.RETR_LIST,cv.CHAIN_APPROX_SIMPLE);
     for(let i=0;i<contours.size();i++){
       const cnt=contours.get(i),poly=new cv.Mat();
       try{
         const area=Math.abs(cv.contourArea(cnt)), fill=area/(w*h);
         if(fill<.09||fill>.985)continue;
         const perimeter=cv.arcLength(cnt,true);
         for(const epsilon of [.012,.021,.035,.049]){
           cv.approxPolyDP(cnt,poly,perimeter*epsilon,true);
           if(poly.rows!==4||!cv.isContourConvex(poly))continue;
           const q=ordered(Array.from({length:4},(_,k)=>({x:poly.data32S[k*2],y:poly.data32S[k*2+1]})));
           const sides=edges(q),[width,height]=dimensions(q);
           const ratio=Math.max(width,height)/Math.min(width,height);
           if(Math.min(...sides)<Math.min(w,h)*.13||ratio>3.25)break;
           const sinMin=Math.min(...q.map((p,k)=>cross(p,q[(k+1)%4],q[(k+2)%4])/(sides[k]*sides[(k+1)%4])));
           const border=q.filter(p=>p.x<2||p.y<2||p.x>=w-2||p.y>=h-2).length;
           if(sinMin<.5||border>=3)break;
           const match=Math.exp(-Math.abs(Math.log(ratio/(card?85.6/54:Math.SQRT2))));
           const score=.56*Math.sqrt(fill)+.22*match+.22*sinMin-.055*border;
           if(!best||score>best.score)best={score,q,weak:fill<.2||sinMin<.8||match<.72||border>0};
           break;
         }
       }finally{cnt.delete();poly.delete();}
     }
   }
   if(!best)return null;
   // Include a tiny safety margin around the estimated boundary, especially on paper.
   const cx=best.q.reduce((s,p)=>s+p.x/4,0),cy=best.q.reduce((s,p)=>s+p.y/4,0);
   const pad=card ? .003 : .009;
   return {weak:best.weak,q:best.q.map(p=>({
     x:Math.min(original.width-1,Math.max(0,(p.x+(p.x-cx)*pad)*(original.width-1)/(w-1))),
     y:Math.min(original.height-1,Math.max(0,(p.y+(p.y-cy)*pad)*(original.height-1)/(h-1)))
   }))};
 }finally{mats.reverse().forEach(m=>m.delete());free(small);}
}
// Inverse homography fallback for devices where WebAssembly is unavailable.
function sampleQuad(source,q,w,h){
 const [a,b,c,d]=q;
 const dx=b.x-c.x,dy=b.y-c.y,ex=d.x-c.x,ey=d.y-c.y;
 const sx=a.x-b.x+c.x-d.x,sy=a.y-b.y+c.y-d.y;
 const det=dx*ey-ex*dy, g=(sx*ey-ex*sy)/det,k=(dx*sy-sx*dy)/det;
 const ax=b.x*(1+g)-a.x,ay=b.y*(1+g)-a.y,bx=d.x*(1+k)-a.x,by=d.y*(1+k)-a.y;
 const out=makeCanvas(w,h),ctx=out.getContext('2d');
 const input=source.getContext('2d').getImageData(0,0,source.width,source.height).data;
 const image=ctx.createImageData(w,h);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const u=i/(w-1),v=j/(h-1),f=1/(1+g*u+k*v);
   const x=Math.round((ax*u+bx*v+a.x)*f),y=Math.round((ay*u+by*v+a.y)*f);
   const src=4*(source.width*y+x),dst=4*(j*w+i);
   for(let l=0;l<4;l++)image.data[dst+l]=input[src+l];
 }
 ctx.putImageData(image,0,0);
 return out;
}
function rectify(original,q,turns,card,limit){
 let [w,h]=dimensions(q);
 const scale=Math.min(1,(limit||(card?1600:3100))/Math.max(w,h));
 w=Math.max(2,Math.round(w*scale));h=Math.max(2,Math.round(h*scale));
 let result;
 if(cvReady){
   const mats=[],keep=m=>{mats.push(m);return m;};
   try{
     const src=keep(cv.imread(original)),dst=keep(new cv.Mat());
     const from=keep(cv.matFromArray(4,1,cv.CV_32FC2,q.flatMap(p=>[p.x,p.y])));
     const to=keep(cv.matFromArray(4,1,cv.CV_32FC2,[0,0,w-1,0,w-1,h-1,0,h-1]));
     const matrix=keep(cv.getPerspectiveTransform(from,to));
     cv.warpPerspective(src,dst,matrix,new cv.Size(w,h),cv.INTER_LINEAR,cv.BORDER_REPLICATE);
     result=makeCanvas(w,h);cv.imshow(result,dst);
   }catch{free(result);result=null;}
   finally{mats.reverse().forEach(m=>m.delete());}
 }
 if(!result)result=sampleQuad(original,q,w,h);
 if(!turns)return result;
 const turned=rotated(result,turns);free(result);return turned;
}
let workerPromise;
function stopOCR(){
 workerPromise?.then(w=>w.terminate()).catch(()=>{});
 workerPromise=null;
}
async function readOrientation(crop,initial,card){
 await loadScript('tesseract.min.js');
 const local=path=>new URL('vendor/'+path,location.href).href;
 workerPromise??=Tesseract.createWorker('eng',1,{
   workerPath:local('worker.min.js'),workerBlobURL:false,corePath:local('tesseract-core-lstm.wasm.js'),
   langPath:local(''),cacheMethod:'none',logger:()=>{},errorHandler:()=>{}
 });
 const worker=await workerPromise;
 await worker.setParameters({tessedit_pageseg_mode:'11',user_defined_dpi:'200'});
 async function score(turns){
   const candidate=rotated(crop,turns);
   try{
     const {data}=await worker.recognize(candidate,{}, {text:true,tsv:true});
     let points=0;
     for(const line of (data.tsv||'').split('\n')){
       const cols=line.split('\t');
       const word=(cols[11]||'').replace(/[^a-zA-Z]/g,'');
       if(word.length>=3&&+cols[10]>48)points+=Math.min(10,word.length)*(+cols[10]-40)/60;
     }
     return {turns,points};
   }finally{free(candidate);}
 }
 const scores=[await score(initial)];
 if(scores[0].points>=28)return {turns:initial,weak:false};
 scores.push(await score((initial+2)%4));
 if(!card&&Math.max(...scores.map(s=>s.points))<8){
   scores.push(await score((initial+1)%4),await score((initial+3)%4));
 }
 scores.sort((a,b)=>b.points-a.points);
 if(scores[0].points<4||scores[0].points<scores[1].points*1.22)return {turns:initial,weak:true};
 return {turns:scores[0].turns,weak:false};
}
async function scan(original,i){
 const card=i!==3;
 let found;
 try{await timeout(loadCV(),18000);found=detect(original,card);}catch{/* Full frame remains editable. */}
 const q=found?.q||bounds(original),[w,h]=dimensions(q);
 const initial=card?(h>w?1:0):(w>h?1:0);
 let orientation={turns:initial,weak:true};
 $('status').textContent='Checking rotation…';
 const sample=rectify(original,q,0,card,card?880:1100);
 try{orientation=await timeout(readOrientation(sample,initial,card),12000);}
 catch{stopOCR();}
 finally{free(sample);}
 const turns=orientation.turns;
 return {original,q,turns,weak:!found||found.weak,unsure:orientation.weak};
}
