// Percentages are shared by the overlay and the canvas, including legacy 40% selections.
export function region(point){
 if(!point)return null;
 const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
 const size=clamp(Math.round(point.size??40),10,90);
 const center=v=>clamp(Math.round(v),size/2,100-size/2);
 return {x:center(point.x),y:center(point.y),size};
}

export function changeMedium(study,next){
 const drafts=study.mediumDrafts??={};
 drafts[study.medium]=study.draft;
 study.medium=next;
 study.draft=drafts[next]||'';
 delete drafts[next];
 study.idea='';study.ideas=[];study.version=0;
}
