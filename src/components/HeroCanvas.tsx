'use client';

import React, { useEffect, useRef } from 'react';

const VERTEX_SHADER_SRC = `
attribute vec2 a_position;
varying vec2 v_uv;

void main() {
  v_uv = (a_position + 1.0) * 0.5;
  v_uv.y = 1.0 - v_uv.y;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER_SRC = `
precision highp float;

uniform sampler2D u_texture;
uniform vec2 u_resolution;
uniform vec2 u_image_resolution;
uniform vec2 u_mouse;
uniform float u_time;

varying vec2 v_uv;

vec3 gradeTealOrange(vec3 color) {
  // Enhanced brightness (+20%) and warm dusk lift
  vec3 lift = vec3(0.04, 0.03, 0.02);
  vec3 gamma = vec3(0.92, 0.95, 1.02);
  vec3 gain = vec3(1.18, 1.10, 1.02);
  
  vec3 c = pow(max(color + lift, 0.0), gamma) * gain;
  return clamp(c, 0.0, 1.0);
}

void main() {
  vec2 s = u_resolution / u_image_resolution;
  float scale = max(s.x, s.y);
  vec2 scaledSize = u_image_resolution * scale;
  vec2 offset = (u_resolution - scaledSize) * 0.5;
  vec2 uv = (gl_FragCoord.xy - offset) / scaledSize;

  // Sky area heat haze distortion in top 50%
  float screenY = gl_FragCoord.y / u_resolution.y;
  float skyFactor = smoothstep(0.45, 0.9, screenY);
  
  vec2 distortedUv = uv;
  if (skyFactor > 0.0) {
    float haze = sin(uv.y * 28.0 + u_time * 1.6) * cos(uv.x * 18.0 + u_time * 1.1) * 0.0016 * skyFactor;
    distortedUv.x += haze;
    distortedUv.y += haze * 0.5;
  }

  vec4 texColor = texture2D(u_texture, distortedUv);
  vec3 graded = gradeTealOrange(texColor.rgb);

  // Mouse-reactive warm light following cursor with heavy easing at low intensity
  vec2 mouseUv = u_mouse / u_resolution;
  vec2 normCoord = gl_FragCoord.xy / u_resolution;
  vec2 aspectVec = vec2(u_resolution.x / u_resolution.y, 1.0);
  float dist = length((normCoord - mouseUv) * aspectVec);
  
  float lightGlow = smoothstep(0.65, 0.0, dist) * 0.09;
  vec3 warmLight = vec3(1.0, 0.78, 0.48) * lightGlow;

  vec3 finalColor = graded + warmLight;
  gl_FragColor = vec4(finalColor, 1.0);
}
`;

export const HeroCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mediaQuery.matches || window.innerWidth < 640) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      powerPreference: 'high-performance',
    });
    if (!gl) return;

    let isDisposed = false;

    const createShader = (type: number, src: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vertShader = createShader(gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
    const fragShader = createShader(gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
    if (!vertShader || !fragShader) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vertShader);
    gl.attachShader(program, fragShader);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

    gl.useProgram(program);

    const positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uResolution = gl.getUniformLocation(program, 'u_resolution');
    const uImgResolution = gl.getUniformLocation(program, 'u_image_resolution');
    const uMouse = gl.getUniformLocation(program, 'u_mouse');
    const uTime = gl.getUniformLocation(program, 'u_time');
    const uTexture = gl.getUniformLocation(program, 'u_texture');

    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array([11, 15, 23, 255])
    );

    let isTextureLoaded = false;
    let imgNaturalWidth = 1024;
    let imgNaturalHeight = 575;

    const img = new Image();
    img.src = '/hero/court-bg.jpg';
    img.onload = () => {
      if (isDisposed) return;
      imgNaturalWidth = img.naturalWidth || 1024;
      imgNaturalHeight = img.naturalHeight || 575;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      isTextureLoaded = true;
    };

    let targetMouseX = window.innerWidth * 0.5;
    let targetMouseY = window.innerHeight * 0.4;
    let currentMouseX = targetMouseX;
    let currentMouseY = targetMouseY;

    const handleMouseMove = (e: MouseEvent) => {
      targetMouseX = e.clientX;
      targetMouseY = window.innerHeight - e.clientY;
    };
    window.addEventListener('mousemove', handleMouseMove, { passive: true });

    const resize = () => {
      if (isDisposed) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const width = canvas.clientWidth * dpr;
      const height = canvas.clientHeight * dpr;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
    };
    window.addEventListener('resize', resize, { passive: true });
    resize();

    let isIntersecting = true;
    const observer = new IntersectionObserver(([entry]) => {
      isIntersecting = entry.isIntersecting;
    });
    observer.observe(canvas);

    let animId: number;
    let startTime = performance.now();

    const render = (now: number) => {
      if (isDisposed) return;
      if (isIntersecting && !document.hidden && isTextureLoaded) {
        const elapsed = (now - startTime) * 0.001;

        currentMouseX += (targetMouseX - currentMouseX) * 0.04;
        currentMouseY += (targetMouseY - currentMouseY) * 0.04;

        gl.uniform2f(uResolution, canvas.width, canvas.height);
        gl.uniform2f(uImgResolution, imgNaturalWidth, imgNaturalHeight);
        gl.uniform2f(
          uMouse,
          currentMouseX * (canvas.width / canvas.clientWidth),
          currentMouseY * (canvas.height / canvas.clientHeight)
        );
        gl.uniform1f(uTime, elapsed);
        gl.uniform1i(uTexture, 0);

        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      isDisposed = true;
      cancelAnimationFrame(animId);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', resize);
      observer.disconnect();
      img.onload = null;
      gl.deleteProgram(program);
      gl.deleteShader(vertShader);
      gl.deleteShader(fragShader);
      gl.deleteBuffer(positionBuffer);
      gl.deleteTexture(texture);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none hidden sm:block object-cover"
      aria-hidden="true"
    />
  );
};
