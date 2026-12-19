import {adapterRecord} from './adapter.js';

export const studies={
 horse:{name:'Ivory Horse',brief:'Frame the ivory horse in a tight three-quarter turn. Let a warm highlight meet broad indigo shadows. Leave traces of dry brush on linen and a single copper accent. Suggest strength held in reserve.',keep:'Keep the turned head, ivory planes and sharply defined eye. Preserve the handmade surface.'},
 form:{name:'Fragments & Form',brief:'Direct a fashion portrait around a sculptural silhouette. Reveal the weight of layered fabric with raking light. Use negative space to hold a tension between fragility and structure.',keep:'Keep the garment silhouette, textile construction and placement of embellishments intact.'},
 custom:{name:'My own study',brief:'',keep:''}
};
export const practice={name:'Practice · Gesture',brief:'Translate the horse’s energy into a different subject. Look for a decisive gesture and a restrained use of red.',keep:'Carry over the contrast of light and dark and the sense of suspended motion.'};
export const axes=[
 ['Composition','How well do the framing and balance direct your eye?','Choose examples with a similar crop and intentional negative space. Set aside competing compositions.'],
 ['Color','How closely do the color relationships match your intention?','Group examples by warm and cool relationships. Remove any accidental color casts.'],
 ['Lighting','Does light carve out the forms as you intended?','Try a collection with one clear light direction and consistent shadow shapes.'],
 ['Texture','Can you feel the surface or the construction of the material?','Include sharp details alongside whole works. Set aside smoothed or heavily compressed copies.'],
 ['Symbolism','Do the objects and gestures carry the meaning you wanted?','Choose works where the motif has a clear role. Describe that role in the next brief.'],
 ['Emotional intent','Does it evoke the feeling you set out to convey?','Pair the emotion with one visible cue, such as a guarded pose or an empty horizon.'],
 ['Signature','Does this feel consistent with your artistic voice across subjects?','Compare different subjects with the same handling of light and edges. Keep the strongest examples of that handling.'],
 ['Originality','Is there a fresh interpretation beyond repeating the reference?','Remove near-duplicates and try a subject outside the training collection.'],
 ['Brief','How fully does the image follow the creative direction?','Reduce the brief to a subject, a gesture and one material. Test it again before changing your collection.'],
 ['Protected details','How faithfully are your must-keep details preserved?','Name each missing detail in the brief. Add clear, unobstructed examples of it and check the next pair before using it.']
];
const ratings=a=>Array.isArray(a)&&a.length===axes.length&&Array.from(a).every(n=>Number.isInteger(n)&&n>=1&&n<=5);
export function score(a){
 if(!ratings(a))throw Error('Complete every rating first.');
 return Math.round(a.reduce((sum,n)=>sum+n-1,0)*25/a.length);
}
export function advice(a){
 score(a);
 const i=a.at(-1)<4?axes.length-1:a.indexOf(Math.min(...a));
 if(a[i]>=4)return 'Try a different seed and a new subject before drawing conclusions about consistency.';
 return axes[i][0]+' · '+axes[i][2];
}
export function requests(adapter,prompt,seed,strength){
 const model=adapterRecord(adapter);
 if(model?.state!=='ready'||!Number.isInteger(strength)||strength<10||strength>100||
    !Number.isInteger(seed)||seed<1||seed>2147483647||!prompt.trim()||prompt.length>6800)
  throw Error('Check the active model, strength, seed and brief.');
 const base={paid:true,aspect:'study',prompt,seed,validation:true};
 return [{...base,action:'baseline'},{...base,action:'generate',path:model.path,strength}];
}

// Only a small, typed scorecard can leave the review. Never persist the setup or image URLs.
const tag=s=>typeof s==='string'&&/^[a-f0-9]{32}$/.test(s);
export function cards(rows){
 const out=[],seen=new Set();
 if(!Array.isArray(rows))return out;
 for(const row of rows){
  if(!row||!ratings(row.standard)||!ratings(row.personal))continue;
  const {study,source,version,choice,at,control,pair,standard,personal,seed,strength}=row;
  if(typeof study!=='string'||!Object.hasOwn(studies,study)||!['files','flux'].includes(source)||
     !['standard','personal','tie'].includes(choice)||!Number.isSafeInteger(at)||at<=0||at>8640000000000000||
     !tag(control)||!tag(pair)||seen.has(pair)||!Number.isInteger(seed)||seed<1||seed>2147483647||
     !(source==='files'?Number.isInteger(version)&&version>=1&&version<=9999&&strength===0:
       tag(version)&&Number.isInteger(strength)&&strength>=10&&strength<=100))continue;
  out.push({study,source,version,choice,at,control,pair,standard:[...standard],personal:[...personal],seed,strength});
  seen.add(pair);
 }
 return out;
}
export function trend(record,older){
 const previous=older.find(x=>x.study===record.study&&x.source===record.source&&x.control===record.control&&
  x.seed===record.seed&&x.strength===record.strength&&x.pair!==record.pair);
 if(!previous)return null;
 return {previous,change:score(record.personal)-score(previous.personal)};
}
export async function fingerprint(value){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value)));
 return Array.from(new Uint8Array(bytes,0,16),b=>b.toString(16).padStart(2,'0')).join('');
}
