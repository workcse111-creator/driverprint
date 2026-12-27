'use strict';
const paths = {
 shield:'M12 2 3.8 5.4v5.4c0 5 3.2 8.7 8.2 11.2 5-2.5 8.2-6.2 8.2-11.2V5.4z M8.7 11.9l2.2 2.2 4.7-5',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M9 9a3 3 0 1 1 4.6 2.5Q12 12.5 12 14 M12 17h.02',
 add:'M5 12h14M12 5v14',
 download:'M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4',
 printer:'M6 8V3h12v5 M6 17H4q-2 0-2-2v-5q0-2 2-2h16q2 0 2 2v5q0 2-2 2h-2M6 14h12v7H6zM18 11h.1',
 duplex:'M7 3h9l4 4v12H7zM16 3v5h4M4 7v15h12M10.5 11.5h6m-6 3.5h4',
 reset:'M3 5v6h6M3.3 11a9 9 0 1 1 2 6',
 close:'M6 6l12 12M18 6 6 18',
 rotate:'M20 3v6h-6m5.8-.5A8.7 8.7 0 1 0 20 15',
 crop:'M6 2v14q0 2 2 2h14M2 6h14q2 0 2 2v14',
 image:'M3 5q0-2 2-2h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2zM4 18l5-5 3 3 5-6 4 4M10 8a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
 camera:'M3 7h4l2-3h6l2 3h3q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 2-2M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
 folder:'M2 6q0-2 2-2h5l3 3h8q2 0 2 2v9q0 2-2 2H4q-2 0-2-2zM3 10h18',
 edit:'M4 16 17 3q1-1 2 0l2 2q1 1 0 2L8 20l-5 1zM15 5l4 4',
 check:'M4 12l5 5L20 6',
 expand:'M4 9V4h5M15 4h5v5M4 15v5h5M15 20h5v-5',
 trash:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7'
};
function icon(name){
 return '<svg aria-hidden="true" class="icon" viewBox="0 0 24 24"><path d="'+paths[name]+'"/></svg>';
}
document.querySelectorAll('[data-icon]').forEach(node=>node.outerHTML=icon(node.dataset.icon));

// Original document illustrations. Colours carry through to the empty print preview.
function illustration(i){
 const [ink,mid,light,base]=[
 ['#3265bb','#649cee','#accfff','#e2efff'],
 ['#138475','#42ba9d','#93e5cd','#dbf9ef'],
 ['#7552c5','#9c7dea','#c6afff','#efe7ff'],
 ['#dc792f','#f8a243','#ffd28e','#fff3d9']
 ][i];
 const detail=[
 '<rect x="24" y="32" width="25" height="28" rx="4" fill="'+light+'"/><circle cx="36.5" cy="41" r="5.2"/><path d="M27.5 56c0-11 18-11 18 0Z"/><path d="M56 36h27M56 44h21M56 52h13" stroke-width="3.5" stroke-linecap="round" stroke="'+mid+'"/><path d="M69 62q7-9 6-3t4 0 8 1" fill="none" stroke="currentColor" stroke-width="1.6"/>',
 '<path d="M17 27h76v11H17z"/><rect x="24" y="43" width="60" height="6" rx="1" fill="white"/><path d="M26 54h19M26 60h12" stroke="'+mid+'" stroke-linecap="round" stroke-width="3"/>'+[0,4,7,9,13,15,19,22,26,30,32].map((v,j)=>'<rect x="'+(52+v)+'" y="53" width="'+(j%3===0?2.5:1.15)+'" height="10"/>').join(''),
 '<path d="M25 45l4-4 4-10q1-2 4-2h14q3 0 4 2l4 10 4 4v12H25z"/><path d="M32 41l3-8h18l3 8z" fill="white"/><rect x="28" y="54" width="6" height="7" rx="2"/><rect x="54" y="54" width="6" height="7" rx="2"/><path d="M30 48h5m18 0h5" stroke="white" stroke-width="3.2" stroke-linecap="round"/><path d="M70 35h14M70 43h11M70 51h13" stroke="'+mid+'" stroke-width="3.5" stroke-linecap="round"/>',
 '<path d="M37 10h30l14 14v49q0 4-4 4H37q-4 0-4-4V14q0-4 4-4" fill="url(#art3)" stroke="'+mid+'" stroke-width="1.3"/><path d="M67 10v10q0 4 4 4h10" fill="'+mid+'"/><path d="M43 25h14M43 34h27M43 41h27M43 48h18" stroke="'+mid+'" stroke-width="3.6" stroke-linecap="round"/><path d="M42 64q14-23 8-5t5 0q-2 10 5 3t8 0" stroke="currentColor" stroke-width="1.8" fill="none"/><g transform="rotate(28 77 54)"><rect x="74" y="30" width="8" height="36" rx="2"/><path d="M74 66l4 9 4-9" fill="'+mid+'"/><path d="M74 37h8" stroke="white" stroke-width="2"/></g>'
 ][i];
 return `<svg class="art" aria-hidden="true" viewBox="0 0 112 88">
 <defs><linearGradient id="art${i}" x2=".45" y2="1"><stop stop-color="${base}"/><stop offset="1" stop-color="${light}"/></linearGradient></defs>
 <ellipse cx="56" cy="76" rx="38" ry="4" fill="${ink}" opacity=".08"/>
 <path d="M10 20q5 0 5-6 0 6 5 6-5 0-5 6 0-6-5-6M94 63q5 0 5-6 0 6 5 6-5 0-5 6 0-6-5-6" fill="${mid}"/>
 <circle cx="94" cy="14" r="2.3" fill="${light}"/><circle cx="9" cy="59" r="2.4" fill="${light}"/>
 <g transform="rotate(${[-7,7,-6,7][i]} 55 44)" fill="currentColor" color="${ink}">
 ${i===3?'':'<rect x="17" y="21" width="76" height="49" rx="6" fill="url(#art'+i+')" stroke="'+mid+'" stroke-width="1.5"/>'}
 ${i===0?'<path d="M17 28q0-7 7-7h62q7 0 7 7" fill="'+mid+'"/>':''}
 ${detail}</g></svg>`;
}
