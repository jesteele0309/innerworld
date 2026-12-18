// Interface preferences belong to this browser, outside the artist profile.
const storageKey='innerworld.comfort.1';
export const switches=['simple','focus','contrast','motion','keys'];
export function preferences(raw){
 const next={mode:raw?.mode==='guided'?'guided':'independent',
  size:['normal','large','larger'].includes(raw?.size)?raw.size:'normal'};
 for(const key of switches)next[key]=raw?.[key]===true;
 return next;
}
export function readComfort(){
 try{return preferences(JSON.parse(localStorage.getItem(storageKey)))}
 catch{return preferences()}
}
export function saveComfort(value){
 try{localStorage.setItem(storageKey,JSON.stringify(preferences(value)));return true}
 catch{return false}
}
export function guidance({editing,attached,ready,protectedDetails,local}){
 if(editing){
  if(!protectedDetails)return ['Keep one detail','Name something you want to keep, such as the light on a face.','Choose what stays','protect'];
  if(!ready)return ['Try one change','Describe one adjustment. Your protected details will go with the edit.','Write a change','write'];
  return ['Check your edit','Review what will change and what you want to keep before applying the edit.','Review edit','brief'];
 }
 if(local)return ready?
  ['Explore four studies','Paint studies creates four abstract compositions on this device.','Go to Paint studies','ready']:
  ['Set a mood','Use a few words to set the rhythm of a local study.','Write a feeling','write'];
 if(ready)return ['Review your idea','Check your words and visual direction before creating an image.','Review brief','brief'];
 if(attached)return ['Connect your references','Choose what each image contributes, then describe the subject in a few words.','Review image roles','roles'];
 return ['Begin with a detail','A color, a subject or a feeling is enough. You can also build a brief from pictures.','Choose visually','visual'];
}
