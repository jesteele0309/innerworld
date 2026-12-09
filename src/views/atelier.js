import { screen, backLink } from '../ui.js';
import { derivePalette } from '../core.js';
import { localProvider, makeProof, reviseProof } from '../atelier.js';

export function html() {
  return screen({ route: 'today', tabs: false, body: `
    <header class="bar">${backLink('make')}</header><div class="pane atelier">
    <h1 class="display-sm">Reference atelier</h1>
    <p>Start with the horse study or choose a photograph. This local pilot studies color and groups painted values on your device.</p>
    <canvas width="512" height="768" aria-label="Current reference or selected proof"></canvas>
    <fieldset id="direction"><legend>Art direction</legend>
    <label>Reference image <input type="file" accept="image/jpeg,image/png,image/webp"></label>
    <label>Visual observations <textarea id="observations" maxlength="1600"></textarea></label>
    <label>Protect <textarea id="locks" maxlength="600">Framing and focal edges</textarea></label>
    <p class="muted-sm">The proof uses your selected mark and the reference colors. The recipe records your notes and daily pigments for review.</p>
    <button class="button primary" id="proof" disabled>Make local proof</button></fieldset>
    <fieldset id="revisions" hidden><legend>Selective refinement</legend>
    <label>Version <select id="versions"></select></label>
    <label>Area <select id="area"><option>Center right</option><option>Upper left</option><option>Lower center</option></select></label>
    <label>Change <select id="change"><option>Fine strokes</option><option>Soften contrast</option></select></label>
    <button class="button ghost" id="revise">Create revision</button>
    <button class="button ghost" id="parent">View parent</button>
    <button class="button primary" id="keep-study">Keep selected proof in my chapter</button></fieldset>
    <details><summary>Why this?</summary><pre id="recipe"></pre></details>
    <p role="status" id="atelier-status"></p></div>` });
}

export function mount({state, actions, go}) {
  const root = document.querySelector('.atelier');
  const get = selector => root.querySelector(selector);
  const canvas = get('canvas'), ctx = canvas.getContext('2d', {willReadFrequently:true});
  const status = get('#atelier-status');
  const palette = derivePalette(state.content, state.draft.feelings);
  const versions = [];
  let reference, loading = 0;
  function showVersion(index) {
    const v = versions[index];
    ctx.putImageData(new ImageData(v.pixels.data, v.pixels.width, v.pixels.height), 0, 0);
    get('#versions').selectedIndex = index;
    get('#parent').disabled = v.parent == null;
    get('#recipe').textContent = JSON.stringify({ ...v.recipe, changes: v.changes }, null, 2);
  }
  function append(proof, parent) {
    const i = versions.push({ ...proof, parent }) - 1;
    get('#versions').add(new Option(parent == null ? 'First proof' : 'Proof '+(i+1)+' · from '+(parent+1),i));
    showVersion(i);
  }
  async function load(file) {
    const ticket = ++loading;
    get('#proof').disabled = true;
    let url;
    try {
      if (file && (file.size > 5_000_000 || !['image/png','image/jpeg','image/webp'].includes(file.type))) {
        throw new Error('Choose a JPG, PNG or WebP under 5 MB.');
      }
      const image = new Image();
      image.src = file ? (url = URL.createObjectURL(file)) : '/assets/atelier-horse.webp';
      await image.decode();
      if (ticket !== loading || !root.isConnected) return;
      const scale = Math.min(512/image.width,768/image.height,1);
      canvas.width = Math.max(1, Math.round(image.width*scale));
      canvas.height = Math.max(1, Math.round(image.height*scale));
      ctx.drawImage(image,0,0,canvas.width,canvas.height);
      reference = ctx.getImageData(0,0,canvas.width,canvas.height);
      get('#observations').value = file ? await localProvider.analyze({reference}) :
        'Close three-quarter crop, cream bridge light, violet eye shadow and fine strokes over linen.';
      status.textContent = file ? 'Local color analysis ready to edit.' : 'Horse study ready.';
      get('#proof').disabled = false;
    } catch (error) { if (ticket === loading) status.textContent = error.message; }
    finally { if (url) URL.revokeObjectURL(url); }
  }
  get('input').onchange = event => load(event.target.files[0]);
  load();
  get('#proof').onclick = async () => {
    get('#direction').disabled = true;
    try {
      append(await makeProof(localProvider, reference, {notes:get('#observations').value, locks:get('#locks').value,
        mark:state.prefs.mark,pigments:palette.pigments}), null);
      get('#revisions').hidden = false;
      status.textContent = 'First proof ready. Choose an area to refine.';
    } catch (error) { get('#direction').disabled=false; status.textContent=error.message; }
  };
  get('#versions').onchange = e => showVersion(e.target.selectedIndex);
  get('#parent').onclick = () => showVersion(versions[get('#versions').selectedIndex].parent);
  get('#revise').onclick = async () => {
    if (versions.length >= 8) { status.textContent='Eight proofs are available. Choose one to keep.'; return; }
    const index = get('#versions').selectedIndex;
    const [left,top] = [[.60,.46],[.04,.08],[.35,.70]][get('#area').selectedIndex];
    const region = {x:Math.floor(canvas.width*left),y:Math.floor(canvas.height*top),
      width:Math.max(1,Math.floor(canvas.width*.23)),height:Math.max(1,Math.floor(canvas.height*.18))};
    try {
      append(await reviseProof(localProvider, versions[index], region, get('#change').value), index);
      status.textContent = 'Revision ready. View its parent to compare.';
    } catch (error) { status.textContent = error.message; }
  };
  get('#keep-study').onclick = async () => {
    if (state.piece?.painting && !window.confirm('Replace today’s painting with this proof?')) return;
    const selected = versions[get('#versions').selectedIndex];
    get('#revisions').disabled = true;
    try {
      const blob = await new Promise(resolve => canvas.toBlob(resolve,'image/png'));
      if (!blob) throw new Error('Could not encode this proof.');
      await actions.keepAtelier(blob, selected);
      if (root.isConnected) go('world');
    } catch { get('#revisions').disabled = false; status.textContent = 'Could not save. Your proofs are still here.'; }
  };
}
