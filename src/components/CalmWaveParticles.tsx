"use client";

import React, { useEffect, useRef } from "react";

interface WaveSwell {
  currentRatio: number;
  targetRatio: number;
  minRatio: number;
  maxRatio: number;
  swellTimer: number;
  swellDuration: number;
}

interface CalmWaveParticlesProps {
  dimmed?: boolean;
}

const VERTEX_SHADER = `
  attribute vec2 a_position;
  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision highp float;

  uniform vec2 u_resolution;
  uniform float u_dpr;
  uniform float u_time;
  uniform float u_w1Ratio;
  uniform float u_w2Ratio;
  uniform float u_w3Ratio;

  // High-frequency hash for crisp stipple / particulate grains
  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  // Smooth value noise for organic wave-front curvature and swell modulation
  float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash12(i);
    float b = hash12(i + vec2(1.0, 0.0));
    float c = hash12(i + vec2(0.0, 1.0));
    float d = hash12(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  // Multi-scale organic stipple grain matching fine particulate gradient texture
  float stippleNoise(vec2 px) {
    vec2 cell1 = floor(px / 1.5);
    vec2 cell2 = floor((px + vec2(0.75, 0.45)) / 2.25);
    float n1 = hash12(cell1);
    float n2 = hash12(cell2 + 41.7);
    return mix(n1, n2, 0.42);
  }

  // Beach swash displacement function:
  // Washes smoothly downward toward the bottom seashore, pauses softly, then recedes back upward
  // before the next calming succession arrives.
  float beachSwashFlow(float x, float t, float netAdvance, float surgeAmp, float freq, float phaseLag) {
    float localT = t * freq + phaseLag + sin(x * 0.0014) * 0.45;
    // Asymmetric oscillation: brisker gentle wash down, softer slower pull-back
    float osc = sin(localT + 0.28 * sin(localT));
    return t * netAdvance + surgeAmp * osc;
  }

  // Instantaneous velocity (+ downward onto shore, - upward receding back)
  float beachSwashVelocity(float x, float t, float netAdvance, float surgeAmp, float freq, float phaseLag) {
    float localT = t * freq + phaseLag + sin(x * 0.0014) * 0.45;
    float dOsc = cos(localT + 0.28 * sin(localT)) * (1.0 + 0.28 * cos(localT));
    return netAdvance + surgeAmp * freq * dOsc;
  }

  // Aerial ocean swell field moving toward the bottom seashore with surge-and-recede kinematics
  float aerialBeachWave(
    vec2 cssCoord,
    float h,
    vec2 dir,
    float wavelength,
    float netAdvance,
    float surgeAmp,
    float freq,
    float phaseLag,
    float warpAmp,
    float sharpness
  ) {
    // Organic S-curve bending along each wave crest as seen from the sky
    float curve =
      sin(cssCoord.x * 0.0018 + u_time * 0.14) * warpAmp +
      (valueNoise(vec2(cssCoord.x * 0.0026, cssCoord.y * 0.0038 - u_time * 0.08)) - 0.5) * warpAmp * 1.35;

    // Gentle aerial foreshortening toward the bottom seashore
    float ny = clamp(cssCoord.y / max(1.0, h), 0.0, 1.0);
    float perspY = pow(ny, 0.85) * h;

    float proj = dot(vec2(cssCoord.x, perspY), dir) + curve;
    float k = 6.2831853 / max(28.0, wavelength);
    float flow = beachSwashFlow(cssCoord.x, u_time, netAdvance, surgeAmp, freq, phaseLag);

    // Positive flow moves wave crest DOWNWARD (toward bottom shore); negative flow RECEDES upward
    float wave = 0.5 + 0.5 * sin(proj * k - flow);
    return pow(wave, sharpness);
  }

  // Curved shoreline envelope that washes down toward bottom and gently recedes back in succession
  float shorelineY(float x, float h, float ratio, float phaseLag, float swashPx) {
    float base = h * (1.0 - ratio);
    float broadArc = sin(x * 0.0016 + u_time * 0.22 + phaseLag) * 18.0;
    float crossRipple = sin(x * 0.0039 - u_time * 0.18 + phaseLag * 1.7) * 9.0;
    float organic = (valueNoise(vec2(x * 0.0025 + u_time * 0.07, phaseLag * 3.1)) - 0.5) * 20.0;

    // Tidal swash: pushes shoreline downward toward bottom edge, then draws back upward softly
    float localT = u_time * 0.88 + phaseLag + sin(x * 0.0013) * 0.55;
    float swash = sin(localT + 0.25 * sin(localT)) * swashPx;
    return base + broadArc + crossRipple + organic + swash;
  }

  // Converts continuous wave density into crisp stippled particulate gradient
  float stippleMask(float density, vec2 cssCoord, float grainScale, vec2 orbitalShift) {
    float eased = pow(clamp(density, 0.0, 1.0), 1.25);
    vec2 grainCoord = cssCoord * grainScale + orbitalShift;
    float n = stippleNoise(grainCoord);
    float grain = smoothstep(n - 0.15, n + 0.15, eased);
    float wash = eased * eased * 0.30;
    return clamp(mix(wash, max(grain, wash), 0.88), 0.0, 1.0);
  }

  void main() {
    vec2 cssCoord = vec2(gl_FragCoord.x / u_dpr, (u_resolution.y - gl_FragCoord.y) / u_dpr);
    float h = u_resolution.y / u_dpr;
    float ny = clamp(cssCoord.y / max(1.0, h), 0.0, 1.0);

    // Calming beach wave trains: wash down toward bottom shore, then recede upward softly before next wave
    float swellPrimary = aerialBeachWave(
      cssCoord, h, normalize(vec2(0.12, 0.993)), 130.0,
      0.24, 1.15, 0.88, 0.0, 26.0, 2.8
    );
    float swellCross = aerialBeachWave(
      cssCoord, h, normalize(vec2(-0.18, 0.984)), 170.0,
      0.18, 0.95, 0.72, 1.6, 28.0, 2.4
    );
    float swellShore = aerialBeachWave(
      cssCoord, h, normalize(vec2(0.05, 0.999)), 78.0,
      0.28, 1.25, 0.88, 0.4, 16.0, 2.2
    );

    // Natural variation in foamy crest brightness along the shore & wave width
    float foamPatch = valueNoise(vec2(cssCoord.x * 0.0042 - u_time * 0.12, cssCoord.y * 0.0055));
    float crestMask = mix(0.48, 1.15, foamPatch);

    // Shoreline / surf depth envelopes that breathe down and recede back smoothly
    float yDeep = shorelineY(cssCoord.x, h, u_w1Ratio, 0.4, 18.0);
    float yMid  = shorelineY(cssCoord.x, h, u_w2Ratio, 1.8, 24.0);
    float ySurf = shorelineY(cssCoord.x, h, u_w3Ratio, 3.1, 28.0);

    float bandDeep = clamp((cssCoord.y - (yDeep - h * 0.18)) / max(1.0, h * 0.62), 0.0, 1.0);
    float bandMid  = clamp((cssCoord.y - (yMid  - h * 0.14)) / max(1.0, h * 0.52), 0.0, 1.0);
    float bandSurf = clamp((cssCoord.y - (ySurf - h * 0.10)) / max(1.0, h * 0.42), 0.0, 1.0);

    float dDeep = clamp(bandDeep * 0.50 + swellCross * smoothstep(0.02, 0.65, bandDeep) * 0.50 * crestMask, 0.0, 1.0);
    float dMid  = clamp(bandMid  * 0.54 + swellPrimary * smoothstep(0.04, 0.58, bandMid) * 0.58 * crestMask, 0.0, 1.0);
    float dSurf = clamp(
      pow(bandSurf, 1.12) * 0.74 +
      (swellPrimary * 0.54 + swellShore * 0.30) * smoothstep(0.02, 0.48, bandSurf) * 0.50 * crestMask,
      0.0,
      1.0
    );

    // Orbital grain motion: stipple particles drift downward with wash and pull slightly upward in backwash
    float flowPrimary = beachSwashFlow(cssCoord.x, u_time, 0.24, 1.15, 0.88, 0.0);
    float flowCross   = beachSwashFlow(cssCoord.x, u_time, 0.18, 0.95, 0.72, 1.6);
    float velPrimary  = beachSwashVelocity(cssCoord.x, u_time, 0.24, 1.15, 0.88, 0.0);

    vec2 orbital1 = vec2(u_time * 2.5, -flowCross * 9.0);
    vec2 orbital2 = vec2(-u_time * 3.0, -flowPrimary * 11.0 - velPrimary * 3.0);
    vec2 orbital3 = vec2(u_time * 1.8, -flowPrimary * 13.0 - velPrimary * 4.0);

    float p1 = stippleMask(dDeep, cssCoord, 0.92, orbital1) * smoothstep(0.0, 0.12, bandDeep);
    float p2 = stippleMask(dMid,  cssCoord, 1.02, orbital2) * smoothstep(0.0, 0.12, bandMid);
    float p3 = stippleMask(dSurf, cssCoord, 1.10, orbital3) * smoothstep(0.0, 0.10, bandSurf);

    // Current lighter-blue palette: rgb(165,214,255), rgb(194,228,255), rgb(219,240,255)
    vec3 col1 = vec3(165.0, 214.0, 255.0) / 255.0;
    vec3 col2 = vec3(194.0, 228.0, 255.0) / 255.0;
    vec3 col3 = vec3(219.0, 240.0, 255.0) / 255.0;

    float a1 = p1 * 0.42;
    float a2 = p2 * 0.56;
    float a3 = p3 * 0.72;

    vec3 rgb = col1 * a1;
    float alpha = a1;

    rgb = col2 * a2 + rgb * (1.0 - a2);
    alpha = a2 + alpha * (1.0 - a2);

    rgb = col3 * a3 + rgb * (1.0 - a3);
    alpha = a3 + alpha * (1.0 - a3);

    // Smooth fade at top canvas boundary into #529cff
    float topFade = smoothstep(0.0, 52.0, cssCoord.y) * smoothstep(0.02, 0.25, ny + 0.12);
    alpha *= topFade;
    rgb *= topFade;

    gl_FragColor = vec4(rgb, alpha);
  }
`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * Ambient ocean-inspired lighter-blue particulate stipple wave canvas.
 * Simulates calm aerial sea swells washing down toward the bottom beach shore and softly receding in calming successions.
 */
