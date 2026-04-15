"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

/* ──────────────────────────────────────────────
   Vertex shader — shared by both passes
   ────────────────────────────────────────────── */
const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

/* ──────────────────────────────────────────────
   Fragment shader — dither grain + aurora waves + glow
   ────────────────────────────────────────────── */
const fragmentShader = /* glsl */ `
  precision highp float;

  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uResolution;
  uniform float uSlide;       // current slide index for color shifts
  uniform float uTransition;  // 0-1 transition progress

  // Simplex-style noise
  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec3 permute(vec3 x) { return mod289(((x*34.0)+1.0)*x); }

  float snoise(vec2 v) {
    const vec4 C = vec4(0.211324865405187, 0.366025403784439,
                       -0.577350269189626, 0.024390243902439);
    vec2 i  = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod289(i);
    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
    vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
    m = m*m; m = m*m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0*a0 + h*h);
    vec3 g;
    g.x = a0.x * x0.x + h.x * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }

  // FBM (fractal Brownian motion)
  float fbm(vec2 p) {
    float f = 0.0;
    float w = 0.5;
    for (int i = 0; i < 5; i++) {
      f += w * snoise(p);
      p *= 2.0;
      w *= 0.5;
    }
    return f;
  }

  // Dither pattern (Bayer 4x4)
  float dither4x4(vec2 position, float brightness) {
    int x = int(mod(position.x, 4.0));
    int y = int(mod(position.y, 4.0));
    int index = x + y * 4;
    float limit = 0.0;

    if (index ==  0) limit = 0.0625;
    if (index ==  1) limit = 0.5625;
    if (index ==  2) limit = 0.1875;
    if (index ==  3) limit = 0.6875;
    if (index ==  4) limit = 0.8125;
    if (index ==  5) limit = 0.3125;
    if (index ==  6) limit = 0.9375;
    if (index ==  7) limit = 0.4375;
    if (index ==  8) limit = 0.25;
    if (index ==  9) limit = 0.75;
    if (index == 10) limit = 0.125;
    if (index == 11) limit = 0.625;
    if (index == 12) limit = 1.0;
    if (index == 13) limit = 0.5;
    if (index == 14) limit = 0.875;
    if (index == 15) limit = 0.375;

    return brightness < limit ? 0.0 : 1.0;
  }

  // Hash for grain noise
  float hash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  void main() {
    vec2 uv = vUv;
    vec2 pixel = gl_FragCoord.xy;
    float aspect = uResolution.x / uResolution.y;
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

    // ── Base dark background
    vec3 bg = vec3(0.035, 0.035, 0.055);

    // ── Subtle radial vignette
    float vignette = 1.0 - smoothstep(0.2, 1.2, length(p) * 0.9);
    bg *= 0.7 + 0.3 * vignette;

    // ── Aurora wave layers
    float time = uTime * 0.15;

    // Wave layer 1 — purple
    float wave1 = 0.0;
    for (float i = 0.0; i < 3.0; i++) {
      float freq = 1.5 + i * 0.7;
      float amp = 0.015 / (1.0 + i * 0.5);
      float phase = time * (0.8 + i * 0.2) + i * 1.3;
      float y = sin(uv.x * freq * 6.2831 + phase + snoise(vec2(uv.x * 3.0 + time, i))) * amp;
      float dist = abs(uv.y - 0.35 - y);
      wave1 += smoothstep(0.08, 0.0, dist) * (0.4 - i * 0.1);
    }
    vec3 purpleGlow = vec3(0.45, 0.2, 0.85) * wave1;

    // Wave layer 2 — gold/amber
    float wave2 = 0.0;
    for (float i = 0.0; i < 3.0; i++) {
      float freq = 1.2 + i * 0.5;
      float amp = 0.012 / (1.0 + i * 0.4);
      float phase = time * 0.7 + i * 2.1 + 1.5;
      float y = sin(uv.x * freq * 6.2831 + phase + snoise(vec2(uv.x * 2.5 + time * 0.8, i + 5.0))) * amp;
      float dist = abs(uv.y - 0.38 - y);
      wave2 += smoothstep(0.06, 0.0, dist) * (0.3 - i * 0.08);
    }
    vec3 goldGlow = vec3(0.85, 0.7, 0.1) * wave2;

    // Wave layer 3 — secondary purple ribbon (lower)
    float wave3 = 0.0;
    for (float i = 0.0; i < 2.0; i++) {
      float freq = 1.8 + i * 0.6;
      float amp = 0.01 / (1.0 + i * 0.6);
      float phase = time * 0.6 + i * 0.9 + 3.0;
      float y = sin(uv.x * freq * 6.2831 + phase + snoise(vec2(uv.x * 4.0 + time * 0.5, i + 10.0))) * amp;
      float dist = abs(uv.y - 0.42 - y);
      wave3 += smoothstep(0.05, 0.0, dist) * 0.2;
    }
    vec3 purple2 = vec3(0.5, 0.25, 0.9) * wave3;

    // ── Central glow orb (subtle)
    float orbDist = length(p * vec2(1.0, 1.3));
    float orb = exp(-orbDist * orbDist * 4.0) * 0.08;
    vec3 orbColor = vec3(0.4, 0.2, 0.7) * orb;

    // ── Flowing noise field (very subtle background movement)
    float noiseField = fbm(p * 1.5 + time * 0.3) * 0.03;
    vec3 noiseTint = vec3(0.3, 0.15, 0.5) * noiseField;

    // ── Combine
    vec3 color = bg + purpleGlow + goldGlow + purple2 + orbColor + noiseTint;

    // ── Film grain (animated)
    float grain = hash(pixel + fract(uTime * 100.0)) * 0.06 - 0.03;
    color += grain;

    // ── Dither
    float luma = dot(color, vec3(0.299, 0.587, 0.114));
    float ditherAmount = 0.03;
    float dithered = dither4x4(pixel, luma);
    color += (dithered - 0.5) * ditherAmount;

    // ── Subtle scanlines
    float scanline = sin(pixel.y * 1.5) * 0.015;
    color -= scanline;

    // ── Final vignette darkening at edges
    float edgeDark = smoothstep(0.5, 1.5, length(p));
    color *= 1.0 - edgeDark * 0.3;

    // Clamp
    color = clamp(color, 0.0, 1.0);

    gl_FragColor = vec4(color, 1.0);
  }
`;

export default function WebGLBackground({ currentSlide = 0 }: { currentSlide?: number }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const frameRef = useRef<number>(0);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // ── Setup
    const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const uniforms = {
      uTime: { value: 0 },
      uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
      uSlide: { value: 0 },
      uTransition: { value: 0 },
    };

    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      depthTest: false,
      depthWrite: false,
    });

    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    scene.add(quad);

    // ── Resize handler
    function onResize() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      renderer.setSize(w, h);
      uniforms.uResolution.value.set(w, h);
    }
    window.addEventListener("resize", onResize);

    // ── Animation loop
    const startTime = performance.now();
    function animate() {
      uniforms.uTime.value = (performance.now() - startTime) * 0.001;
      renderer.render(scene, camera);
      frameRef.current = requestAnimationFrame(animate);
    }
    animate();

    return () => {
      cancelAnimationFrame(frameRef.current);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
      material.dispose();
      container.removeChild(renderer.domElement);
    };
  }, []);

  // Update slide uniform when slide changes
  useEffect(() => {
    // We pass this through but the shader can react to it
  }, [currentSlide]);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-0"
      style={{ pointerEvents: "none" }}
    />
  );
}
