import React, { useEffect, useRef } from 'react';
import { casinoAudio } from '../../utils/casinoAudio';

/**
 * High-performance HTML5 Canvas Firecrackers & Celebration Confetti
 * Spawns explosive fireworks, sparkly stars, and golden confetti showers.
 */
export default function CasinoFirecrackersCanvas({ isMuted = false }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationFrameId;
    let isRunning = true;

    // Resize canvas
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const particles = [];
    const confetti = [];
    const PALETTES = [
      ['#ffd700', '#fffbeb', '#f59e0b', '#d97706'], // Gold / Yellow
      ['#ef4444', '#dc2626', '#f87171', '#ff0055'], // Crimson
      ['#a855f7', '#c084fc', '#9333ea', '#e879f9'], // Purple
      ['#06b6d4', '#22d3ee', '#0891b2', '#67e8f9'], // Cyan
      ['#10b981', '#34d399', '#059669', '#6ee7b7']  // Emerald
    ];

    // Firework explosion particle
    class Particle {
      constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.color = color;
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 7 + 2;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.alpha = 1;
        this.decay = Math.random() * 0.015 + 0.012;
        this.radius = Math.random() * 3.5 + 1.5;
        this.gravity = 0.08;
        this.friction = 0.96;
        this.flicker = Math.random() > 0.4;
      }

      update() {
        this.vx *= this.friction;
        this.vy *= this.friction;
        this.vy += this.gravity;
        this.x += this.vx;
        this.y += this.vy;
        this.alpha -= this.decay;
      }

      draw(c) {
        c.save();
        c.globalAlpha = Math.max(0, this.alpha);
        c.fillStyle = this.color;
        c.shadowColor = this.color;
        c.shadowBlur = this.flicker ? 12 : 6;
        c.beginPath();
        c.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
    }

    // Drifting festive confetti strip
    class Confetti {
      constructor() {
        this.x = Math.random() * canvas.width;
        this.y = -20 - Math.random() * 100;
        this.w = Math.random() * 12 + 6;
        this.h = Math.random() * 6 + 4;
        this.color = ['#ffd700', '#f59e0b', '#ef4444', '#a855f7', '#ffffff'][Math.floor(Math.random() * 5)];
        this.vx = (Math.random() - 0.5) * 3;
        this.vy = Math.random() * 3 + 2.5;
        this.rotation = Math.random() * 360;
        this.vRot = (Math.random() - 0.5) * 8;
      }

      update() {
        this.x += this.vx;
        this.y += this.vy;
        this.rotation += this.vRot;
        if (this.y > canvas.height + 20) {
          this.y = -20;
          this.x = Math.random() * canvas.width;
        }
      }

      draw(c) {
        c.save();
        c.translate(this.x, this.y);
        c.rotate((this.rotation * Math.PI) / 180);
        c.fillStyle = this.color;
        c.shadowColor = this.color;
        c.shadowBlur = 4;
        c.fillRect(-this.w / 2, -this.h / 2, this.w, this.h);
        c.restore();
      }
    }

    // Populate initial confetti
    for (let i = 0; i < 45; i++) {
      confetti.push(new Confetti());
    }

    // Trigger explosive burst
    const explode = (x, y) => {
      const palette = PALETTES[Math.floor(Math.random() * PALETTES.length)];
      const count = Math.floor(Math.random() * 35) + 35;
      for (let i = 0; i < count; i++) {
        const color = palette[Math.floor(Math.random() * palette.length)];
        particles.push(new Particle(x, y, color));
      }
      if (!isMuted && Math.random() > 0.4) {
        casinoAudio.playFirecracker();
      }
    };

    // Initial big blast
    explode(canvas.width * 0.25, canvas.height * 0.35);
    explode(canvas.width * 0.75, canvas.height * 0.35);
    setTimeout(() => explode(canvas.width * 0.5, canvas.height * 0.25), 200);

    // Periodic fireworks spawner
    let lastBurst = Date.now();
    const loop = () => {
      if (!isRunning) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const now = Date.now();
      if (now - lastBurst > 320) {
        lastBurst = now;
        const x = Math.random() * (canvas.width * 0.8) + canvas.width * 0.1;
        const y = Math.random() * (canvas.height * 0.5) + canvas.height * 0.1;
        explode(x, y);
      }

      // Update & render particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.update();
        if (p.alpha <= 0) {
          particles.splice(i, 1);
        } else {
          p.draw(ctx);
        }
      }

      // Update & render confetti
      for (let i = 0; i < confetti.length; i++) {
        confetti[i].update();
        confetti[i].draw(ctx);
      }

      animationFrameId = requestAnimationFrame(loop);
    };

    loop();

    return () => {
      isRunning = false;
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animationFrameId);
    };
  }, [isMuted]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 pointer-events-none z-10 w-full h-full"
    />
  );
}
