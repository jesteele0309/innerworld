// One marker per distinct saved image. Keep only the presentation fields the map needs.
export function collectMapWorks(data, legacy, art) {
  const images = new Map();
  function add(image, title, source, day = '') {
    if (typeof image !== 'string' || !image || images.has(image)) return;
    images.set(image, {image, title: title || 'Untitled', source, day});
  }
  for (const project of data.projects) {
    const versions = project.versions ?? [];
    const current = versions.find(v => v.id === project.active);
    if (current) add(current.image, project.title, 'Saved work', project.day);
    versions.forEach((v, i) => add(v.image, project.title, 'Version ' + (i + 1), project.day));
  }
  for (const work of legacy) add(work.image, work.title, 'Earlier chapter', work.day);
  for (const i of data.pins) if (art[i]) add(art[i].image, art[i].title, 'Bookmark');
  for (const board of data.boards) {
    (board.refs ?? []).forEach((r, i) => {
      add(r.image, art[r.art]?.title || (board.title || 'Moodboard') + ' · ' + (i + 1), 'Board reference');
    });
  }
  return [...images.values()];
}

// Reduce the existing 16 × 16 color map to four RGB quadrants. Their combined
// weight is comparable to the six tone, saturation and edge measurements.
export function mapFeatures(stats) {
  const color = Array(12).fill(0);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const start = ((y >> 3) * 2 + (x >> 3)) * 3;
    for (let c = 0; c < 3; c++) color[start+c] += stats.map[(y*16+x)*3+c] / (64*255);
  }
  return [...stats.vector.map(value => value * Math.SQRT2), ...color];
}

function gap(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += (a[i] - b[i]) ** 2;
  return sum;
}

function farthest(items, origin) {
  return items.reduce((best, item) => gap(item.features, origin) > gap(best.features, origin) ? item : best);
}

function group(items) {
  const a = farthest(items, items[0].features).features;
  const b = farthest(items, a).features;
  return {items, a, b, spread:gap(a,b)};
}

export function clusterWorks(works) {
  if (!works.length) return null;
  const root = group(works);
  const leaves = [root];
  const target = Math.min(24, Math.ceil(Math.sqrt(works.length / 1.5)));
  while (leaves.length < target) {
    const next = leaves.reduce((best, leaf) => leaf.spread * Math.sqrt(leaf.items.length) >
      best.spread * Math.sqrt(best.items.length) ? leaf : best);
    if (next.spread < .025) break;
    const sides = [[], []];
    for (const item of next.items) sides[Number(gap(item.features,next.a) > gap(item.features,next.b))].push(item);
    next.children = sides.map(group);
    leaves.splice(leaves.indexOf(next), 1, ...next.children);
  }
  return root;
}

function groupLabel(items, allTraits, total) {
  const local = new Map();
  for (const work of items) for (const trait of work.stats.traits) local.set(trait,(local.get(trait)||0)+1);
  const labels = [...local].filter(([,count]) => count >= items.length / 2)
    .sort((a,b) => (b[1]-a[1])/items.length - (allTraits.get(b[0])-allTraits.get(a[0]))/(2*total));
  return labels[0]?.[0] || 'Mixed palette';
}

// Keep neighboring branches together and reserve space for each image so every
// marker remains selectable. Switch the packing direction for portrait screens.
export function placeGroups(tree, aspect) {
  if (!tree) return {groups:[], width:0, height:0};
  const totals = new Map();
  for (const item of tree.items) for (const trait of item.stats.traits) totals.set(trait,(totals.get(trait)||0)+1);
  function pack(node) {
    if (!node.children) {
      // Put the work nearest the group average at the center. Neighbors
      // fill successive hexagonal rings, without overlapping hit targets.
      const average = node.items[0].features.map((_,i) =>
        node.items.reduce((sum,w)=>sum+w.features[i],0)/node.items.length);
      const sorted = [...node.items].sort((a,b)=>gap(a.features,average)-gap(b.features,average));
      const positions = [];
      const directions = [[0,1],[-1,1],[-1,0],[0,-1],[1,-1],[1,0]];
      function put(q,r) {
        positions.push({work:sorted[positions.length],x:(q+r/2)*104,y:r*92});
      }
      put(0,0);
      for (let ring=1; positions.length<sorted.length; ring++) {
        let q=ring,r=-ring;
        for (const [dq,dr] of directions) {
          for (let step=0; step<ring && positions.length<sorted.length; step++) {
            put(q,r);q+=dq;r+=dr;
          }
        }
      }
      const xs=positions.map(p=>p.x), ys=positions.map(p=>p.y);
      const minX=xs.reduce((a,b)=>Math.min(a,b)), minY=ys.reduce((a,b)=>Math.min(a,b));
      const width=Math.max(176,xs.reduce((a,b)=>Math.max(a,b))-minX+112);
      const height=ys.reduce((a,b)=>Math.max(a,b))-minY+134;
      for(const p of positions){p.x+=12-minX;p.y+=42-minY}
      return {width,height,groups:[{x:0,y:0,width,height,label:groupLabel(sorted,totals,tree.items.length),positions}]};
    }
    const [first,second] = node.children.map(pack);
    const gutter = aspect < .92 ? 23 : 36;
    const row = {width:first.width+second.width+gutter,height:Math.max(first.height,second.height)};
    const column = {width:Math.max(first.width,second.width),height:first.height+second.height+gutter};
    const fit = rect => Math.abs(Math.log(rect.width/rect.height/aspect));
    const horizontal = fit(row) <= fit(column) && (aspect >= .92 || row.width <= column.height * aspect);
    const size = horizontal ? row : column;
    const offset = (box, x, y) => box.groups.map(g => ({...g,x:g.x+x,y:g.y+y}));
    return {...size,groups:[
      ...offset(first,horizontal?0:(size.width-first.width)/2,horizontal?(size.height-first.height)/2:0),
      ...offset(second,horizontal?first.width+gutter:(size.width-second.width)/2,horizontal?(size.height-second.height)/2:first.height+gutter)
    ]};
  }
  return pack(tree);
}
