'use client';

import React, { useRef, useState, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';

const RouletteWheel3D = dynamic(
  () => import('@/components/roulette/RouletteWheel3D').then((mod) => mod.RouletteWheel3D),
  { ssr: false }
);

interface LiveDealerStageProps {
  viewMode: 'video' | '3d';
}

export function LiveDealerStage({ viewMode }: LiveDealerStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameId = useRef<number | null>(null);
  const lastFrameTime = useRef<number>(0);
  const currentFrameIndex = useRef<number>(1);
  const imagesCache = useRef<Map<number, HTMLImageElement>>(new Map());
  const [isReady, setIsReady] = useState(false);

  const totalFrames = 300;
  const framesDir = '/R';

  // Helper to load and cache a single frame
  const loadFrame = useCallback(
    (index: number) => {
      if (imagesCache.current.has(index)) return imagesCache.current.get(index)!;
      const padded = String(index).padStart(5, '0');
      const img = new Image();
      img.src = `${framesDir}/frame_${padded}.webp`;
      img.onload = () => {
        if (index === 1) setIsReady(true);
      };
      imagesCache.current.set(index, img);
      return img;
    },
    [framesDir]
  );

  // Preload first batch of frames immediately
  useEffect(() => {
    for (let i = 1; i <= 15; i++) {
      loadFrame(i);
    }

    // Stream remaining frames progressively
    let nextIndex = 16;
    let timer: NodeJS.Timeout;

    const streamNext = () => {
      const batchEnd = Math.min(nextIndex + 15, totalFrames);
      for (let i = nextIndex; i <= batchEnd; i++) {
        loadFrame(i);
      }
      nextIndex = batchEnd + 1;
      if (nextIndex <= totalFrames) {
        timer = setTimeout(streamNext, 40);
      }
    };

    timer = setTimeout(streamNext, 60);

    return () => {
      clearTimeout(timer);
    };
  }, [loadFrame]);

  // 60 FPS animation loop for video frames
  const renderFrame = useCallback(
    (time: number) => {
      if (viewMode !== 'video') return;

      const elapsed = time - lastFrameTime.current;
      // Target ~40-60 FPS (~22ms per frame)
      if (elapsed >= 22) {
        lastFrameTime.current = time;

        const canvas = canvasRef.current;
        if (canvas) {
          const ctx = canvas.getContext('2d');
          const img = imagesCache.current.get(currentFrameIndex.current);

          if (ctx && img && img.complete && img.naturalWidth > 0) {
            const cw = canvas.width;
            const ch = canvas.height;
            const iw = img.naturalWidth;
            const ih = img.naturalHeight;

            const scale = Math.max(cw / iw, ch / ih);
            const sw = iw * scale;
            const sh = ih * scale;
            const dx = (cw - sw) / 2;
            const dy = (ch - sh) / 2;

            ctx.clearRect(0, 0, cw, ch);
            ctx.drawImage(img, dx, dy, sw, sh);
          }
        }

        currentFrameIndex.current =
          currentFrameIndex.current >= totalFrames ? 1 : currentFrameIndex.current + 1;
      }

      animFrameId.current = requestAnimationFrame(renderFrame);
    },
    [viewMode, totalFrames]
  );

  useEffect(() => {
    if (viewMode === 'video') {
      animFrameId.current = requestAnimationFrame(renderFrame);
    }
    return () => {
      if (animFrameId.current) cancelAnimationFrame(animFrameId.current);
    };
  }, [viewMode, renderFrame]);

  // Responsive canvas sizing
  useEffect(() => {
    const handleResize = () => {
      if (canvasRef.current) {
        canvasRef.current.width = window.innerWidth;
        canvasRef.current.height = window.innerHeight;
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div className="absolute inset-0 w-full h-full overflow-hidden select-none pointer-events-none z-0 bg-[#090b10]">
      {/* Luxury Casino Hall Backdrop */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/gp.webp"
        alt="Casino Ballroom Stage"
        className="absolute inset-0 w-full h-full object-cover object-center filter brightness-[0.8] contrast-[1.05]"
      />

      {/* 60 FPS Continuous Video Streaming Canvas (Roulette Dealer Frames) */}
      {viewMode === 'video' && (
        <canvas
          ref={canvasRef}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${
            isReady ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}

      {/* 3D Interactive WebGL Wheel Mode */}
      {viewMode === '3d' && (
        <div className="absolute inset-0 w-full h-full pointer-events-auto">
          <RouletteWheel3D />
        </div>
      )}

      {/* Studio Lighting & Soft Bottom Vignette for Felt Contrast */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/35 pointer-events-none" />
      <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-black via-black/80 to-transparent pointer-events-none" />
    </div>
  );
}
