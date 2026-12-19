import {describeImage} from './curator.js';
import {photo} from './engine.js';
import {projectImage} from './workspace.js';

// Studio keeps saved projects in most-recent-save order, including same-day saves.
export function earlierWorks(projects, selectedId) {
  const index = projects.findIndex(project => project.id === selectedId);
  if (index < 0) return [];
  return projects.slice(index + 1).map(project => ({
    id: project.id, title: project.title, day: project.day, image: projectImage(project)
  })).filter(work => work.id !== selectedId && work.image);
}

export function localImage(source) {
  return typeof source === 'string' && (
    /^data:image\/(?:jpeg|png|webp|avif);base64,/i.test(source) ||
    /^art\/study-\d+\.webp$/.test(source) ||
    source.startsWith('blob:' + location.origin + '/')
  );
}

function averageGap(a, b) {
  let total = 0;
  for (let i = 0; i < a.length; i++) total += Math.abs(a[i] - b[i]);
  return total / a.length;
}

export function compareAppearance(anchor, other) {
  // The 16-by-16 RGB map captures color placement. The normalized vector
  // captures overall light, contrast, warmth, saturation and edge distribution.
  const spatialGap = averageGap(anchor.map, other.map) / 255;
  const distance = (spatialGap + averageGap(anchor.vector, other.vector)) / 2;
  const shared = anchor.traits.filter(trait => other.traits.includes(trait));
  return {distance, shared: shared.slice(0, 2)};
}

export async function showEchoes({work, earlier, modal, dialog, esc, journal, wholeMap = false}) {
  modal('Visual echoes', '<section class="echo-view"><p role="status">Comparing saved artwork on this device…</p></section>', true);
  const view = dialog.querySelector('.echo-view');
  const current = () => dialog.open && view.isConnected;
  const status = view.querySelector('[role="status"]');
  if (!earlier.length) {
    status.textContent = wholeMap ? 'Save another image to see a visual echo beside this piece.' : 'This work has no earlier saved images to compare. Open a newer work after saving another piece.';
    if (wholeMap && localImage(work.image)) {
      view.insertAdjacentHTML('beforeend', `<figure><img class="feature" src="${esc(work.image)}" alt="${esc(work.title)}"><figcaption>${esc(work.title)}</figcaption></figure>`);
    }
    return;
  }
  async function read(source) {
    if (!localImage(source)) throw Error('Image unavailable');
    return describeImage(await photo(source));
  }
  let anchor;
  try { anchor = work.stats ?? await read(work.image); }
  catch { status.textContent = 'This saved image could not be read on this device.'; return; }

  const matches = [];
  for (const candidate of earlier) {
    if (!current()) return;
    let sample;
    try { sample = candidate.stats ?? await read(candidate.image); } catch { continue; }
    matches.push({work: candidate, ...compareAppearance(anchor, sample)});
  }
  if (!current()) return;
  if (!matches.length) {
    status.textContent = 'The earlier images could not be read on this device.';
    return;
  }
  matches.sort((a, b) => a.distance - b.distance);
  const best = matches.slice(0, 3);
  const figure = (piece, label, traits) => `<figure>
    <img src="${esc(piece.image)}" alt="${esc(piece.title || 'Untitled artwork')}">
    <figcaption><small>${esc(label)}</small><strong>${esc(piece.title || 'Untitled')}</strong>
      <span>${esc(piece.day || '')}</span>${traits ? `<p>${esc(traits)}</p>` : ''}</figcaption></figure>`;
  const sampleMode = !journal;
  view.innerHTML = `<p role="status">Closest visual matches among ${matches.length} ${sampleMode ? 'sample' : wholeMap ? 'other mapped' : 'earlier'} ${matches.length === 1 ? 'work' : 'works'} compared on this device.</p>
    <div class="echo-grid">${figure(work, sampleMode ? 'Sample artwork' : 'Selected work', '')}${best.map(match =>
      figure(match.work, sampleMode ? 'Sample artwork' : wholeMap ? match.work.source || 'Mapped work' : 'Earlier work', match.shared.length ? match.shared.join(' · ') : '')
    ).join('')}</div>
    ${sampleMode ? '' : `<details><summary>Reflect in today’s journal</summary><label>What catches your eye across these works?
      <textarea id="echo-journal" maxlength="4000" placeholder="Write privately…">${esc(journal())}</textarea></label></details>`}`;
}
