import { useEffect, useRef } from 'react';
import type { CharacterAppearance } from '@phop-suwan/shared';
import { CHIBI_GRID_H, CHIBI_GRID_W, drawChibiFrame } from '../game/ChibiSpriteRenderer';

export type ChibiPreviewPose =
  | 'idle'
  | 'run'
  | 'jump'
  | 'punch'
  | 'kick'
  | 'slash'
  | 'cast'
  | 'ranged'
  | 'parry'
  | 'attack';

interface Props {
  appearance: CharacterAppearance;
  scale?: number;
  pose?: ChibiPreviewPose;
  className?: string;
}

export function ChibiPreviewCanvas({ appearance, scale = 5, pose = 'idle', className = '' }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const frames =
      pose === 'run'
        ? [2, 0, 3, 1]
        : pose === 'jump'
        ? [10, 11]
        : pose === 'punch'
        ? [4, 5, 5, 4]
        : pose === 'kick'
        ? [6, 7, 7, 0]
        : pose === 'slash'
        ? [12, 13, 13, 0]
        : pose === 'cast'
        ? [14, 15, 15, 14]
        : pose === 'ranged'
        ? [16, 17, 17, 0]
        : pose === 'attack'
        ? [4, 5, 6, 7, 12, 13]
        : pose === 'parry'
        ? [8, 8]
        : [0, 1];

    let idx = 0;
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = false;
      drawChibiFrame(ctx, 0, 0, scale, appearance, frames[idx % frames.length], { showShadow: true });
      idx++;
    };

    render();
    const ms = pose === 'idle' ? 440 : pose === 'jump' ? 280 : pose === 'cast' ? 220 : 155;
    const timer = setInterval(render, ms);
    return () => clearInterval(timer);
  }, [appearance, scale, pose]);

  return (
    <canvas
      ref={ref}
      width={CHIBI_GRID_W * scale}
      height={CHIBI_GRID_H * scale}
      className={`pixelated ${className}`}
    />
  );
}
