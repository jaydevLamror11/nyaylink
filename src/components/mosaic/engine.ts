/** Tiny native renderer. Loaded only after the shell's accessibility/resource policy passes. */
import { MOSAIC_COLORS, VARIANT_NUMBER, WORDS, smoothstep, writeTile, type MosaicVariant, type MosaicScene } from './art';

export interface MosaicEngine {
  setActive(active: boolean): void;
  setVolume(value: number): void;
  setScene(scene: MosaicScene): void;
  destroy(): void;
}
interface Options { variant: MosaicVariant; renderer: 'auto' | 'canvas' | 'static'; scene?: MosaicScene; wordReveal?: boolean }
interface Raster {
  kind: 'webgl' | 'canvas';
  resize(columns: number, rows: number, masks: Uint8Array[]): void;
  draw(time: number, word: number, strength: number, volume: number, composition: number): void;
  gpu(): number | null;
  destroy(): void;
}
interface TimerExtension {
  TIME_ELAPSED_EXT: number; QUERY_RESULT_AVAILABLE_EXT: number; QUERY_RESULT_EXT: number; GPU_DISJOINT_EXT: number;
  createQueryEXT(): object | null;
  beginQueryEXT(target: number, query: object): void;
  endQueryEXT(target: number): void;
  getQueryObjectEXT(query: object, parameter: number): number | boolean;
  deleteQueryEXT(query: object): void;
}
const glColor = (hex: string) => `vec3(${hex.slice(1).match(/../g)!.map((v) => (parseInt(v, 16) / 255).toFixed(5)).join(',')})`;
const VERTEX = 'attribute vec2 a_position; void main(){ gl_Position=vec4(a_position,0.,1.); }';
const FRAGMENT = `
precision highp float;
uniform vec2 u_resolution; uniform vec2 u_grid;
uniform float u_time; uniform float u_variant; uniform float u_strength; uniform float u_volume;
uniform sampler2D u_mask;
void main(){
  vec2 pixel=vec2(gl_FragCoord.x/u_resolution.x,1.-gl_FragCoord.y/u_resolution.y);
  vec2 cell=floor(pixel*u_grid); vec2 uv=(cell+.5)/u_grid;
  float time=u_time+u_volume*.05;
  float warp=sin(uv.y*5.1+time*.09)*.13+sin(uv.x*4.3-uv.y*3.2+time*.065)*.075;
  float phase=(uv.x*.79+uv.y*.72+warp)*2.12+time*.014+u_variant*.13;
  float gd=abs(fract(phase-.18+.5)-.5);
  float id=abs(fract(phase-.58+.5)-.5);
  float gold=1.-smoothstep(.018,.105,gd);
  float ivory=1.-smoothstep(.012,.078,id);
  float halo=(1.-smoothstep(.07,.19,id))*.62;
  float level=clamp(.37+sin(uv.x*6.2+uv.y*4.1+warp*4.)*.19+sin(uv.x*13.4-uv.y*8.3+time*.07)*.12+sin(cell.x*.67+cell.y*.91)*.035,0.,.999);
  float pos=level*4.;
  vec3 color=mix(${glColor(MOSAIC_COLORS.deep)},${glColor(MOSAIC_COLORS.shadow)},clamp(pos,0.,1.));
  if(pos>=1.) color=mix(${glColor(MOSAIC_COLORS.shadow)},${glColor(MOSAIC_COLORS.forest)},clamp(pos-1.,0.,1.));
  if(pos>=2.) color=mix(${glColor(MOSAIC_COLORS.forest)},${glColor(MOSAIC_COLORS.green)},clamp(pos-2.,0.,1.));
  if(pos>=3.) color=mix(${glColor(MOSAIC_COLORS.green)},${glColor(MOSAIC_COLORS.moss)},clamp(pos-3.,0.,1.));
  color=mix(color,${glColor(MOSAIC_COLORS.sage)},halo);
  vec3 brass=mix(${glColor(MOSAIC_COLORS.gold)},${glColor(MOSAIC_COLORS.goldLight)},1.-smoothstep(.01,.065,gd));
  color=mix(color,brass,gold);
  color=mix(color,${glColor(MOSAIC_COLORS.ivory)},ivory);
  float alpha=1.-smoothstep(.98,1.,uv.x)*.25*(sin(cell.y*.8)*.5+.5);
  float letter=smoothstep(.16,.67,texture2D(u_mask,uv).r);
  color=mix(color,${glColor(MOSAIC_COLORS.deep)},u_strength*.9);
  color=mix(color,${glColor(MOSAIC_COLORS.ivory)},letter*u_strength);
  gl_FragColor=vec4(color,alpha);
}`;

