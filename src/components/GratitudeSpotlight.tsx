"use client";

import React, { useEffect, useRef } from "react";

interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  phase: number;
  twinkleSpeed: number;
  driftFreq: number;
  blurFactor: number;
}

interface GratitudeSpotlightProps {
  jarContainerRef: React.RefObject<HTMLDivElement | null>;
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
  uniform float u_floorY;
  uniform float u_time;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float fineGrain(vec2 cssCoord, float t) {
    vec2 c1 = floor(cssCoord / 1.45);
    vec2 c2 = floor((cssCoord + vec2(0.65, 0.35)) / 2.25);
    float n1 = hash12(c1 + 3.7);
    float n2 = hash12(c2 + 19.3);
    // Smooth, continuous slow breath so air grain inside the beam gently shimmers
    float pulse = sin(t * 1.05 + n2 * 6.2831853) * 0.14;
    return mix(n1, n2, 0.45) - 0.5 + pulse;
  }

  // Calm organic stipple grain with a perceptible, slow living shimmer
  float shadowStipple(vec2 cssCoord, float t) {
    float g1 = hash12(floor(cssCoord / 2.0) + 7.13);
    float g2 = hash12(floor((cssCoord + vec2(1.0, 0.5)) / 3.8) + 41.7);
    float g3 = hash12(floor(cssCoord / 7.5) + 89.2);
    float base = (g1 * 0.48 + g2 * 0.34 + g3 * 0.18) - 0.5;
    float slowDrift = sin(t * 1.15 + g1 * 6.2831853) * 0.16 + sin(t * 0.65 + g3 * 6.2831853) * 0.13;
    return base + slowDrift;
  }

