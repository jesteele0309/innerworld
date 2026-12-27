// Symmetric t-SNE (van der Maaten & Hinton, 2008). The worker receives numeric
// appearance measurements only. A fixed seed makes a repeated visit reproducible.
export const landmarkLimit = 192;

function squared(a, b) {
  let sum = 0;
  for (let d = 0; d < a.length; d++) sum += (a[d] - b[d]) ** 2;
  return sum;
}

export function affinities(rows, perplexity) {
  const n = rows.length, p = new Float64Array(n * n);
  const target = Math.log(perplexity);
  for (let i = 0; i < n; i++) {
    const distances = rows.map((r,j) => j === i ? Infinity : squared(rows[i],r));
    const closest = Math.min(...distances);
    let beta = 1, low = 0, high = Infinity;
    for (let iteration = 0; iteration < 48; iteration++) {
      let sum = 0, weighted = 0;
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        const gap = distances[j] - closest;
        const weight = Math.exp(-beta * gap);
        p[i*n+j] = weight; sum += weight; weighted += weight*gap;
      }
      const error = Math.log(sum) + beta*weighted/sum - target;
      if (Math.abs(error)<1e-6 || iteration===47) {
        for (let j=0; j<n; j++) p[i*n+j] /= sum;
        break;
      }
      if (error>0) { low=beta; beta=Number.isFinite(high)?(beta+high)/2:beta*2; }
      else { high=beta; beta=(low+beta)/2; }
    }
  }
  for (let i=0; i<n; i++) for (let j=0; j<i; j++) {
    const shared=(p[i*n+j]+p[j*n+i])/(2*n);
    p[i*n+j]=p[j*n+i]=shared;
  }
  return p;
}

function optimize(rows) {
  const n=rows.length;
  if (n<=2) return n===2?[[-.57,0,.12],[.57,0,-.12]]:rows.map(()=>[0,0,0]);
  const p=affinities(rows,Math.min(24,Math.max(1.25,(n-1)/4)));
  const y=new Float64Array(n*3), velocity=new Float64Array(n*3);
  const gradient=new Float64Array(n*3), gains=new Float64Array(n*3).fill(1);
  const kernel=new Float64Array(n*n);
  let seed=19883;
  for (let k=0;k<y.length;k++) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    y[k]=(seed/4294967296-.5)*.001;
  }
  for (let step=0;step<410;step++) {
    gradient.fill(0);
    let total=0;
    for (let i=0;i<n;i++) for (let j=0;j<i;j++) {
      const a=3*i,b=3*j;
      const w=1/(1+(y[a]-y[b])**2+(y[a+1]-y[b+1])**2+(y[a+2]-y[b+2])**2);
      kernel[i*n+j]=w; total+=2*w;
    }
    const exaggeration=step<70?4:1;
    for (let i=0;i<n;i++) for (let j=0;j<i;j++) {
      const w=kernel[i*n+j];
      const factor=4*(p[i*n+j]*exaggeration-w/total)*w;
      for(let d=0;d<3;d++){
        const force=factor*(y[3*i+d]-y[3*j+d]);
        gradient[3*i+d]+=force; gradient[3*j+d]-=force;
      }
    }
    for(let k=0;k<y.length;k++){
      gains[k]=Math.sign(velocity[k])!==Math.sign(gradient[k])?gains[k]+.2:Math.max(.01,gains[k]*.8);
      velocity[k]=(step<70?.5:.8)*velocity[k]-Math.max(7,n/10)*gains[k]*gradient[k];
      y[k]+=velocity[k];
    }
  }
  const center=[0,0,0];
  for(let k=0;k<y.length;k++)center[k%3]+=y[k]/n;
  const points=rows.map((_,i)=>center.map((v,d)=>y[3*i+d]-v));
  const radius=Math.max(1e-8,...points.map(pt=>Math.hypot(...pt)));
  return points.map(pt=>pt.map(v=>v/radius));
}

// Bound quadratic work on phones. Fit representative landmarks, then place
// each remaining image among its three closest landmarks in feature space.
export function embedFolio(rows) {
  if (rows.length<=landmarkLimit) return {points:optimize(rows),landmarks:rows.length};
  const nearest=new Float64Array(rows.length).fill(Infinity), indices=[];
  let next=0;
  for(let l=0;l<landmarkLimit;l++){
    indices.push(next);nearest[next]=-1;
    const last=rows[next];
    next=0;
    for(let i=0;i<rows.length;i++){
      nearest[i]=Math.min(nearest[i],squared(rows[i],last));
      if(nearest[i]>nearest[next])next=i;
    }
  }
  const anchors=optimize(indices.map(i=>rows[i]));
  const known=new Map(indices.map((index,i)=>[index,anchors[i]]));
  const points=rows.map((row,i)=>{
    if(known.has(i))return known.get(i);
    const closest=indices.map((index,j)=>({j,gap:squared(row,rows[index])})).sort((a,b)=>a.gap-b.gap).slice(0,3);
    const weights=closest.map(c=>1/Math.max(1e-8,c.gap)),sum=weights.reduce((a,b)=>a+b);
    return [0,1,2].map(d=>closest.reduce((v,c,k)=>v+anchors[c.j][d]*weights[k]/sum,0));
  });
  return {points,landmarks:indices.length};
}