function makeWebGL(canvas: HTMLCanvasElement, variant: MosaicVariant): Raster | null {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, depth: false, stencil: false,
    premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const shaders: WebGLShader[] = [];
  const buffers: WebGLBuffer[] = [];
  const textures: WebGLTexture[] = [];
  let program: WebGLProgram | null = null;
  const clean = () => {
    for (const shader of shaders) gl.deleteShader(shader);
    for (const buffer of buffers) gl.deleteBuffer(buffer);
    for (const texture of textures) gl.deleteTexture(texture);
    if (program) gl.deleteProgram(program);
  };
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    shaders.push(shader); gl.shaderSource(shader, source); gl.compileShader(shader);
    return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
  };
  const vertex = compile(gl.VERTEX_SHADER, VERTEX), fragment = compile(gl.FRAGMENT_SHADER, FRAGMENT);
  program = gl.createProgram();
  if (!vertex || !fragment || !program) { clean(); return null; }
  gl.attachShader(program, vertex); gl.attachShader(program, fragment); gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { clean(); return null; }
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  if (!buffer) { clean(); return null; }
  buffers.push(buffer); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'a_position');
  gl.enableVertexAttribArray(position); gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const uniforms = Object.fromEntries(['resolution','grid','time','variant','strength','volume','mask'].map((name) => [name, gl.getUniformLocation(program!, `u_${name}`)]));
  gl.uniform1f(uniforms.variant, VARIANT_NUMBER[variant]); gl.uniform1i(uniforms.mask, 0);
  const texture = gl.createTexture();
  if (!texture) { clean(); return null; }
  textures.push(texture); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  let cols = 1, rows = 1, masks: Uint8Array[] = [], currentWord = -1, count = 0;
  const timer = gl.getExtension('EXT_disjoint_timer_query') as TimerExtension | null;
  let query: object | null = null, gpuMs: number | null = null;
  return {
    kind: 'webgl',
    resize(columns, height, words) {
      cols = columns; rows = height; masks = words; currentWord = -1;
      // One fragment per half-tile, not one expensive noise calculation per display pixel.
      canvas.width = cols * 2; canvas.height = rows * 2;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uniforms.resolution, canvas.width, canvas.height); gl.uniform2f(uniforms.grid, cols, rows);
    },
    draw(time, word, strength, volume, composition) {
      if (query && timer && timer.getQueryObjectEXT(query, timer.QUERY_RESULT_AVAILABLE_EXT)) {
        if (!gl.getParameter(timer.GPU_DISJOINT_EXT)) gpuMs = Number(timer.getQueryObjectEXT(query, timer.QUERY_RESULT_EXT)) / 1e6;
        timer.deleteQueryEXT(query); query = null;
      }
      if (currentWord !== word) {
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, cols, rows, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, masks[word]);
        currentWord = word;
      }
      gl.uniform1f(uniforms.variant, composition);
      gl.uniform1f(uniforms.time, time); gl.uniform1f(uniforms.strength, strength); gl.uniform1f(uniforms.volume, volume);
      let measuring = false;
      if (timer && !query && count++ % 60 === 0) {
        query = timer.createQueryEXT();
        if (query) { timer.beginQueryEXT(timer.TIME_ELAPSED_EXT, query); measuring = true; }
      }
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      if (timer && measuring) timer.endQueryEXT(timer.TIME_ELAPSED_EXT);
    },
    gpu() { return gpuMs; },
    destroy() { if (query && timer) timer.deleteQueryEXT(query); clean(); },
  };
}

