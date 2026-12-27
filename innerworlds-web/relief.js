import {readSurface} from './masterpieces.js';

const side=64;
export function surfaceOf(image,road){
 const sample=document.createElement('canvas');
 sample.width=sample.height=side;
 const ctx=sample.getContext('2d',{willReadFrequently:true});
 ctx.drawImage(image,0,0,side,side);
 const surface=readSurface(ctx.getImageData(0,0,side,side).data,side);
 if(road){
  // Place the cypress in front of the hills and let the road approach
  // the viewer. Feather the silhouette to keep the painted edges continuous.
  for(let i=0;i<surface.depth.length;i++){
   const x=i%side/(side-1),y=Math.floor(i/side)/(side-1);
   const tree=Math.exp(-(((x-.535)/(.065+.1*y))**4+((y-.38)/.396)**10));
   const ground=Math.max(0,(y-.53)/.47);
   const fade=Math.min(1,9*Math.min(x,y,1-x,1-y));
   surface.depth[i]=Math.min(1,.16*surface.depth[i]+fade*(.58*tree+.7*ground));
  }
 }
 return surface;
}

// Rays through the original picture plane place the sampled points at
// different distances. At zero camera offset the projection matches the image.
const vertex=`
 attribute vec3 point;
 uniform vec4 rect;
 uniform vec2 offset;
 varying vec2 uv;
 void main(){
  uv=point.xy;
  vec2 screen=(rect.xy+uv*rect.zw)*2.0-1.0;
  float w=1.0-point.z*.18;
  vec2 position=screen*w+offset*point.z;
  gl_Position=vec4(position.x,-position.y,0.0,w);
 }`;
const fragment=`
 precision mediump float;
 uniform sampler2D art;
 varying vec2 uv;
 void main(){ gl_FragColor=texture2D(art,uv); }`;

// Optional surface. Failure leaves the native image with the same camera path.
export function relief(canvas,image,depth,lost){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:false,depth:false,powerPreference:'low-power'});
 if(!gl)return null;
 function release(){gl.getExtension('WEBGL_lose_context')?.loseContext()}
 try{
  if(Math.max(image.naturalWidth,image.naturalHeight)>Math.min(4096,gl.getParameter(gl.MAX_TEXTURE_SIZE)))throw Error();
  const program=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
   const shader=gl.createShader(type);
   gl.shaderSource(shader,src);gl.compileShader(shader);
   gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error();
  gl.useProgram(program);
  const points=[],triangles=[];
  for(let i=0;i<depth.length;i++){
   const x=i%side,y=Math.floor(i/side);
   points.push(x/(side-1),y/(side-1),depth[i]);
   if(x&&y)triangles.push(i-side-1,i-side,i,i,i-1,i-side-1);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(points),gl.STATIC_DRAW);
  const attr=gl.getAttribLocation(program,'point');
  gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,3,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(triangles),gl.STATIC_DRAW);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
  if(gl.getError()!==gl.NO_ERROR)throw Error();
  const rect=gl.getUniformLocation(program,'rect'),offset=gl.getUniformLocation(program,'offset');
  canvas.addEventListener('webglcontextlost',lost,{once:true});
  return {
   draw(frame,w,h,dx,dy){
    const ratio=Math.min(devicePixelRatio,2,2048/Math.max(w,h));
    const width=Math.round(w*ratio),height=Math.round(h*ratio);
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
    gl.viewport(0,0,width,height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform4f(rect,frame.left/w,frame.top/h,frame.width/w,frame.height/h);
    gl.uniform2f(offset,dx/w,dy/h);
    gl.drawElements(gl.TRIANGLES,triangles.length,gl.UNSIGNED_SHORT,0);
   },
   dispose(){canvas.removeEventListener('webglcontextlost',lost);release()}
  };
 }catch{release();return null}
}
