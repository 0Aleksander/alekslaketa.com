// One small WebGL layer that draws engraved plates. Each plate is a greyscale picture; the
// shader inks it in two brand colours and sharpens the lines when the camera is close.
export const COBALT = [22 / 255, 45 / 255, 226 / 255];
export const CREAM = [245 / 255, 239 / 255, 224 / 255];
export const BLACK = [0, 0, 0];

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const range = (v, a, b) => clamp((v - a) / (b - a));
export const smooth = (t) => t * t * (3 - 2 * t);

const VS = `attribute vec2 a;uniform vec4 r;uniform vec2 v;uniform float flip;varying vec2 u;
void main(){u=vec2(flip>.5?1.-a.x:a.x,a.y);vec2 p=(r.xy+a*r.zw)/v*2.-1.;gl_Position=vec4(p.x,-p.y,0,1);}`;

const FS = `precision highp float;varying vec2 u;uniform sampler2D t,m;uniform float hasMask,mag,part,fade;uniform vec2 size;
uniform vec3 ink,paper,mInk,mPaper,ring;uniform vec4 c;uniform vec4 b;uniform float ringW,rim;
vec4 cubic(float x){float x2=x*x,x3=x2*x;return vec4(-x3+3.*x2-3.*x+1.,3.*x3-6.*x2+4.,-3.*x3+3.*x2+3.*x+1.,x3)/6.;}
float soft(vec2 uv){vec2 q=uv*size-.5,f=fract(q);q-=f;vec4 x=cubic(f.x),y=cubic(f.y);
vec4 s=vec4(x.x+x.y,x.z+x.w,y.x+y.y,y.z+y.w);vec4 o=vec4(q.x-.5,q.x+1.5,q.y-.5,q.y+1.5)+vec4(x.y,x.w,y.y,y.w)/s;o/=size.xxyy;
float sx=s.x/(s.x+s.y),sy=s.z/(s.z+s.w);
return mix(mix(texture2D(t,o.yw).r,texture2D(t,o.xw).r,sx),mix(texture2D(t,o.yz).r,texture2D(t,o.xz).r,sx),sy);}
void main(){vec2 px=gl_FragCoord.xy;float al=1.;
if(c.w>.5){float d=c.z-distance(px,c.xy);al=clamp(d+.5,0.,1.);if(rim>0.)al*=1.-smoothstep(rim-.7,rim+.7,d);if(al<=0.)discard;}
vec4 mk=hasMask>.5?texture2D(m,u):vec4(1.,0.,0.,1.);
float inside=step(0.,u.x)*step(u.x,1.)*step(0.,u.y)*step(u.y,1.);
float g=mag>1.2?soft(u):texture2D(t,u,-.35).r;
float w=mag>1.2?clamp(.55/mag,.04,.5):.5;g=mag>1.2?smoothstep(.5-w,.5+w,g):g;
float man=smoothstep(.3,.7,mk.g),a=smoothstep(.3,.7,mk.r)*inside;
vec3 col=mix(mix(ink,paper,g),mix(mInk,mPaper,g),man);
if(part>.5){col=mix(b.rgb,col,a);a=1.;}
if(c.w>.5&&ringW>0.){float d=c.z-distance(px,c.xy);col=mix(ring,col,smoothstep(ringW-.7,ringW+.7,d));}
a*=al*fade;gl_FragColor=vec4(col*a,a);}`;

