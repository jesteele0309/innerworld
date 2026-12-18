import {studioRequest,limitMessage} from './membership.js';
import {art,measure} from './engine.js';
import {influences,tasteOf,requestFor} from './variations.js';

const glyphs = {
  close:'M6 6l12 12M18 6L6 18',
  copy:'M9 9h11v12H9zM5 15H3V3h11v2',
  check:'M4 12l5 5L20 6',
  pin:'M9 4h10M11 4v6l-4 4v2h14v-2l-4-4V4M14 16v6',
  tune:'M3 7h5m4 0h9M3 17h9m4 0h5M8 7a2 2 0 1 0 4 0 2 2 0 0 0-4 0M12 17a2 2 0 1 0 4 0 2 2 0 0 0-4 0',
  arrow:'M4 12h16m-6-6 6 6-6 6',
  back:'M20 12H4m6-6-6 6 6 6',
  magic:'M10 3c0 7-2 9-8 10 6 1 8 3 8 9 1-6 3-8 9-9-6-1-8-3-9-10ZM19 2v6M16 5h6'
};
function icon(name) {
  return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="'+glyphs[name]+'"/></svg>';
}

// Each direction has a different engraved mark, echoing the Studio monogram.
function stamp(i) {
  const count = [7,10,12][i];
  const shapes = Array.from({length:count}, (_,j) => [
    '<circle cx="'+(19+j*1.75)+'" cy="24" r="'+(18-j*1.85)+'"/>',
    '<ellipse cx="24" cy="24" rx="19" ry="9" transform="rotate('+j*18+' 24 24)"/>',
    '<ellipse cx="24" cy="14" rx="4.7" ry="10" transform="rotate('+j*30+' 24 24)"/>'
  ][i]).join('');
  return '<svg viewBox="0 0 48 48" class="pv-stamp" aria-hidden="true">'+shapes+'</svg>';
}

async function generate(input,signal) {
  const response = await studioRequest('/api/rewrites',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input),signal
  });
  if (!response.ok) throw Object.assign(Error(String(response.status)),{limit:limitMessage(response)});
  return (await response.json()).ideas;
}

function highlighted(element,text,keep) {
  const pos = keep ? text.indexOf(keep) : -1;
  if (pos < 0) {element.textContent=text; return;}
  const mark=document.createElement('mark');
  mark.textContent=keep;
  element.replaceChildren(text.slice(0,pos),mark,text.slice(pos+keep.length));
}

async function copy(button,text) {
  try {
    await navigator.clipboard.writeText(text);
    button.innerHTML=icon('check')+'Copied';
    setTimeout(()=>button.innerHTML=icon('copy')+'Copy',1800);
  } catch {
    const range=document.createRange();
    range.selectNodeContents(button.closest('.pv-panel').querySelector(
      button.classList.contains('pv-copy-original') ? '.pv-text' : 'input[name="variation"]:checked + span .pv-words'
    ));
    const selection=window.getSelection();
    selection.removeAllRanges();selection.addRange(range);
    button.textContent='Select & copy';
  }
}

