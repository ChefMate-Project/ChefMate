"use client";

import React, { useEffect, useRef } from "react";

const SCENE_SOURCES = [
  "/login-scenes/paneer-tikka.jpg",
  "/login-scenes/dal-tadka.jpg",
  "/login-scenes/healthy-chilla.jpg",
] as const;

interface Ember {
  x: number;
  y: number;
  r: number;
  speedY: number;
  driftAmp: number;
  driftFreq: number;
  phase: number;
  alpha: number;
}

interface SteamWisp {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  phase: number;
  alpha: number;
}

interface LoginStudioReelProps {
  activeScene: number;
  isPlaying?: boolean;
  className?: string;
}

/**
 * Renders a smooth 60fps culinary showcase reel using Ken Burns motion, crossfades,
 * rising steam wisps, and golden spice-ember particles over the ChefMate scene visuals.
 */
export function LoginStudioReel({
  activeScene,
  isPlaying = true,
  className = "",
}: LoginStudioReelProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imagesRef = useRef<(HTMLImageElement | null)[]>([null, null, null]);
  const sceneRef = useRef<number>(activeScene);
  const prevSceneRef = useRef<number>(activeScene);
  const transitionStartRef = useRef<number>(0);
  const isPlayingRef = useRef<boolean>(isPlaying);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    if (sceneRef.current !== activeScene) {
      prevSceneRef.current = sceneRef.current;
      sceneRef.current = activeScene;
      transitionStartRef.current = performance.now();
    }
  }, [activeScene]);

  useEffect(() => {
    SCENE_SOURCES.forEach((src, index) => {
      const img = new window.Image();
      img.decoding = "async";
      img.onload = () => {
        imagesRef.current[index] = img;
      };
      img.src = src;
    });
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const embers: Ember[] = Array.from({ length: 24 }, (_, i) => ({
      x: ((i * 73) % 100) / 100,
      y: ((i * 41) % 100) / 100,
      r: 1.5 + (i % 4) * 1.1,
      speedY: 0.02 + (i % 5) * 0.006,
      driftAmp: 0.012 + (i % 3) * 0.008,
      driftFreq: 0.8 + (i % 4) * 0.35,
      phase: i * 1.1,
      alpha: 0.16 + (i % 4) * 0.08,
    }));

    const wisps: SteamWisp[] = Array.from({ length: 8 }, (_, i) => ({
      x: 0.2 + ((i * 19) % 60) / 100,
      y: 0.35 + ((i * 23) % 55) / 100,
      radius: 0.16 + (i % 3) * 0.06,
      speedY: 0.025 + (i % 3) * 0.01,
      phase: i * 0.9,
      alpha: 0.08 + (i % 2) * 0.04,
    }));

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let animTime = 0;
    let lastTimestamp = performance.now();
    let rafId = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor(parent.clientWidth * dpr));
      const h = Math.max(1, Math.floor(parent.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };

    const drawSceneImage = (
      img: HTMLImageElement,
      w: number,
      h: number,
      sceneIndex: number,
      tSeconds: number,
      alpha: number
    ) => {
      if (alpha <= 0) return;
      const cycle = (Math.sin(tSeconds * 0.42 + sceneIndex * 1.7) + 1) * 0.5;
      const zoom =
        sceneIndex === 0
          ? 1.05 + cycle * 0.09
          : sceneIndex === 1
          ? 1.14 - cycle * 0.08
          : 1.06 + cycle * 0.08;
      const panX = (cycle - 0.5) * (sceneIndex === 1 ? -0.045 : 0.045) * w;
      const panY = (cycle - 0.5) * (sceneIndex === 2 ? -0.035 : 0.035) * h;

      const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight) * zoom;
      const drawW = img.naturalWidth * scale;
      const drawH = img.naturalHeight * scale;
      const dx = (w - drawW) * 0.5 + panX;
      const dy = (h - drawH) * 0.5 + panY;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.drawImage(img, dx, dy, drawW, drawH);
      ctx.restore();
    };

    const render = (now: number) => {
      resize();
      const dt = Math.min((now - lastTimestamp) / 1000, 0.1);
      lastTimestamp = now;
      if (isPlayingRef.current && !prefersReducedMotion) {
        animTime += dt;
      }

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Base warm dark studio backdrop
      const baseGrad = ctx.createLinearGradient(0, 0, w, h);
      baseGrad.addColorStop(0, "#241005");
      baseGrad.addColorStop(0.5, "#4a1d08");
      baseGrad.addColorStop(1, "#7c2d12");
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, w, h);

      const currIdx = sceneRef.current % SCENE_SOURCES.length;
      const prevIdx = prevSceneRef.current % SCENE_SOURCES.length;
      const transitionProgress =
        currIdx === prevIdx
          ? 1
          : Math.min(1, (now - transitionStartRef.current) / 850);
      const easedFade =
        transitionProgress < 1
          ? 0.5 - 0.5 * Math.cos(transitionProgress * Math.PI)
          : 1;

      const prevImg = imagesRef.current[prevIdx];
      const currImg = imagesRef.current[currIdx];

      if (prevImg && easedFade < 1) {
        drawSceneImage(prevImg, w, h, prevIdx, animTime, 1);
      }
      if (currImg) {
        drawSceneImage(currImg, w, h, currIdx, animTime, easedFade);
      }

      // Soft rising warm kitchen steam wisps
      for (const wisp of wisps) {
        const yNorm = ((wisp.y - animTime * wisp.speedY) % 1 + 1) % 1;
        const xNorm = wisp.x + Math.sin(animTime * 0.7 + wisp.phase) * 0.04;
        const r = wisp.radius * Math.min(w, h);
        const fadeEdge = Math.sin(yNorm * Math.PI);
        const grad = ctx.createRadialGradient(
          xNorm * w,
          yNorm * h,
          r * 0.1,
          xNorm * w,
          yNorm * h,
          r
        );
        grad.addColorStop(0, `rgba(255, 232, 198, ${wisp.alpha * fadeEdge})`);
        grad.addColorStop(1, "rgba(255, 232, 198, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(xNorm * w, yNorm * h, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Floating golden spice embers
      for (const ember of embers) {
        const yNorm = ((ember.y - animTime * ember.speedY) % 1 + 1) % 1;
        const xNorm =
          ember.x + Math.sin(animTime * ember.driftFreq + ember.phase) * ember.driftAmp;
        const pulse = 0.6 + 0.4 * Math.sin(animTime * 1.8 + ember.phase);
        ctx.fillStyle = `rgba(251, 191, 36, ${ember.alpha * pulse})`;
        ctx.beginPath();
        ctx.arc(xNorm * w, yNorm * h, ember.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Rich readability scrim
      const scrim = ctx.createLinearGradient(0, 0, 0, h);
      scrim.addColorStop(0, "rgba(32, 14, 5, 0.78)");
      scrim.addColorStop(0.45, "rgba(43, 18, 6, 0.42)");
      scrim.addColorStop(1, "rgba(24, 10, 3, 0.86)");
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, w, h);

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none block h-full w-full ${className}`}
    />
  );
}