function makeCanvas(canvas: HTMLCanvasElement): Raster | null {
  const context = canvas.getContext('2d', { alpha: true });
  if (!context) return null;
  let cols = 1, rows = 1, masks: Uint8Array[] = [];
  let image = context.createImageData(1, 1);
  const deep = [6, 44, 32], ivory = [245, 240, 230];
  return {
    kind: 'canvas',
    resize(columns, height, words) {
      cols = columns; rows = height; masks = words; canvas.width = cols; canvas.height = rows;
      image = context.createImageData(cols, rows);
    },
    draw(time, word, strength, volume, composition) {
      const data = image.data, mask = masks[word];
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const index = y * cols + x, offset = index * 4;
        writeTile(data, offset, (x + .5) / cols, (y + .5) / rows, time + volume * .05, composition, x, y);
        if (strength > .001) {
          const letter = smoothstep(.16, .67, mask[index] / 255) * strength;
          for (let channel = 0; channel < 3; channel++) {
            const base = data[offset + channel] + (deep[channel] - data[offset + channel]) * strength * .9;
            data[offset + channel] = base + (ivory[channel] - base) * letter;
          }
        }
      }
      context.putImageData(image, 0, 0);
    },
    gpu() { return null; }, destroy() { context.clearRect(0, 0, cols, rows); },
  };
}

function wordMasks(cols: number, rows: number, family: string): Uint8Array[] {
  const canvas = document.createElement('canvas');
  canvas.width = cols * 4; canvas.height = rows * 4;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  const sampled = document.createElement('canvas'); sampled.width = cols; sampled.height = rows;
  const sample = sampled.getContext('2d', { willReadFrequently: true });
  if (!context || !sample) return WORDS.map(() => new Uint8Array(cols * rows));
  return WORDS.map((word) => {
    context.clearRect(0, 0, canvas.width, canvas.height);
    let size = canvas.height * .49;
    context.font = `600 ${size}px ${family}`;
    const width = context.measureText(word).width;
    if (width > canvas.width * .82) size *= canvas.width * .82 / width;
    context.font = `600 ${size}px ${family}`;
    context.fillStyle = '#fff'; context.textAlign = 'center'; context.textBaseline = 'middle';
    context.fillText(word, canvas.width / 2, canvas.height * .53);
    sample.clearRect(0, 0, cols, rows); sample.drawImage(canvas, 0, 0, cols, rows);
    const rgba = sample.getImageData(0, 0, cols, rows).data;
    const alpha = new Uint8Array(cols * rows);
    for (let i = 0; i < alpha.length; i++) alpha[i] = rgba[i * 4 + 3];
    return alpha;
  });
}

