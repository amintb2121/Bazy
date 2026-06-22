export type GameState = 'menu' | 'playing' | 'paused' | 'gameover';

export interface Obstacle {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
  passed: boolean;
  type: 'spike' | 'block' | 'double-spike' | 'tall-wall';
  color: string;
}

export interface Particle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  color: string;
  decay: number;
  angle: number;
  spin: number;
}

export type BallSkin = 'classic' | 'neon' | 'star' | 'donut' | 'pattern';

export interface Ball {
  y: number;
  vy: number;
  radius: number;
  angle: number;
  spin: number;
  isJumping: boolean;
  jumpsLeft: number;
}

export interface GameStats {
  score: number;
  highScore: number;
  totalJumps: number;
  level: number;
  onGroundCount: number;
}