export function createStage(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
  if (!hp || !hp.precision) return null;
  const webp = gl.getExtension('EXT_texture_filter_anisotropic');
  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(prog)); return null; }
  gl.useProgram(prog);
  const U = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (o[k] = gl.getUniformLocation(prog, k))) });
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.uniform1i(U.t, 0); gl.uniform1i(U.m, 1);

  const pot = (n) => (n & (n - 1)) === 0;
  const maxSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  async function texture(url, format, mips) {
    const img = new Image(); img.decoding = 'async'; img.src = url; await img.decode();
    let src = img, w = img.naturalWidth, h = img.naturalHeight;
    if (mips && !(pot(w) && pot(h))) {
      // WebGL 1 only mipmaps power-of-two pictures, so stretch to the nearest size up.
      const c = document.createElement('canvas');
      c.width = Math.min(maxSize, 2 ** Math.round(Math.log2(w) + 0.2)); c.height = Math.min(maxSize, 2 ** Math.round(Math.log2(h) + 0.2));
      const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height); src = c; w = c.width; h = c.height;
    }
    const tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, format, format, gl.UNSIGNED_BYTE, src);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (mips) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (webp) gl.texParameterf(gl.TEXTURE_2D, webp.TEXTURE_MAX_ANISOTROPY_EXT, 4); }
    else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    return { tex, w, h };
  }
  /** units: the plate's size in its own drawing units, so scenes never deal in texture pixels. */
  async function plate(url, units, maskUrl) {
    const [t, m] = await Promise.all([texture(url, gl.LUMINANCE, true), maskUrl ? texture(maskUrl, gl.RGB, false) : null]);
    return { t, m, units };
  }
  let W = 0, H = 0, dpr = 1;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const d = Math.min(2, window.devicePixelRatio || 1);
    if (w !== W || h !== H || d !== dpr) { W = w; H = h; dpr = d; canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); gl.viewport(0, 0, canvas.width, canvas.height); }
    return { w: W, h: H };
  }
  const v3 = (k, c) => gl.uniform3f(U[k], c[0], c[1], c[2]);
  function clear(c) { gl.clearColor(...(c ? [...c, 1] : [0, 0, 0, 0])); gl.clear(gl.COLOR_BUFFER_BIT); }
  /** x, y: top left on screen; k: screen px per unit. circle clips it; field fills around the plate. */
  function draw(p, { x, y, k, ink, paper, manInk = ink, manPaper = paper, flip = false, circle = null, field = null, ring = 0, fade = 1 }) {
    let w = p.units[0] * k, h = p.units[1] * k;
    if (!field && (x > W || y > H || x + w < 0 || y + h < 0)) return;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, p.t.tex);
    if (p.m) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, p.m.tex); }
    gl.uniform2f(U.v, W, H); gl.uniform4f(U.r, x, y, w, h); gl.uniform2f(U.size, p.t.w, p.t.h);
    gl.uniform1f(U.hasMask, p.m ? 1 : 0); gl.uniform1f(U.flip, flip ? 1 : 0); gl.uniform1f(U.mag, (w * dpr) / p.t.w);
    v3('ink', ink); v3('paper', paper); v3('mInk', manInk); v3('mPaper', manPaper);
    gl.uniform1f(U.part, 0); gl.uniform1f(U.fade, fade);
    if (circle) gl.uniform4f(U.c, circle.x * dpr, canvas.height - circle.y * dpr, circle.r * dpr, 1); else gl.uniform4f(U.c, 0, 0, 0, 0);
    gl.uniform1f(U.ringW, ring * dpr); v3('ring', field || ink);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  /** A flat colour, optionally clipped to a circle: the page's own blue. */
  function flat(p, col, circle) {
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, p.t.tex); gl.uniform2f(U.v, W, H); gl.uniform4f(U.r, 0, 0, W, H); gl.uniform1f(U.hasMask, 0); gl.uniform1f(U.mag, 1); gl.uniform1f(U.part, 0); gl.uniform1f(U.ringW, 0); gl.uniform1f(U.fade, 1);
    v3('ink', col); v3('paper', col); v3('mInk', col); v3('mPaper', col);
    if (circle) gl.uniform4f(U.c, circle.x * dpr, canvas.height - circle.y * dpr, circle.r * dpr, 1); else gl.uniform4f(U.c, 0, 0, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  /** Just the rim of the circle, drawn last so the world never melts into the fire behind it. */
  function ring(p, col, circle, width) {
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, p.t.tex); gl.uniform1f(U.rim, width * dpr); flat(p, col, circle); gl.uniform1f(U.rim, 0);
  }
  return { gl, ring, plate, resize, clear, draw, flat };
}

/** Runs render(p, w, h) whenever the scroll position or the screen changes. Native scroll only. */
export function drive(section, stage, render) {
  let last = -1, lw = 0, lh = 0, dirty = true, on = true, raf = 0;
  const tick = () => {
    raf = 0; if (!on) return;
    const r = section.getBoundingClientRect(), pin = section.firstElementChild.clientHeight;
    const p = clamp(-r.top / Math.max(1, r.height - pin)); const { w, h } = stage.resize();
    if (dirty || p !== last || w !== lw || h !== lh) { last = p; lw = w; lh = h; dirty = false; render(p, w, h); }
  };
  const ask = () => { if (!raf) raf = requestAnimationFrame(tick); };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', () => { dirty = true; ask(); });
  new IntersectionObserver((e) => { on = e[e.length - 1].isIntersecting; if (on) { dirty = true; ask(); } }).observe(section);
  ask();
  return () => { dirty = true; ask(); };
}

/** The opening picture, the same in both versions. Returns where the engraved world sits. */
export function opening(w, h) {
  const tall = w / h < 1.05;
  const D = tall ? { W: 390, H: 844, x: 24, y: 196, k: 0.52 } : { W: 1440, H: 900, x: 610, y: -104, k: 0.8 };
  return place(D, w, h, tall);
}
/** Design position to screen position. The man (220 units in) keeps his place across the width. */
export function place(D, w, h, tall) {
  const DW = tall ? 390 : 1440, DH = tall ? 844 : 900, sh = h / DH, k = D.k * sh, man = (D.x + 220 * D.k) * (w / DW);
  return { x: man - 220 * k, y: D.y * sh, k, tall };
}
/** Loose pieces of sky in front of the words. depth above 1 is nearer than the world. */
export function shards(els, w, h, tall) {
  const L = tall ? [[44, 356, 72, 14, 1.5], [250, 366, 58, -18, 1.9], [330, 40, 64, 30, 1.7], [-20, 668, 54, 60, 2.2]] : [[742, 118, 116, 16, 1.5], [932, -4, 88, -20, 1.8], [634, 336, 74, 14, 2.1], [40, 730, 96, 44, 2.6]];
  const DW = tall ? 390 : 1440, DH = tall ? 844 : 900, s = h / DH;
  return els.map((el, i) => { const [x, y, size, rot, depth] = L[i]; return { el, x: x * (w / DW), y: y * s, size: size * s, rot, depth }; });
}
