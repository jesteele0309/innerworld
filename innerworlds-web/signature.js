// The artist chooses the reading. These examples never classify an upload.
export const studies=[
 {pair:[2,11],question:'What draws you to these two?',choices:['light','motion','red']},
 {pair:[5,0],question:'Where does your eye slow down?',choices:['edge','space','mark']},
 {pair:[9,8],question:'What makes the space feel so big?',choices:['space','scale','light']},
 {pair:[3,11],question:'What do you want to leave unseen?',choices:['motion','edge','scale']}
];
export const details={
 light:['Light coming through','Translucency','light','Light passes through thin material and reveals its structure.','Backlight a thin surface so its fibers glow, with one dark fold for contrast.','Change the color. Does the glow still draw you in?'],
 motion:['The movement','Gesture','composition','A sweeping line or a repeated curve suggests where the subject has been.','Carry one long sweeping curve through the frame. Let its trailing edge dissolve.','Try the same movement with a still subject.'],
 red:['The red','Color emphasis','palette','A concentrated color directs attention before the subject becomes clear.','Keep one area of saturated vermilion against a restrained, cooler ground.','Would a small red accent work as well as a field of red?'],
 edge:['A broken edge','Edge variation','texture','The outline shifts from precise to irregular as your eye follows it.','Contrast a clean contour with an irregular torn edge and exposed fibers.','Keep the shape. Change only its boundary.'],
 space:['The open area','Negative space','composition','The shape around a subject carries as much weight as the subject itself.','Leave a broad interval of quiet color beside a single off-center form.','Reverse the area you fill and the area you leave open.'],
 mark:['The surface','Drybrush','texture','Broken strokes reveal the grain underneath. A brush with very little paint can produce this effect.','Drag a nearly dry brush over a textured ground, letting the paper show through.','Try the same stroke with a fully loaded brush.'],
 scale:['The proportions','Relative scale','composition','One small form can make its surroundings seem immense.','Set a very small, sharply defined form against an expansive field.','Enlarge the small form until the feeling changes.']
};
const materials={
 'Painting':['a painting on rough paper','Make two small studies with the same two pigments.'],
 'Photography':['an editorial photograph','Frame the same object twice near a window.'],
 'Collage':['a hand-cut paper collage','Lay a translucent scrap and an opaque shape on a page.'],
 'Fashion':['a garment study','Drape a light fabric over a structured seam or the back of a chair.'],
 'Spatial design':['an interior study','Arrange a paper screen and a dark object on a table. Move your viewpoint.']
};
const tests={
 light:['Use a transparent wash over a pencil line, then cover another line with opaque paint.','Hold fabric between the lens and the window. Move it against the wall for the second frame.','Move the thin scrap across the darker shape. Let the shape show through.','Place a light behind the fold. Try a second layer.','Shine a lamp through the screen and compare with light from the front.'],
 motion:['Follow the arc of your arm in one stroke. Repeat with a series of short marks.','Follow a moving hand with the camera, then hold the camera still.','Tear one continuous curve and arrange its offcuts along the same arc.','Turn the cloth and capture it at rest and in motion.','Let a curved path guide the eye to the object. Reverse its direction.'],
 red:['Place one red mark in a muted field. Double its size.','Move a red object between warm and cool surroundings.','Try a red sliver and then the whole sheet.','Test a red seam against a red panel.','Move a single red accent from the entrance to the far side.'],
 edge:['Paint one edge wet and one dry.','Focus on the near edge, then the far edge.','Cut one edge. Tear the opposite side.','Compare a raw edge with a turned hem.','Compare a crisp partition with a perforated one.'],
 space:['Leave two thirds of the ground untouched.','Move the subject to one corner.','Slide one shape just outside the frame.','Leave an interval between two overlapping layers.','Move the screen to open one large interval.'],
 mark:['Skim the paper with a dry brush, then a loaded one.','Rake light across a rough surface to bring out its grain.','Rub a soft pencil across the paper over a textured surface.','Light the weave from the side, then from the front.','Cast a grazing light across the screen to reveal its texture.'],
 scale:['Change the size of a single dot against the same field.','Frame a small object against a broad wall.','Halve the size of the smallest shape.','Try a narrow trim and an oversized fold.','Compare the same space with two differently sized objects.']
};
export function freshStudy(index=0){
 return {index,pair:[...studies[index].pair],choice:'',words:'',medium:'Painting',step:0,version:0,draft:'',points:[null,null],attach:false};
}
export function describe(s){
 const d=details[s.choice],m=materials[s.medium],i=Object.keys(materials).indexOf(s.medium);
 const name=s.words.trim()||d?.[1]||'';
 if(!name||!m)return null;
 const core=d?d[4]:'Explore '+name+'.';
 const focus=s.words.trim()&&d?' '+s.words.trim()+'.':'';
 const test=d?tests[s.choice][i]:'Try “'+name+'” once, then make its opposite.';
 const alternatives=['',' Move closer until the subject becomes almost abstract.',' Use a surprising viewpoint and simplify the background.'];
 return {name,role:d?.[2]||'visual language',term:d?.[1]||name,exercise:m[1]+' '+test,
  prompt:'Create '+m[0]+'. '+core+focus+alternatives[s.version%3],
  question:d?.[5]||'Which attempt feels more like your own work?'};
}
export function remember(list,study,id){
 const info=describe(study);
 if(!info)return list;
 const card={...structuredClone(study),id,step:2};
 return [card,...list.filter(c=>c.id!==id)];
}
export function sigTaste(cards=[]){
 return [...new Set(cards.filter(c=>c.influence).map(c=>describe(c)?.name).filter(Boolean))].slice(0,4);
}
const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const btn=(key,label,css='soft',attrs='')=>`<button class="${css}" type="button" data-sig="${key}" ${attrs}>${esc(label)}</button>`;
export function signature({root,data,art,save,readImage,send,request,personal,editing}){
 let s=data.signature??=freshStudy(),pending=null;
 const cards=data.vocabulary??=[];
 const set=state=>{s=data.signature=state;save();draw(true)};
 const get=i=>typeof i==='number'?art[i]:i;
 const q=sel=>root.querySelector(sel);
 const info=()=>describe(s);
 function sources(){
  return s.pair.map((id,i)=>{
   const a=get(id),p=s.points[i];
   return `<figure><button class="sig-art" data-sig="point:${i}" aria-label="Mark a detail on ${esc(a.title)}" aria-pressed="${!!p}">
    <img alt="${esc(a.desc)}" src="${esc(a.image)}">${p?`<i style="left:${p.x}%;top:${p.y}%"></i>`:''}</button>
    <figcaption>${esc(a.title)}</figcaption>
    ${s.step===0?`<select aria-label="Reference ${i+1}" data-source="${i}">${typeof id!=='number'?'<option value="">Your image</option>':''}${art.map(a=>`<option value="${a.i}" ${a.i===id?'selected':''}>${esc(a.title)}</option>`).join('')}</select>
    ${btn('upload:'+i,'Upload','plain')}<input hidden type="file" accept="image/jpeg,image/png,image/webp" id="sig-file-${i}">`:''}
    ${p?btn('clear:'+i,'Clear detail','plain'):''}</figure>`
  }).join('');
 }
 function draw(focus=false){
  pending?.abort();pending=null;
  const u=info(),step=s.step,st=studies[s.index],d=details[s.choice];
  const opts=[...new Set([...st.choices,...Object.keys(details)])];
  const choice=k=>btn('choose:'+k,details[k][0],'soft',`aria-pressed="${k===s.choice}"`);
  const compare=step===0?`<h1 tabindex="-1">${esc(s.pair.every((v,i)=>v===st.pair[i])?st.question:'What catches your eye?')}</h1>
    <p>Point to a detail, choose a quality or describe it your way.</p>
    <div class="sig-opts">${opts.slice(0,3).map(choice).join('')}</div>
    <details ${opts.slice(3).includes(s.choice)?'open':''}><summary>More qualities</summary><div class="sig-opts">${opts.slice(3).map(choice).join('')}</div></details>
    <label>Your words<input id="sig-words" maxlength="90" placeholder="Something else I notice…" value="${esc(s.words)}"></label>
    <div class="sig-row">${btn('next','Explore this →','primary',u?'':'disabled')}${btn('another','Different pair','plain')}</div>`:
   step===1?`<h1 tabindex="-1">${esc(u.term)}</h1><p>${esc(d?.[3]||'Your description can stand on its own. Try it in another medium.')}</p>
    <label>Try it in<select id="sig-medium">${Object.keys(materials).map(m=>`<option ${s.medium===m?'selected':''}>${m}</option>`).join('')}</select></label>
    <div class="sig-note"><small>STUDIO EXERCISE</small><p>${esc(u.exercise)}</p><em>${esc(u.question)}</em></div>
    <div class="sig-row">${btn('review','Write a brief →','primary')}${btn('record','Record what worked','soft')}</div>
    <details><summary>Learn from Degas · 10 minutes</summary><p><a href="https://www.metmuseum.org/art/collection/search/436138" target="_blank" rel="noopener">Study the angled wall at The Met ↗</a>Frame a mug beside a cloth. Add the diagonal edge of a book in the foreground. Which view moves your eye more deliberately?</p></details>`:
   `<h1 tabindex="-1">${esc(u.name)}</h1>
    <label>Your ${esc(s.medium.toLowerCase())} brief<textarea maxlength="650" id="sig-brief" rows="5" placeholder="${esc(s.idea||u.prompt)}">${esc(s.draft)}</textarea></label>
    <div class="sig-opts" id="sig-suggestions" ${s.draft?'hidden':''}>${btn('use','Use suggestion')}${btn('cycle','Another')}${btn('ai','Personalize with AI','plain')}</div>
    <details><summary>Why this suggestion?</summary><p>${s.idea?'AI rewrite based on the study brief and enabled taste settings.':'A written exercise based on '+esc(u.term)+' in '+esc(s.medium)+'.'} Personalize sends this exercise and enabled preferences. Images and private reflections stay here.</p></details>
    <label class="sig-check"><input id="sig-attach" type="checkbox" ${s.attach?'checked':''}> Attach both references to Studio</label>
    <div class="sig-row">${btn('send',editing?'Use in edit →':'Use in Studio →','primary',s.draft.trim().length<3?'disabled':'')}${btn('copy','Copy brief','soft',s.draft.trim()?'':'disabled')}</div>
    ${btn('record','Record what worked','plain')}`;
  root.innerHTML=`<section class="signature"><div class="sig-top"><span>Signature &nbsp; / &nbsp; ${['Look','Practice','Make'][step]} &nbsp; 0${step+1} of 03</span>
   <div class="sig-row">${step?btn('back','← Back','plain'):''}${btn('vocab','My vocabulary ('+cards.length+')','soft')}</div></div>
   <div class="sig-layout"><div><div class="sig-images">${sources()}</div>
    <p class="sig-caption">${s.points.some(Boolean)?'The outline marks the area to crop when you attach references.':'Tap to mark a detail. With a keyboard, press Enter and use the arrow keys.'}</p></div>
   <section class="sig-copy">${compare}<p role="status"></p></section></div></section>`;
  if(focus){q('h1').focus({preventScroll:true});window.scrollTo(0,0)}
  bind();
 }
 function resetIdea(){s.idea='';s.version=0}
 function record(){
  const u=info();
  const dlg=document.createElement('dialog');
  dlg.setAttribute('aria-label','Record what worked');
  dlg.innerHTML=`<h2>What felt like you?</h2><label>Name this quality<input maxlength="90" value="${esc(u.name)}"></label>
   <label>Private note<textarea maxlength="600" placeholder="What would you repeat or change?">${esc(s.note)}</textarea></label>
   <label class="sig-check"><input type="checkbox" ${s.influence?'checked':''} ${personal?'':'disabled'}> Use this name in future AI suggestions and images</label>
   <p class="hint">This browser saves the study and references. Only the quality name can influence future requests.</p>
   <div class="sig-row">${btn('confirm','Save to vocabulary','primary')}${btn('cancel','Cancel','plain')}</div>`;
  document.body.append(dlg);dlg.onclose=()=>dlg.remove();dlg.showModal();
  dlg.querySelector('[data-sig=cancel]').onclick=()=>dlg.close();
  dlg.querySelector('[data-sig=confirm]').onclick=()=>{
   const name=dlg.querySelector('input').value.trim();if(!name)return dlg.querySelector('input').focus();
   s.words=name;s.note=dlg.querySelector('textarea').value;s.influence=personal&&dlg.querySelector('[type=checkbox]').checked;
   s.id??=crypto.randomUUID();const next=remember(cards,s,s.id);cards.splice(0,cards.length,...next);
   save();dlg.close();vocabulary();
  };
 }
 function vocabulary(){
  pending?.abort();
  root.innerHTML=`<section class="signature"><div class="sig-top">${btn('resume','← Resume study','plain')}${btn('new','New study','primary')}</div><h1 tabindex="-1">My vocabulary</h1>
   <p>Saved on this browser. Open a study to change its name or learning preference.</p>
   <input type="search" aria-label="Search vocabulary" placeholder="Search words, medium or technique">
   <div class="sig-library"></div><p role="status"></p></section>`;
  const list=()=>{
   const query=q('input').value.trim().toLowerCase();
   q('.sig-library').innerHTML=cards.map((a,i)=>{
    const u=describe(a);if(![u.name,u.term,a.medium,a.note].join(' ').toLowerCase().includes(query))return '';
    return `<article><div class="sig-images">${a.pair.map(id=>`<img src="${esc(get(id).image)}" alt="${esc(get(id).title)}">`).join('')}</div>
     <small>${esc(a.medium)} · ${a.influence&&personal?'Influences AI':'Private'}</small><h2>${esc(u.name)}</h2><p>${esc(a.note)}</p>
     <div class="sig-row">${btn('open:'+i,'Open study') }${btn('remove:'+i,'Remove','plain')}</div></article>`
   }).join('')||'<p>'+(cards.length?'No matching studies.':'Save a quality after an exercise to find it here.')+'</p>';
  };
  q('input').oninput=list;list();q('h1').focus();bind();
 }
 function bind(){
  const area=q('.signature');
  const status=msg=>{if(area.isConnected)area.querySelector('[role=status]').textContent=msg};
  const selectDetail=(i,x,y)=>{
   const clamp=n=>Math.max(20,Math.min(80,Math.round(n)));
   s.points[i]={x:clamp(x),y:clamp(y)};
   save();draw();q('[data-sig="point:'+i+'"]').focus({preventScroll:true});
  };
  area.onkeydown=e=>{
   const target=e.target.dataset.sig;
   if(!target?.startsWith('point:')||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
   e.preventDefault();const i=+target.split(':')[1],p=s.points[i]||{x:50,y:50};
   selectDetail(i,p.x+(e.key==='ArrowLeft'?-5:e.key==='ArrowRight'?5:0),p.y+(e.key==='ArrowUp'?-5:e.key==='ArrowDown'?5:0));
  };
  area.oninput=e=>{
   const f=e.target;
   if(f.id==='sig-words'){
    s.words=f.value;s.id=null;s.note='';s.influence=false;resetIdea();q('[data-sig=next]').disabled=!info();
   }else if(f.id==='sig-brief'){
    pending?.abort();s.draft=f.value;q('#sig-suggestions').hidden=!!s.draft;
    q('[data-sig=send]').disabled=s.draft.trim().length<3;q('[data-sig=copy]').disabled=!s.draft.trim();
   }else return;
   save();
  };
  area.onchange=async e=>{
   const f=e.target;
   if(f.id==='sig-medium'){s.medium=f.value;resetIdea();save();draw();q('#sig-medium').focus();return}
   if(f.id==='sig-attach'){s.attach=f.checked;save();return}
   let i,ref;
   if(f.dataset.source!==undefined&&f.value!==''){i=+f.dataset.source;ref=+f.value}
   else if(f.id.startsWith('sig-file-')&&f.files.length){
    i=Number(f.id.slice(-1));
    try{ref={image:await readImage(f.files[0],900),title:'Your image '+(i+1),desc:'Uploaded reference'}}
    catch(err){status(err.message);return}
    if(!area.isConnected)return;
   }else return;
   s.pair[i]=ref;s.points[i]=null;s.id=null;s.note='';s.influence=false;resetIdea();save();draw();
  };
  area.onclick=async e=>{
   const b=e.target.closest('[data-sig]');if(!b)return;
   const [op,k]=b.dataset.sig.split(':'),i=Number(k);
   switch(op){
    case 'point':{
     const r=b.getBoundingClientRect();
     return selectDetail(i,e.detail?(e.clientX-r.left)*100/r.width:50,e.detail?(e.clientY-r.top)*100/r.height:50);
    }
    case 'clear':s.points[i]=null;break;
    case 'upload':return q('#sig-file-'+i).click();
    case 'choose':s.choice=s.choice===k?'':k;s.id=null;s.note='';s.influence=false;resetIdea();save();draw();q('[data-sig="choose:'+k+'"]').focus({preventScroll:true});return;
    case 'back':s.step--;break;
    case 'next':if(!info())return;s.step=1;break;
    case 'review':s.step=2;break;
    case 'record':return record();
    case 'vocab':return vocabulary();
    case 'resume':return draw(true);
    case 'remove':{
     if(!confirm('Remove this saved study and its influence?'))return;
     if(cards[i].id===s.id){s=data.signature=freshStudy()}
     cards.splice(i,1);save();return vocabulary();
    }
    case 'open':return set(structuredClone(cards[i]));
    case 'new':case 'another':
     if((s.draft||s.words||s.pair.some(v=>typeof v!=='number'))&&!confirm('Start a different study? This replaces the current working draft. Saved studies stay in My vocabulary.'))return;
     return set(freshStudy((s.index+1)%studies.length));
    case 'cycle':s.idea='';s.version=(s.version+1)%3;save();draw();q('[data-sig=cycle]').focus();return;
    case 'use':if(s.draft)return;s.draft=s.idea||info().prompt;save();draw();q('#sig-brief').focus();return;
    case 'copy':try{await navigator.clipboard.writeText(s.draft);status('Brief copied.')}catch{q('#sig-brief').select();status('Text selected. Use Copy.')}return;
    case 'ai':{
     if(s.draft)return;
     const job=pending=new AbortController(),timer=setTimeout(()=>job.abort(),33000);
     status('Considering your choices…');b.disabled=true;
     try{
      const ideas=await request(info().prompt,job.signal);
      if(job.signal.aborted||s.draft||!area.isConnected)return;
      s.idea=ideas[0].length<=650?ideas[0]:info().prompt;save();draw();q('[data-sig=use]').focus();
     }catch{status('AI is unavailable. You can use the written exercise or type your own brief.')}
     finally{clearTimeout(timer);b.disabled=false}
     return;
    }
    case 'send':
     if(!s.draft.trim())return;
     b.disabled=true;
     try{await send(s.draft.trim(),s.attach?s.pair.map((id,j)=>({image:get(id).image,point:s.points[j]})):[],info(),area)}
     catch(err){status(err.message)}finally{b.disabled=false}
     return;
    default:return;
   }
   save();draw(true);
  };
 }
 draw();
}