  void main() {
    vec2 cssCoord = vec2(gl_FragCoord.x / u_dpr, (u_resolution.y - gl_FragCoord.y) / u_dpr);
    float w = u_resolution.x / u_dpr;
    float h = u_resolution.y / u_dpr;

    float centerX = w * 0.5;
    float dx = cssCoord.x - centerX;
    float floorY = max(260.0, u_floorY);

    // Normalized depth along the overhead cone (0 at top ceiling -> 1 at stage floor)
    float yNorm = clamp(cssCoord.y / floorY, 0.0, 1.3);

    // Slow, calm lamp glow breathing (~6.5-9s cycle) so spotlight reach and granular boundary visibly breathe
    float lampBreath = 0.095 * sin(u_time * 0.78) + 0.045 * sin(u_time * 0.46 + 1.2);

    // Smooth conical spread matching reference photo: narrow bright source at top, wide gentle bell below
    float coneHalfWidth = mix(34.0, min(w * 0.44, 410.0), pow(clamp(yNorm, 0.0, 1.1), 0.72)) * (1.0 + lampBreath * 0.35);
    float radialDist = abs(dx) / coneHalfWidth;

    // Smooth Gaussian-like bell falloff across the cone width (zero hard geometric edges)
    float beamRadial = exp(-2.25 * radialDist * radialDist);
    float outerAura = exp(-0.85 * radialDist * radialDist) * (0.34 + lampBreath * 0.22);

    // Concentrated soft core near top origin + gentle volumetric attenuation downward
    float hotCore = exp(-4.8 * radialDist * radialDist) * exp(-2.8 * clamp(yNorm, 0.0, 1.0));
    float verticalFalloff = mix(0.85, 0.38, smoothstep(0.05, 1.0, clamp(yNorm, 0.0, 1.0)));

    // Wall region cuts off softly at the stage floor horizon
    float aboveFloor = 1.0 - smoothstep(floorY - 26.0, floorY + 14.0, cssCoord.y);
    float wallBeam = (beamRadial * verticalFalloff + outerAura * 0.55 + hotCore * 0.32) * aboveFloor;

    // Stage floor perspective plane starting around floorY
    float belowHorizon = smoothstep(floorY - 26.0, floorY + 20.0, cssCoord.y);
    float floorDy = (cssCoord.y - (floorY + 18.0)) / 92.0;
    float floorDx = dx / (min(w * 0.42, 370.0) * (1.0 + lampBreath * 0.30));

    // Elliptical floor spotlight pool right beneath the jar + gentle foreground dim
    float floorSpotDist = floorDx * floorDx + floorDy * floorDy * 1.45;
    float floorPool = exp(-2.1 * floorSpotDist);
    float floorHotspot = exp(-6.5 * (floorDx * floorDx * 1.8 + floorDy * floorDy * 3.2));
    float floorAmbient = exp(-0.55 * (floorDx * floorDx + max(0.0, floorDy) * 0.7)) * 0.22;
    float bottomFade = 1.0 - smoothstep(floorY + 140.0, max(floorY + 260.0, h), cssCoord.y);

    float floorLight = belowHorizon * (floorAmbient + floorPool * 0.48 + floorHotspot * 0.34) * mix(1.0, 0.55, 1.0 - bottomFade);

    // Calming, chill low-glare intensity with subtle gentle lamp swell
    float intensity = (wallBeam * 0.46 + floorLight * 0.48) * (1.0 + lampBreath * 0.65);

    // Delicate grainy light texture (proportional to illuminated regions)
    float grain = fineGrain(cssCoord, u_time);
    float grainStrength = 0.08 * smoothstep(0.02, 0.35, intensity);
    intensity = clamp(intensity + grain * grainStrength, 0.0, 0.85);

    // Light-source-aware granular transition from #1D1D00 to #0c0c08 toward the outer ends of the screen
    float xEdge = abs(dx) / max(1.0, w * 0.5);
    float wallLightReach = exp(-0.95 * radialDist * radialDist) * mix(0.85, 1.0, smoothstep(0.0, 0.7, yNorm));
    float floorReach = belowHorizon * exp(-1.15 * (floorDx * floorDx * 1.15 + max(0.0, floorDy) * max(0.0, floorDy) * 0.85));
    float sourceProximity = clamp(wallLightReach * aboveFloor + floorReach + intensity * 0.9, 0.0, 1.0);

    float outerHorizonDist = max(
      smoothstep(0.36, 0.97, xEdge),
      smoothstep(floorY + 75.0, max(floorY + 260.0, h * 0.96), cssCoord.y)
    );
    float topCornerReach = smoothstep(0.20, 0.82, xEdge) * (1.0 - smoothstep(0.0, 0.55, yNorm));
    float edgeRipple = 0.028 * sin(radialDist * 3.2 - u_time * 0.78);
    float shadowRaw = clamp(max(outerHorizonDist, topCornerReach) * (1.0 - sourceProximity * 0.75) - lampBreath * 0.95 + edgeRipple, 0.0, 1.0);

    float stipple = shadowStipple(cssCoord, u_time);
    float granularShadow = smoothstep(0.16, 0.84, shadowRaw + stipple * 0.56);

    // Muted warm amber-gold stage palette (soothing, non-blinding over #1D1D00)
    vec3 deepGold   = vec3(112.0, 82.0, 4.0) / 255.0;
    vec3 midGold    = vec3(178.0, 132.0, 12.0) / 255.0;
    vec3 brightGold = vec3(235.0, 192.0, 56.0) / 255.0;
    vec3 darkOlive  = vec3(12.0, 12.0, 8.0) / 255.0; // #0c0c08

    vec3 col = mix(deepGold, midGold, smoothstep(0.06, 0.42, intensity));
    col = mix(col, brightGold, smoothstep(0.40, 0.78, intensity));

    // Composite warm spotlight over granular outer #0c0c08 shadow (premultiplied alpha over #1D1D00)
    float lightAlpha = clamp(intensity * 0.78, 0.0, 0.62);
    float finalAlpha = lightAlpha + granularShadow * (1.0 - lightAlpha);
    vec3 finalPremulRGB = col * lightAlpha + darkOlive * granularShadow * (1.0 - lightAlpha);
    gl_FragColor = vec4(finalPremulRGB, finalAlpha);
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
 * Theatrical warm yellow stage spotlight with fine grainy texture and calm floating
 * streetlight-like dust motes illuminated inside the overhead cone.
 */
export default function GratitudeSpotlight({ jarContainerRef }: GratitudeSpotlightProps) {
  const spotlightCanvasRef = useRef<HTMLCanvasElement>(null);
  const dustCanvasRef = useRef<HTMLCanvasElement>(null);
  const floorYRef = useRef<number>(560);

  useEffect(() => {
    const spotlightCanvas = spotlightCanvasRef.current;
    const dustCanvas = dustCanvasRef.current;
    if (!spotlightCanvas || !dustCanvas) return;

    function measureFloorY() {
      const jarEl = jarContainerRef.current;
      const parentEl = spotlightCanvas?.parentElement;
      if (!jarEl || !parentEl) return;
      const jarRect = jarEl.getBoundingClientRect();
      const parentRect = parentEl.getBoundingClientRect();
      // Place floor horizon slightly behind the lower belly of the jar so the jar stands physically ON the floor plane
      floorYRef.current = Math.max(280, jarRect.bottom - parentRect.top - 42);
    }

    measureFloorY();
    const ro = new ResizeObserver(measureFloorY);
    if (jarContainerRef.current) ro.observe(jarContainerRef.current);
    window.addEventListener("resize", measureFloorY);

    // 1. WebGL Grainy Volumetric Spotlight Layer
    let cleanupWebGL: (() => void) | null = null;
    const gl = spotlightCanvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });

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
          const uFloorY = gl.getUniformLocation(program, "u_floorY");
          const uTime = gl.getUniformLocation(program, "u_time");

          let dpr = 1;
          const resizeGL = () => {
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            const w = Math.max(1, Math.floor(spotlightCanvas.clientWidth * dpr));
            const h = Math.max(1, Math.floor(spotlightCanvas.clientHeight * dpr));
            spotlightCanvas.width = w;
            spotlightCanvas.height = h;
            gl.viewport(0, 0, w, h);
            measureFloorY();
          };
          resizeGL();
          window.addEventListener("resize", resizeGL);

          let animGL = 0;
          let lastTime = performance.now();
          let elapsed = 0;

          const renderGL = (now: number) => {
            const dt = Math.min((now - lastTime) / 1000, 0.05);
            lastTime = now;
            if (!document.hidden) {
              elapsed += dt;
              gl.clearColor(0, 0, 0, 0);
              gl.clear(gl.COLOR_BUFFER_BIT);
              gl.uniform2f(uRes, spotlightCanvas.width, spotlightCanvas.height);
              gl.uniform1f(uDpr, dpr);
              gl.uniform1f(uFloorY, floorYRef.current);
              gl.uniform1f(uTime, elapsed);
              gl.drawArrays(gl.TRIANGLES, 0, 6);
            }
            animGL = requestAnimationFrame(renderGL);
          };
          animGL = requestAnimationFrame(renderGL);

          cleanupWebGL = () => {
            window.removeEventListener("resize", resizeGL);
            cancelAnimationFrame(animGL);
            gl.deleteProgram(program);
            gl.deleteShader(vs);
            gl.deleteShader(fs);
            gl.deleteBuffer(buffer);
          };
        }
      }
    }

    // 2. Calm Streetlight Dust Motes Layer (floating gently inside the beam cone)
    const dustCtx = dustCanvas.getContext("2d");
    let cleanupDust: (() => void) | null = null;

    if (dustCtx) {
      let width = 1;
      let height = 1;
      let dpr = 1;

      const resizeDust = () => {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = dustCanvas.clientWidth;
        height = dustCanvas.clientHeight;
        dustCanvas.width = Math.max(1, Math.floor(width * dpr));
        dustCanvas.height = Math.max(1, Math.floor(height * dpr));
        dustCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      resizeDust();
      window.addEventListener("resize", resizeDust);

      // Spawn delicate dust motes distributed around the beam cone & stage floor
      const MOTE_COUNT = 95;
      const motes: DustMote[] = Array.from({ length: MOTE_COUNT }, () => ({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 6,
        vy: -1.8 - Math.random() * 4.5, // slower, calmer upward drift in warm spotlight air
        radius: 0.65 + Math.random() * 1.5,
        alpha: 0.14 + Math.random() * 0.36,
        phase: Math.random() * Math.PI * 2,
        twinkleSpeed: 0.4 + Math.random() * 0.85,
        driftFreq: 0.2 + Math.random() * 0.35,
        blurFactor: 1.6 + Math.random() * 2.0,
      }));

      let animDust = 0;
      let lastTime = performance.now();
      let elapsed = 0;

      const renderDust = (now: number) => {
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;

        if (!document.hidden) {
          elapsed += dt;
          dustCtx.clearRect(0, 0, width, height);

          const floorY = floorYRef.current;
          const centerX = width * 0.5;

          for (const m of motes) {
            // Lazy wandering streetlight-dust currents
            const swayX = Math.sin(elapsed * m.driftFreq + m.phase) * 7;
            const swayY = Math.cos(elapsed * (m.driftFreq * 0.8) + m.phase * 1.3) * 4;

            m.x += ((m.vx + swayX) * dt) / Math.max(300, width);
            m.y += ((m.vy + swayY) * dt) / Math.max(400, height);

            // Wrap seamlessly within the illuminated stage region
            if (m.y < -0.02) m.y = 0.92;
            if (m.y > 0.96) m.y = 0.04;
            if (m.x < 0.08) m.x = 0.92;
            if (m.x > 0.92) m.x = 0.08;

            const px = m.x * width;
            const py = m.y * Math.min(height, floorY + 130);

            // Compute exact spotlight illumination at this mote's position:
            // motes glow gently inside the yellow beam and fade out in the surrounding darkness
            const yNorm = Math.max(0, Math.min(1.2, py / Math.max(260, floorY)));
            const coneHalfW =
              38 + (Math.min(width * 0.44, 410) - 38) * Math.pow(Math.min(yNorm, 1.1), 0.72);
            const radial = Math.abs(px - centerX) / coneHalfW;
            const inBeam = Math.exp(-1.7 * radial * radial);
            const verticalFade = 1 - Math.max(0, (py - (floorY + 60)) / 90);
            const twinkle = 0.5 + 0.5 * Math.sin(elapsed * m.twinkleSpeed + m.phase);

            const visibility = inBeam * Math.max(0, verticalFade) * (0.35 + 0.65 * twinkle);
            const finalAlpha = m.alpha * visibility;
            if (finalAlpha < 0.02) continue;

            const glowR = m.radius * m.blurFactor;
            const grad = dustCtx.createRadialGradient(px, py, 0, px, py, glowR);
            grad.addColorStop(0, `rgba(255, 245, 190, ${finalAlpha})`);
            grad.addColorStop(0.45, `rgba(255, 218, 70, ${finalAlpha * 0.45})`);
            grad.addColorStop(1, "rgba(255, 213, 0, 0)");

            dustCtx.fillStyle = grad;
            dustCtx.beginPath();
            dustCtx.arc(px, py, glowR, 0, Math.PI * 2);
            dustCtx.fill();
          }
        }

        animDust = requestAnimationFrame(renderDust);
      };

      animDust = requestAnimationFrame(renderDust);

      cleanupDust = () => {
        window.removeEventListener("resize", resizeDust);
        cancelAnimationFrame(animDust);
      };
    }

    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measureFloorY);
      cleanupWebGL?.();
      cleanupDust?.();
    };
  }, [jarContainerRef]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden z-0"
    >
      <canvas ref={spotlightCanvasRef} className="absolute inset-0 w-full h-full" />
      <canvas ref={dustCanvasRef} className="absolute inset-0 w-full h-full" />
    </div>
  );
}
