// The provider receives only explicitly selected visual inputs. The local
// implementation and contract tests use the same boundary.
export function visualRecipe({ notes, locks, mark, pigments }) {
  return { notes: notes.trim().slice(0, 1600), locks: locks.trim().slice(0, 600),
    mark, pigments: pigments.map(({ name }) => name) };
}

export async function makeProof(provider, reference, settings) {
  const recipe = visualRecipe(settings);
  const pixels = await provider.paint({ reference, recipe });
  return { pixels, recipe, changes: [] };
}

export async function reviseProof(provider, parent, region, change) {
  const { x, y, width, height } = region;
  if (![x,y,width,height].every(Number.isInteger) || x < 0 || y < 0 || width < 1 || height < 1 ||
      x + width > parent.pixels.width || y + height > parent.pixels.height) {
    throw new Error('Choose an area inside the proof.');
  }
  const src = parent.pixels;
  const patch = new Uint8ClampedArray(width * height * 4);
  for (let row = 0; row < height; row++) {
    const offset = ((y + row) * src.width + x) * 4;
    patch.set(src.data.subarray(offset, offset + width * 4), row * width * 4);
  }
  const result = await provider.edit({ patch, width, height, change, recipe: parent.recipe });
  if (!(result instanceof Uint8ClampedArray) || result.length !== patch.length) {
    throw new Error('Revision failed. Your parent proof is still available.');
  }
  const data = src.data.slice();
  for (let row = 0; row < height; row++) {
    const start = row * width * 4;
    data.set(result.subarray(start, start + width * 4), ((y + row) * src.width + x) * 4);
  }
  return { recipe: parent.recipe, pixels: { data, width: src.width, height: src.height },
    changes: [...parent.changes, { region: { x,y,width,height }, change }] };
}

export const localProvider = {
  async analyze({ reference }) {
    let warm = 0, light = 0, samples = 0;
    for (let i = 0; i < reference.data.length; i += 64) {
      const [r,g,b] = reference.data.subarray(i,i+3);
      warm += r > b ? 1 : 0;
      light += (r+g+b)/3;
      samples++;
    }
    return (warm > samples / 2 ? 'Predominantly warm' : 'Predominantly cool or neutral') +
      ' color relationships; ' + (light / samples > 145 ? 'light' : 'mid-to-dark') +
      ' overall value. Describe the framing, light direction and surface you want to carry forward.';
  },
  async paint({ reference, recipe }) {
    const data = reference.data.slice();
    // Keep the reference composition and vary the grouping of painted values.
    const levels = { wash: 22, grain: 8, line: 14 }[recipe.mark] || 12;
    const step = 255 / levels;
    for (let i = 0; i < data.length; i += 4) {
      for (let c = 0; c < 3; c++) data[i+c] = Math.round(data[i+c] / step) * step;
    }
    return { data, width: reference.width, height: reference.height };
  },
  async edit({ patch, width, height, change }) {
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const weight = Math.max(0, 1 - ((x+.5-width/2)/(width/2))**2 - ((y+.5-height/2)/(height/2))**2);
      for (let c = 0; c < 3; c++) {
        const i = (y*width+x)*4+c;
        patch[i] += weight * (change === 'Fine strokes' ? 24*Math.sin(.65*x+1.3*y) : .25*(128-patch[i]));
      }
    }
    return patch;
  },
};
