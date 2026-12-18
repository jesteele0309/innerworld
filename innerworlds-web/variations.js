// These are the only personalization signals the text model can receive.
// Use labels and local counts, never entire projects, image data, or private notes.
import {atlasDirection} from './atlas.js';
import {sigTaste} from './signature.js';
export const influences = {
  atlas:'Artistic DNA Atlas', elements:'Chosen details', direction: 'Art direction', preferred: 'Favorite media', bookmarked: 'Bookmarks',
  liked: 'Liked work', disliked: 'Less liked', interests: 'Draw from', avoid: 'Avoid'
};
export const limits = {atlas:660,elements:220,direction:400, preferred:120, bookmarked:120, liked:120, disliked:120, interests:140, avoid:140};
export const paths = ['refine', 'shift', 'surprise'];
export const appearanceVotes = {liked:'Yes', disliked:'Not for me'};

function mostFrequent(labels) {
  const counts = new Map();
  for (const tag of labels.filter(Boolean)) counts.set(tag, (counts.get(tag) || 0) + 1);
  return [...counts.keys()].sort((a,b) => counts.get(b)-counts.get(a)).slice(0,3).join(', ');
}

export function tasteOf(data, art) {
  const projects = data.s ? [data.s,...data.projects.filter(p=>p.id!==data.s.id)] : data.projects;
  const rated = vote => mostFrequent(projects.flatMap(p => {
    // Older Folios stored a single vote on the project.
    const votes=p.versions.filter(v=>v.look);
    if(!votes.length && p.look) votes.push({...p.versions.find(v=>v.id===p.active),look:p.look});
    return votes.filter(v=>v.look===vote).flatMap(v=>{
      const medium = v.medium || p.medium;
      const tags = v.refs?.flatMap(r => [art[r.art]?.type,art[r.art]?.color]) || [];
      return [...new Set([medium !== 'Automatic' ? medium : '',v.tone,...tags])];
    });
  }));
  return {
    atlas:atlasDirection(data,art,true),
    elements:[...new Set([...sigTaste(data.vocabulary),...[...(data.elements||[])].sort((a,b)=>b.count-a.count).map(x=>x.label)])].slice(0,5).join(', '),
    direction: data.defaults || '',
    preferred: data.taste.join(', '),
    bookmarked: mostFrequent(data.pins.flatMap(i => [art[i]?.type, art[i]?.color])),
    liked: rated(appearanceVotes.liked),
    disliked: rated(appearanceVotes.disliked),
    interests: data.variations?.interests || '',
    avoid: data.variations?.avoid || ''
  };
}

export function sourceFor(version) {
  if (!version) return null;
  if (version.kind === 'Study' && version.original) {
    return {label:'Study description', text:version.original};
  }
  if (['generate','edit','Local study'].includes(version.kind) && version.label?.trim()) {
    return {label:version.kind === 'edit' ? 'Edit prompt' : 'Original prompt', text:version.label};
  }
  return null;
}

// Rebuild from an allowlist on both sides of the network boundary.
export function requestFor(prompt, keep, profile, edit) {
  const taste = {};
  for (const [field, max] of Object.entries(limits)) {
    const value = profile?.[field];
    if (typeof value === 'string' && value.trim()) taste[field] = value.trim().slice(0,max);
  }
  return {prompt, keep, taste, edit:edit === true};
}

// The model can echo a trailing "; keep phrase: …" reminder. Check the
// description itself for the exact words, even when the reminder repeats them.
function withoutReminder(text,keep) {
  if (!keep || !text.endsWith(keep)) return text;
  const before = text.slice(0,-keep.length);
  const reminder = /(?:^|[;,\n])\s*(?:keep|pinned) phrase\s*:\s*$/i.exec(before);
  return reminder ? before.slice(0,reminder.index).trimEnd() : text;
}

export function readIdeas(result, {prompt,keep}) {
  const seen = new Set([prompt.trim().toLowerCase()]);
  const ideas = paths.map(path => {
    const idea = result?.[path];
    if (typeof idea !== 'string') throw Error('Missing idea');
    const text = withoutReminder(idea.trim(),keep);
    if (text.length < 3 || text.length > 800 || seen.has(text.toLowerCase()) || !text.includes(keep))
      throw Error('Unusable idea');
    seen.add(text.toLowerCase());
    return text;
  });
  return ideas;
}