export default function CalmWaveParticles({ dimmed = false }: CalmWaveParticlesProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const swells: WaveSwell[] = [
      { currentRatio: 0.46, targetRatio: 0.54, minRatio: 0.36, maxRatio: 0.66, swellTimer: 0, swellDuration: 6.5 },
      { currentRatio: 0.35, targetRatio: 0.43, minRatio: 0.26, maxRatio: 0.56, swellTimer: 2.2, swellDuration: 5.4 },
      { currentRatio: 0.23, targetRatio: 0.31, minRatio: 0.16, maxRatio: 0.42, swellTimer: 4.1, swellDuration: 4.8 },
    ];

    function updateSwells(dt: number) {
      for (const w of swells) {
        w.swellTimer += dt;
        if (w.swellTimer >= w.swellDuration) {
          w.swellTimer = 0;
          w.swellDuration = 4.2 + Math.random() * 4.5;
          w.targetRatio = w.minRatio + Math.random() * (w.maxRatio - w.minRatio);
        }
        w.currentRatio += (w.targetRatio - w.currentRatio) * Math.min(1, dt * 0.52);
      }
    }

    const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
    if (gl) {
      const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
      const program = vs && fs ? gl.createProgram() : null;

      if (program && vs && fs) {
        gl.attachShader(program, vs);
        gl.attachShader(program, fs);
        gl.linkProgram(program);

        if (gl.getProgramParameter(program, gl.LINK_STATUS)) {
          gl.useProgram(program);

          const buffer = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
          gl.bufferData(
            gl.ARRAY_BUFFER,
            new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
            gl.STATIC_DRAW
          );

          const posLoc = gl.getAttribLocation(program, "a_position");
          gl.enableVertexAttribArray(posLoc);
          gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

          const uRes = gl.getUniformLocation(program, "u_resolution");
          const uDpr = gl.getUniformLocation(program, "u_dpr");
          const uTime = gl.getUniformLocation(program, "u_time");
          const uW1 = gl.getUniformLocation(program, "u_w1Ratio");
          const uW2 = gl.getUniformLocation(program, "u_w2Ratio");
          const uW3 = gl.getUniformLocation(program, "u_w3Ratio");

          let dpr = 1;
          const resize = () => {
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
            const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
            canvas.width = w;
            canvas.height = h;
            gl.viewport(0, 0, w, h);
          };

          resize();
          window.addEventListener("resize", resize);

          let animId = 0;
          let lastTime = performance.now();
          let elapsed = 0;

          const renderWebGL = (now: number) => {
            const dt = Math.min((now - lastTime) / 1000, 0.05);
            lastTime = now;

            if (!document.hidden) {
              elapsed += dt;
              updateSwells(dt);

              gl.clearColor(0, 0, 0, 0);
              gl.clear(gl.COLOR_BUFFER_BIT);
              gl.uniform2f(uRes, canvas.width, canvas.height);
              gl.uniform1f(uDpr, dpr);
              gl.uniform1f(uTime, elapsed);
              gl.uniform1f(uW1, swells[0].currentRatio);
              gl.uniform1f(uW2, swells[1].currentRatio);
              gl.uniform1f(uW3, swells[2].currentRatio);
              gl.drawArrays(gl.TRIANGLES, 0, 6);
            }

            animId = requestAnimationFrame(renderWebGL);
          };

          animId = requestAnimationFrame(renderWebGL);

          return () => {
            window.removeEventListener("resize", resize);
            cancelAnimationFrame(animId);
            gl.deleteProgram(program);
            gl.deleteShader(vs);
            gl.deleteShader(fs);
            gl.deleteBuffer(buffer);
          };
        }
      }
    }

    // 2D Canvas stipple fallback with wash-and-recede kinematics
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const scale = 2;
    let w = 1;
    let h = 1;

    const resize2D = () => {
      w = Math.max(1, Math.floor(canvas.clientWidth / scale));
      h = Math.max(1, Math.floor(canvas.clientHeight / scale));
      canvas.width = w;
      canvas.height = h;
    };
    resize2D();
    window.addEventListener("resize", resize2D);

    let animId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const render2D = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (!document.hidden) {
        elapsed += dt;
        updateSwells(dt);

        const img = ctx.createImageData(w, h);
        const data = img.data;
        const cssH = h * scale;

        for (let x = 0; x < w; x++) {
          const cssX = x * scale;
          const curve = Math.sin(cssX * 0.0018 + elapsed * 0.14) * 24;
          const localT = elapsed * 0.88 + Math.sin(cssX * 0.0014) * 0.45;
          const flow = elapsed * 0.24 + 1.15 * Math.sin(localT + 0.28 * Math.sin(localT));
          const swash = Math.sin(localT) * 22;

          const y1 = cssH * (1 - swells[0].currentRatio) + Math.sin(cssX * 0.0016 + elapsed * 0.22 + 0.4) * 18 + swash * 0.8;
          const y2 = cssH * (1 - swells[1].currentRatio) + Math.sin(cssX * 0.0024 - elapsed * 0.18 + 1.8) * 14 + swash;
          const y3 = cssH * (1 - swells[2].currentRatio) + Math.sin(cssX * 0.0031 + elapsed * 0.22 + 3.1) * 10 + swash * 1.15;

          for (let y = 0; y < h; y++) {
            const cssY = y * scale;
            const proj1 = (cssX * 0.12 + cssY * 0.993 + curve) * (6.283 / 130) - flow;
            const swell1 = Math.pow(0.5 + 0.5 * Math.sin(proj1), 2.8);

            const d1 = Math.max(0, Math.min(1, (cssY - (y1 - cssH * 0.18)) / (cssH * 0.62)));
            const d2 = Math.max(0, Math.min(1, (cssY - (y2 - cssH * 0.14)) / (cssH * 0.52)));
            const d3 = Math.max(0, Math.min(1, (cssY - (y3 - cssH * 0.10)) / (cssH * 0.42)));

            const n = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
            const grain = (d: number) => {
              const p = Math.pow(d, 1.25);
              return n < p ? Math.min(1, p * 0.6 + 0.4) : p * p * 0.3;
            };

            const a1 = grain(d1 * 0.50 + swell1 * d1 * 0.50) * 0.42;
            const a2 = grain(d2 * 0.54 + swell1 * d2 * 0.58) * 0.56;
            const a3 = grain(d3 * 0.74 + swell1 * d3 * 0.48) * 0.72;
            const totalA = Math.min(1, a3 + a2 * (1 - a3) + a1 * (1 - a3) * (1 - a2));
            const topFade = Math.min(1, cssY / 48);

            const idx = (y * w + x) * 4;
            data[idx] = 205;
            data[idx + 1] = 234;
            data[idx + 2] = 255;
            data[idx + 3] = Math.round(totalA * topFade * 255);
          }
        }
        ctx.putImageData(img, 0, 0);
      }
      animId = requestAnimationFrame(render2D);
    };
    animId = requestAnimationFrame(render2D);

    return () => {
      window.removeEventListener("resize", resize2D);
      cancelAnimationFrame(animId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`fixed inset-x-0 bottom-0 w-full h-[56vh] pointer-events-none z-0 transition-opacity duration-700 ease-in-out ${
        dimmed ? "opacity-25" : "opacity-100"
      }`}
    />
  );
}