export function openVariations({source,data,savePreferences,use,combine,request=generate,preview=false}) {
  const view = document.createElement('dialog');
  view.className='pv-panel';
  view.setAttribute('aria-labelledby','pv-title');
  const profile=tasteOf(data,art);
  const fieldNames=Object.keys(influences).filter(k=>profile[k] && !['interests','avoid'].includes(k));
  view.innerHTML=`
    <button class="icon pv-close" aria-label="Close prompt">${icon('close')}</button>
    <div class="pv-layout">
      <section class="pv-source">
        <div class="pv-art"><img alt=""></div>
        <div class="pv-ident"><h3></h3><div class="pv-palette swatches" aria-hidden="true"></div></div>
        <div class="pv-line"><span class="pv-caption"></span><button class="pv-copy-original">${icon('copy')}Copy</button></div>
        <p id="pv-source-text" class="pv-text" tabindex="0"></p>
        <button class="pv-read" aria-expanded="false" aria-controls="pv-source-text" hidden>Read full prompt</button>
        <div class="pv-source-actions">
          <button class="pv-original">${source.edit?'Use as edit':'Use original'} ${icon('arrow')}</button>
          <button class="pv-pin">${icon('pin')}Keep a phrase</button>
        </div>
        <div class="pv-lock" hidden>
          <label for="pv-keep">Keep these exact words</label>
          <div class="row"><input id="pv-keep" maxlength="120" placeholder="Tap a phrase above or type it">
          <button class="icon pv-unpin" aria-label="Remove kept phrase">${icon('close')}</button></div>
        </div>
      </section>
      <section class="pv-body">
        <div class="pv-head">
          <div class="pv-kicker"><span class="pv-type" aria-hidden="true">T</span> Prompt variations ${preview?'<span class="pv-demo">Demo</span>':''}</div>
          <div class="pv-line"><h2 id="pv-title" tabindex="-1" autofocus>Make it yours</h2>
            <button class="pv-tune" hidden>${icon('tune')}Tune</button></div>
        </div>
        <div class="pv-settings">
          <p class="pv-lead">${source.edit?'Get three AI rewrites for your current artwork. Review the text before you apply the edit.':'Get three AI rewrites, from a subtle refinement to a new point of view. Edit your favorite in Studio.'}</p>
          <div class="pv-taste">
            <label class="pv-line"><span>Use my taste</span><input type="checkbox" role="switch" id="pv-personal"></label>
            <div class="pv-profile">
              <div class="pv-signals"></div>
              <label>Draw from<input type="text" id="pv-like" maxlength="140" placeholder="e.g. film grain, salt air, late summer"></label>
              <label>Avoid<input type="text" id="pv-avoid" maxlength="140" placeholder="e.g. harsh flash, glossy surfaces"></label>
              <label class="pv-remember"><input type="checkbox" id="pv-save"> ${preview?'Remember for this preview':'Remember these choices on this device'}</label>
            </div>
            <p class="pv-generic" hidden>Only the source text and any words you keep will shape these ideas.</p>
          </div>
        </div>
        <div class="pv-results" hidden>
          <fieldset class="pv-choices" aria-label="Choose one prompt"></fieldset>
        </div>
        <div class="pv-footer">
          <p role="alert" hidden></p>
          <div class="pv-submit">
            <p class="pv-disclosure"></p>
            <div class="pv-line"><button class="pv-return" hidden>${icon('back')}Back</button>
              <button class="primary pv-generate">${icon('magic')}Get 3 ideas</button></div>
          </div>
          <div class="pv-use" hidden>
            <button class="pv-combine" hidden>Combine</button><button class="soft pv-copy">${icon('copy')}Copy</button>
            <button class="primary pv-apply">${source.edit?'Use in edit':'Use prompt'} ${icon('arrow')}</button>
          </div>
          <span role="status" class="pv-status"></span>
        </div>
      </section>
    </div>`;
  const q=s=>view.querySelector(s);
  const personal=q('#pv-personal'),remember=q('#pv-save'),keep=q('#pv-keep');
  const title=q('#pv-title'),error=q('[role="alert"]'),submit=q('.pv-generate');
  const original=q('.pv-text');
  let signals={};
  if(combine){
    q('.pv-combine').hidden=false;
    q('.pv-combine').onclick=()=>combine(ideas,locked,signals,close);
  }
  let ideas=[],selected=0,controller=null,locked='';
  q('.pv-art img').src=source.image;
  q('.pv-art img').alt=source.title;
  q('.pv-ident h3').textContent=source.title;
  q('.pv-caption').textContent=source.label;
  original.textContent=source.text;
  const reader=q('.pv-read');
  const resize=new ResizeObserver(()=>{
    if(!original.classList.contains('pv-expanded')) reader.hidden=original.scrollHeight<=original.clientHeight+1;
  });
  resize.observe(original);
  reader.onclick=()=>{
    const expanded=original.classList.toggle('pv-expanded');
    reader.textContent=expanded?'Show less':'Read full prompt';
    reader.setAttribute('aria-expanded',String(expanded));
    original.scrollTop=0;
    original.scrollIntoView({block:'nearest'});
    if(expanded)original.scrollIntoView({block:'start'});
    original.focus({preventScroll:true});
  };
  q('.pv-original').hidden=source.edit && source.text.length>800;
  measure(source.image).then(({palette})=>{
    for(const color of palette) {
      const swatch=document.createElement('i');
      swatch.style.backgroundColor=color;q('.pv-palette').append(swatch);
    }
  }).catch(()=>{}); // A palette is decorative. The text still works without one.

  personal.checked=data.variations?.enabled!==false;
  remember.checked=!!data.variations?.exclude;
  q('#pv-like').value=profile.interests;
  q('#pv-avoid').value=profile.avoid;
  for (const field of fieldNames) {
    const line=document.createElement('label');
    const check=document.createElement('input');
    check.type='checkbox';check.checked=!data.variations?.exclude?.includes(field);check.value=field;
    const name=document.createElement('span');name.textContent=influences[field];
    const value=document.createElement('span');value.textContent=profile[field];
    line.append(check,name,value);q('.pv-signals').append(line);
  }
  if (!fieldNames.length) q('.pv-signals').textContent='Add a few interests here. As you save and rate art, you can draw from it too.';
  function personalize() {
    q('.pv-profile').hidden=!personal.checked;
    q('.pv-generic').hidden=personal.checked;
    q('.pv-disclosure').textContent=preview ? 'Sample ideas only. No data leaves this preview.' :
      '1 credit per request. AI receives the source text'+(personal.checked?' and selected preferences':'')+'. Images and private entries stay here.';
  }
  personal.onchange=personalize;
  personalize();

  function close(){controller?.abort();view.close();view.remove()}
  q('.pv-close').onclick=close;
  view.onclose=()=>{resize.disconnect();controller?.abort();view.remove()};
  view.oncancel=e=>{e.preventDefault();close()};
  view.addEventListener('click',event=>{
    if(event.target!==view)return;
    const box=view.getBoundingClientRect();
    if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)close();
  });
  function choose(text){close();use(text)}
  q('.pv-original').onclick=()=>choose(source.text);
  q('.pv-copy-original').onclick=e=>copy(e.currentTarget,source.text);
  q('.pv-copy').onclick=e=>copy(e.currentTarget,ideas[selected]);
  q('.pv-apply').onclick=()=>choose(ideas[selected]);

  // Turn short clauses into tap targets without replacing the actual source.
  const phrases=source.text.split(/([,;.!?]+\s+|\n+)/);
  function drawSource(phrase,picking) {
    if(!picking || phrase){
      highlighted(original,source.text,phrase);
      return;
    }
    original.replaceChildren();
    phrases.forEach((part,i)=>{
      const value=part.trim();
      if(i%2 || !value || value.length>120){original.append(part);return}
      const choice=document.createElement('button');
      choice.className='pv-clause';choice.textContent=part;
      choice.onclick=()=>{
        keep.value=value;
        keep.dispatchEvent(new Event('input'));
        q('.pv-unpin').focus({preventScroll:true});
      };
      original.append(choice);
    });
    const hasChoices=!!original.querySelector('button');
    keep.placeholder=hasChoices?'Tap a phrase above or type it':'Type words from the text above';
    return hasChoices;
  }
  let selection='';
  function capture() {
    const range=window.getSelection();
    if(!range || !original.contains(range.anchorNode) || !original.contains(range.focusNode)) return;
    selection=range.toString().trim();
  }
  original.onmouseup=capture;
  original.onkeyup=capture;
  q('.pv-pin').onpointerdown=capture;
  q('.pv-pin').onclick=()=>{
    q('.pv-lock').hidden=false;q('.pv-pin').hidden=true;
    if(selection && selection.length<=120 && source.text.includes(selection))keep.value=selection;
    const choices=drawSource(keep.value,true);
    if(choices)original.querySelector('button').focus({preventScroll:true});
    else keep.focus();
  };
  q('.pv-unpin').onclick=()=>{
    selection='';keep.value='';keep.setCustomValidity('');
    original.textContent=source.text;
    q('.pv-lock').hidden=true;q('.pv-pin').hidden=false;q('.pv-pin').focus();
  };
  keep.oninput=()=>{
    const phrase=keep.value.trim();
    keep.setCustomValidity(source.text.includes(phrase)?'':'Choose exact words from the source, including capitals.');
    drawSource(phrase,true);
  };

  function display(showResults) {
    q('.pv-settings').hidden=q('.pv-submit').hidden=showResults;
    q('.pv-results').hidden=q('.pv-tune').hidden=q('.pv-use').hidden=!showResults;
    q('.pv-lock').hidden=showResults || !keep.value;
    q('.pv-pin').hidden=showResults || !q('.pv-lock').hidden;
    q('.pv-return').hidden=!ideas.length;
    title.textContent=showResults?'Three directions':'Make it yours';
    error.hidden=true;
    highlighted(original,source.text,showResults?locked:keep.value.trim());
    view.classList.toggle('pv-ready',showResults);
    view.scrollTop=0;q('.pv-results').scrollTop=0;q('.pv-settings').scrollTop=0;
    title.focus({preventScroll:true});
  }
  function showIdeas() {
    const list=q('.pv-choices');
    list.replaceChildren();
    ['Stay close','Shift the mood','Take a leap'].forEach((label,i)=>{
      const row=document.createElement('label');
      row.innerHTML=`<input type="radio" name="variation" value="${i}"><span>${stamp(i)}<span class="pv-wording"><strong>${label}</strong><span class="pv-words"></span></span><span class="pv-radio">${icon('check')}</span></span>`;
      const radio=row.querySelector('input');
      radio.checked=selected===i;
      radio.onchange=()=>selected=i;
      highlighted(row.querySelector('.pv-words'),ideas[i],locked);
      list.append(row);
    });
    display(true);
  }
  q('.pv-tune').onclick=()=>display(false);
  q('.pv-return').onclick=()=>showIdeas();
  function setBusy(busy) {
    q('.pv-body').setAttribute('aria-busy',String(busy));
    for(const el of view.querySelectorAll('input,.pv-pin,.pv-unpin,.pv-clause,.pv-return,.pv-generate')) el.disabled=busy;
    submit.innerHTML=busy?'Writing three ideas…':icon('magic')+(ideas.length?'Get 3 new ideas':'Get 3 ideas');
    q('.pv-status').textContent=busy?'Writing three ideas…':'';
  }
  submit.onclick=async()=>{
    if(controller || !keep.reportValidity())return;
    const exclude=[...view.querySelectorAll('.pv-signals input:not(:checked)')].map(c=>c.value);
    const interests=q('#pv-like').value.trim(),avoid=q('#pv-avoid').value.trim();
    const preferences={...profile,interests,avoid};
    for(const key of exclude)delete preferences[key];
    const input=requestFor(source.text,keep.value.trim(),personal.checked?preferences:null,source.edit);
    error.hidden=true;
    controller=new AbortController();
    setBusy(true);
    const timer=setTimeout(()=>controller?.abort(),32000);
    try {
      const next=await request(input,controller.signal);
      if(!view.open)return;
      if(!Array.isArray(next)||next.length!==3||next.some(s=>typeof s!=='string'||!s.trim()||s.length>800||!s.includes(input.keep)))throw Error('results');
      if(!personal.checked)savePreferences({...data.variations,enabled:false});
      else savePreferences(remember.checked?{interests,avoid,exclude}:null);
      signals=input.taste;ideas=next;locked=input.keep;selected=0;
      showIdeas();
    } catch(e) {
      if (!view.open)return;
      error.hidden=false;
      error.textContent=e.limit?e.limit:e.message==='429'?'You’ve reached the request limit. Try again later.':
        e.message==='503'?'AI rewrites are unavailable here. You can still copy or use the original.':
        'Couldn’t get all three ideas. Your original is safe. Please try again.';
    } finally {
      clearTimeout(timer);controller=null;setBusy(false);
    }
  };
  document.body.append(view);
  view.showModal();
}
