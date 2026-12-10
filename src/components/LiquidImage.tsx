import { useEffect, useRef, useState } from 'react';

/**
 * Animates a photo with a WebGL flow field: the colourful parts drift like liquid,
 * light contour lines travel across them and the pointer leaves a ripple.
 * Grey background pixels stay still (the warp is masked by colour saturation).
 * The plain <img> stays underneath for alt text, first paint and fallback:
 * no WebGL, reduced motion, or off-screen → nothing runs.
 */

const VERT = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const FRAG = `
precision mediump float;
uniform sampler2D u_img;
uniform vec2 u_res;
uniform vec2 u_imgSize;
uniform float u_time;
uniform vec2 u_mouse;
uniform float u_hover;
varying vec2 v_uv;

vec2 cover(vec2 uv) {
  float ra = u_res.x / u_res.y;
  float ri = u_imgSize.x / u_imgSize.y;
  vec2 s = ra > ri ? vec2(1.0, ri / ra) : vec2(ra / ri, 1.0);
  return (uv - 0.5) * s + 0.5;
}

float sat(vec3 c) { return max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)); }

void main() {
  vec2 uv = v_uv;
  float t = u_time;
  vec2 p = uv * 3.2;

  // two layers of domain-warped waves: slow, organic drift
  vec2 q = vec2(sin(p.y * 1.7 + t * 0.34) + sin(p.x * 1.3 - t * 0.22),
                cos(p.x * 1.9 - t * 0.28) + cos(p.y * 1.1 + t * 0.19));
  vec2 r = vec2(sin(p.x * 2.6 + q.y * 1.6 + t * 0.21),
                cos(p.y * 2.9 + q.x * 1.6 - t * 0.25));
  vec2 d = q * 0.009 + r * 0.012;

  // pointer ripple
  float aspect = u_res.x / u_res.y;
  vec2 dm = (uv - u_mouse) * vec2(aspect, 1.0);
  float dist = length(dm);
  d += (dm / (dist + 1e-4)) * sin(dist * 46.0 - t * 5.0) * 0.007 * exp(-dist * 5.5) * u_hover;

  vec3 base = texture2D(u_img, cover(uv)).rgb;
  float mask = smoothstep(0.05, 0.22, sat(base));
  vec3 col = texture2D(u_img, cover(uv + d * mask)).rgb;

  // thin light lines that follow the flow field and travel through the colour
  float field = (q.x + q.y) * 1.4 + r.x * 0.6;
  float f = fract(field - t * 0.12);
  float line = smoothstep(0.03, 0.0, abs(f - 0.5) - 0.004);
  float glow = smoothstep(0.16, 0.0, abs(f - 0.5));
  col = mix(col, col * 1.04 + 0.18, line * 0.55 * mask);
  col += vec3(0.55, 0.75, 1.0) * glow * 0.05 * mask;

  // iridescent sheen sweeping diagonally
  float band = sin((uv.x - uv.y) * 5.0 - t * 0.6) * 0.5 + 0.5;
  vec3 irid = 0.5 + 0.5 * cos(6.2831 * (band * 0.8 + t * 0.03 + vec3(0.0, 0.33, 0.67)));
  col += irid * 0.07 * mask * pow(band, 4.0);

  gl_FragColor = vec4(col, 1.0);
}`;

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
}

export function LiquidImage({ src, srcSet, sizes, alt }: { src: string; srcSet: string; sizes: string; alt: string }) {
  const imgRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const img = imgRef.current;
    const canvas = canvasRef.current;
    if (!img || !canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false });
    if (!gl) return;

    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return;
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const u = (n: string) => gl.getUniformLocation(prog, n);
    const uRes = u('u_res');
    const uImg = u('u_imgSize');
    const uTime = u('u_time');
    const uMouse = u('u_mouse');
    const uHover = u('u_hover');

    const tex = gl.createTexture();
    let ready = false;
    let raf = 0;
    let visible = true;
    const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, hover: 0, target: 0 };
    const start = performance.now();

    const upload = () => {
      if (!img.complete || !img.naturalWidth) return;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.uniform2f(uImg, img.naturalWidth, img.naturalHeight);
      ready = true;
      loop();
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.round(canvas.clientWidth * dpr);
      const h = Math.round(canvas.clientHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      gl.uniform2f(uRes, w, h);
    };

    let shown = false;
    const frame = (now: number) => {
      raf = 0;
      if (!ready || !visible || document.hidden) return;
      resize();
      mouse.x += (mouse.tx - mouse.x) * 0.08;
      mouse.y += (mouse.ty - mouse.y) * 0.08;
      mouse.hover += (mouse.target - mouse.hover) * 0.05;
      gl.uniform1f(uTime, (now - start) / 1000);
      gl.uniform2f(uMouse, mouse.x, mouse.y);
      gl.uniform1f(uHover, mouse.hover);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (!shown) {
        shown = true;
        setLive(true);
      }
      loop();
    };
    const loop = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    const host = canvas.parentElement!;
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      mouse.tx = (e.clientX - r.left) / r.width;
      mouse.ty = 1 - (e.clientY - r.top) / r.height;
      mouse.target = 1;
    };
    const onLeave = () => (mouse.target = 0);
    host.addEventListener('pointermove', onMove);
    host.addEventListener('pointerleave', onLeave);

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) loop();
    });
    io.observe(canvas);
    const onVis = () => !document.hidden && loop();
    document.addEventListener('visibilitychange', onVis);

    if (img.complete) upload();
    else img.addEventListener('load', upload, { once: true });

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerleave', onLeave);
      img.removeEventListener('load', upload);
    };
  }, []);

  return (
    <>
      <img ref={imgRef} src={src} srcSet={srcSet} sizes={sizes} alt={alt} />
      <canvas ref={canvasRef} className={`liquid${live ? ' live' : ''}`} aria-hidden="true" />
    </>
  );
}