export async function createMosaicEngine(canvas: HTMLCanvasElement, host: HTMLElement, options: Options): Promise<MosaicEngine | null> {
  const fallback = host.querySelector<HTMLCanvasElement>('.mosaic-fallback');
  if (!fallback) return null;
  const family = getComputedStyle(host).getPropertyValue('--font-display').trim() || 'Georgia, serif';
  // Glyph-only loading: Hindi fonts are not fetched until the artwork actually needs Hindi glyphs.
  if (options.wordReveal !== false && document.fonts) await document.fonts.load(`600 96px ${family}`, WORDS.join(' ')).catch(() => []);
  let raster = options.renderer === 'canvas' ? null : makeWebGL(canvas, options.variant);
  raster ||= makeCanvas(fallback);
  if (!raster) return null;
  let destroyed = false, active = false, frozen = false, frame = 0, last = 0, lastDraw = 0;
  const initialScene = options.variant === 'paths' ? options.scene ?? 0 : VARIANT_NUMBER[options.variant];
  let sceneFrom = initialScene, sceneTo = initialScene, sceneValue = initialScene, sceneStarted = 0;
  let elapsed = 0, volume = 0, tileSize = 9;
  let overBudget = 0, iterations = 0;
  const samples: number[] = [];
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  host.dataset.mosaicDpr = String(dpr);
  host.dataset.mosaicRenderer = raster.kind;
  host.dataset.mosaicGpuMs = 'unavailable';
  host.dataset.mosaicCpuMeanMs = '0';
  host.dataset.mosaicCpuP95Ms = '0';
  host.dataset.mosaicEnhanced = 'true';

  const resize = () => {
    const rect = host.getBoundingClientRect();
    const cols = Math.max(12, Math.min(192, Math.ceil(rect.width / tileSize)));
    const rows = Math.max(10, Math.min(144, Math.ceil(rect.height / tileSize)));
    host.style.setProperty('--mosaic-motif-x', String(800 / Math.max(1, rect.width)));
    host.style.setProperty('--mosaic-motif-y', String((options.variant === 'flow' ? 640 : 480) / Math.max(1, rect.height)));
    raster!.resize(cols, rows, options.wordReveal === false ? WORDS.map(() => new Uint8Array(cols * rows)) : wordMasks(cols, rows, family));
    host.dataset.mosaicGrid = `${cols}x${rows}`;
  };
  const stop = () => { cancelAnimationFrame(frame); frame = 0; last = 0; lastDraw = 0; };
  const freeze = () => {
    frozen = true; active = false; stop(); observer.disconnect(); raster?.destroy();
    host.dataset.mosaicEnhanced = 'false'; host.dataset.mosaicActive = 'false';
    host.dataset.mosaicRenderer = 'static'; host.dataset.mosaicReason = 'performance-budget';
    host.dataset.mosaicWordActive = 'false';
  };
  const tick = (now: number) => {
    if (destroyed || !active || frozen) return;
    if (last) elapsed += Math.min(.08, (now - last) / 1000);
    last = now;
    if (!lastDraw || now - lastDraw >= 32) {
      lastDraw = now;
      const word = Math.floor(elapsed / 8) % WORDS.length;
      const phase = elapsed % 8;
      const strength = (options.wordReveal === false ? 0 : smoothstep(3.8, 4.4, phase)) * (1 - smoothstep(5.9, 6.6, phase));
      const started = performance.now();
      const sceneProgress = smoothstep(0, .6, elapsed - sceneStarted);
      sceneValue = sceneFrom + (sceneTo - sceneFrom) * sceneProgress;
      raster!.draw(elapsed + 2.5, word, strength, volume, sceneValue);
      const spent = performance.now() - started;
      if (iterations++ > 8) { samples.push(spent); if (samples.length > 90) samples.shift(); }
      host.dataset.mosaicWord = WORDS[word];
      const showingWord = String(strength > .2);
      if (host.dataset.mosaicWordActive !== showingWord) host.dataset.mosaicWordActive = showingWord;
      if (iterations % 30 === 0 && samples.length) {
        const mean = samples.reduce((a, b) => a + b, 0) / samples.length;
        const sorted = [...samples].sort((a, b) => a - b);
        const p95 = sorted[Math.floor((sorted.length - 1) * .95)];
        const gpu = raster!.gpu();
        host.dataset.mosaicCpuMeanMs = mean.toFixed(3); host.dataset.mosaicCpuP95Ms = p95.toFixed(3);
        host.dataset.mosaicGpuMs = gpu === null ? 'unavailable' : gpu.toFixed(3);
        overBudget = p95 > 2 || gpu !== null && gpu > 2 ? overBudget + 1 : 0;
        if (overBudget >= 3) {
          if (tileSize < 10) { tileSize = 10; resize(); samples.length = 0; overBudget = 0; }
          else { freeze(); return; }
        }
      }
    }
    frame = requestAnimationFrame(tick);
  };
  const onLost = (event: Event) => {
    event.preventDefault();
    if (destroyed || frozen) return;
    raster?.destroy();
    raster = makeCanvas(fallback);
    if (!raster) { freeze(); return; }
    tileSize = 9; samples.length = 0; overBudget = 0;
    host.dataset.mosaicRenderer = 'canvas'; host.dataset.mosaicGpuMs = 'unavailable'; resize();
  };
  canvas.addEventListener('webglcontextlost', onLost);
  const observer = new ResizeObserver(resize); observer.observe(host);
  resize();
  return {
    setActive(value) {
      if (destroyed) return;
      if (frozen) { host.dataset.mosaicReason = 'performance-budget'; host.dataset.mosaicActive = 'false'; return; }
      if (active === value) return;
      active = value; host.dataset.mosaicActive = String(active);
      if (active) { last = 0; frame = requestAnimationFrame(tick); } else stop();
    },
    setScene(value) {
      if (options.variant !== 'paths' || value === sceneTo) return;
      sceneFrom = sceneValue; sceneTo = value; sceneStarted = elapsed;
    },
    setVolume(value) { volume = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0)); },
    destroy() {
      if (destroyed) return;
      destroyed = true; stop(); observer.disconnect(); canvas.removeEventListener('webglcontextlost', onLost);
      if (!frozen) raster?.destroy();
    },
  };
}
