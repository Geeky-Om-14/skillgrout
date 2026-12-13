import React, { useEffect, useRef } from 'react';

interface PixelTrailOverlayProps {
  cellSize?: number;
  opacity?: number;
  globalWindow?: boolean;
  className?: string;
}

const TRAIL_PALETTE = [
  '#FF5D22',
  '#D4FF33',
  '#22D3EE',
  '#A855F7',
  '#FBBF24',
];

interface ActiveCell {
  col: number;
  row: number;
  color: string;
  alpha: number;
}

export const PixelTrailOverlay: React.FC<PixelTrailOverlayProps> = ({
  cellSize = 28,
  opacity = 0.25,
  globalWindow = false,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const activeCells = new Map<string, ActiveCell>();
    let colorIdx = 0;
    let rafId = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      const w = globalWindow ? window.innerWidth : parent?.clientWidth || window.innerWidth;
      const h = globalWindow ? window.innerHeight : parent?.clientHeight || window.innerHeight;
      canvas.width = w;
      canvas.height = h;
    };

    resize();
    window.addEventListener('resize', resize);

    const addCellAt = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;
      const col = Math.floor(x / cellSize);
      const row = Math.floor(y / cellSize);
      const key = `${col}:${row}`;
      const color = TRAIL_PALETTE[colorIdx % TRAIL_PALETTE.length];
      colorIdx += 1;
      activeCells.set(key, { col, row, color, alpha: opacity });
    };

    const handleMove = (e: MouseEvent) => {
      addCellAt(e.clientX, e.clientY);
    };

    const target: Window | HTMLElement = globalWindow
      ? window
      : canvas.parentElement || window;
    target.addEventListener('mousemove', handleMove as EventListener, { passive: true });

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (const [key, cell] of activeCells.entries()) {
        ctx.save();
        ctx.globalAlpha = cell.alpha;
        ctx.fillStyle = cell.color;
        ctx.fillRect(
          cell.col * cellSize + 1,
          cell.row * cellSize + 1,
          cellSize - 2,
          cellSize - 2
        );
        ctx.restore();

        cell.alpha -= 0.012;
        if (cell.alpha <= 0.01) {
          activeCells.delete(key);
        }
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      target.removeEventListener('mousemove', handleMove as EventListener);
    };
  }, [cellSize, opacity, globalWindow]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none block w-full h-full ${className}`}
    />
  );
};
