import React, { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Volume2, VolumeX, Pause, RefreshCw, Star, HelpCircle, Trophy, BarChart3, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GameState, Obstacle, Particle, Ball, BallSkin, GameStats } from '../types';
import { gameAudio } from './SoundEngine';

interface BallGameProps {
  isMuted: boolean;
  toggleMute: () => void;
  onHighScoreChange: (score: number) => void;
}

export default function BallGame({
  isMuted,
  toggleMute,
  onHighScoreChange
}: BallGameProps) {
  // References
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameLoopRef = useRef<number | null>(null);

  // States
  const [gameState, setGameState] = useState<GameState>('menu');
  const [activeSkin, setActiveSkin] = useState<BallSkin>('classic');
  const [difficulty, setDifficulty] = useState<'easy' | 'normal' | 'hard'>('normal');
  const [stats, setStats] = useState<GameStats>({
    score: 0,
    highScore: 0,
    totalJumps: 0,
    level: 1,
    onGroundCount: 0
  });

  // Stats refs to avoid state updates inside requestAnimationFrame at 60fps
  const scoreRef = useRef(0);
  const highScoreRef = useRef(0);
  const totalJumpsRef = useRef(0);
  const levelRef = useRef(1);

  // Track key references to allow access in game loop without re-triggering effects
  const gameStateRef = useRef<GameState>('menu');
  const obstaclesRef = useRef<Obstacle[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const lastSpawnTimeRef = useRef<number>(0);
  const scrollOffsetRef = useRef<number>(0);
  const speedRef = useRef<number>(4.2);
  const minSpawnIntervalRef = useRef<number>(1400);

  // Ball physics values
  const ballRef = useRef<Ball>({
    y: 0,
    vy: 0,
    radius: 16,
    angle: 0,
    spin: 0.08,
    isJumping: false,
    jumpsLeft: 2
  });

  // Initialize high score
  useEffect(() => {
    const savedHighScore = localStorage.getItem('jumping_ball_high_score');
    if (savedHighScore) {
      const parsed = parseInt(savedHighScore, 10);
      highScoreRef.current = parsed;
      setStats((prev) => ({ ...prev, highScore: parsed }));
      onHighScoreChange(parsed);
    }
  }, []);

  // Update sound engine muting
  useEffect(() => {
    gameAudio.setMute(isMuted);
  }, [isMuted]);

  // Sync state reference
  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  // Handle Canvas Resize and Ground initialization
  useEffect(() => {
    const handleResize = () => {
      if (!canvasRef.current || !containerRef.current) return;
      const width = containerRef.current.clientWidth;
      const height = containerRef.current.clientHeight;
      canvasRef.current.width = width;
      canvasRef.current.height = height;

      // Position the ball vertically on first resize
      const groundY = height - 90;
      ballRef.current.y = groundY - ballRef.current.radius;
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    
    // Add custom resize observer for accurate scale tracking of the iframe
    const observer = new ResizeObserver(() => {
      handleResize();
    });
    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      observer.disconnect();
    };
  }, []);

  // Set difficulty modifier properties
  const getDifficultyMultiplier = () => {
    switch (difficulty) {
      case 'easy': return 0.8;
      case 'hard': return 1.35;
      default: return 1.0;
    }
  };

  // Sound play wrappers
  const triggerVolumeTap = () => {
    toggleMute();
  };

  // Jump physics callback
  const triggerJump = () => {
    if (gameStateRef.current !== 'playing') return;

    const ball = ballRef.current;
    if (ball.jumpsLeft > 0) {
      // Calculate jump velocity based on gravity
      const jumpImpulse = difficulty === 'hard' ? -10.5 : -11.5;
      ball.vy = jumpImpulse;
      ball.jumpsLeft -= 1;
      ball.isJumping = true;

      // Roll faster on click
      ball.spin = 0.22;

      // Play synthesized jump sound effect
      gameAudio.playJump();

      totalJumpsRef.current += 1;

      // Spawn stylized ring jump spark particles
      for (let i = 0; i < 15; i++) {
        const particleAngle = Math.random() * Math.PI * 2;
        const particleSpeed = 1.5 + Math.random() * 3;
        particlesRef.current.push({
          id: Math.random().toString(),
          x: ball.radius + 10, // will offset relative to player x position
          y: ball.y + ball.radius,
          vx: Math.cos(particleAngle) * particleSpeed - 2,
          vy: Math.sin(particleAngle) * particleSpeed + 1,
          size: 2 + Math.random() * 4,
          alpha: 1,
          color: i % 2 === 0 ? '#FFFFFF' : '#A3A3A3',
          decay: 0.02 + Math.random() * 0.03,
          angle: Math.random() * Math.PI,
          spin: (Math.random() - 0.5) * 0.1
        });
      }
    }
  };

  // Key event listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        if (gameStateRef.current === 'playing') {
          triggerJump();
        } else if (gameStateRef.current === 'menu') {
          onClickStart();
        } else if (gameStateRef.current === 'gameover') {
          onClickRestart();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState, difficulty, activeSkin]);

  // Click starts of game
  const onClickStart = () => {
    scoreRef.current = 0;
    levelRef.current = 1;
    totalJumpsRef.current = 0;
    setStats({
      score: 0,
      highScore: highScoreRef.current,
      totalJumps: 0,
      level: 1,
      onGroundCount: 0
    });
    obstaclesRef.current = [];
    particlesRef.current = [];
    
    // Physics initial parameters based on difficulty
    const mult = getDifficultyMultiplier();
    speedRef.current = 4 * mult;
    minSpawnIntervalRef.current = 1500 / mult;
    
    if (canvasRef.current) {
      const groundY = canvasRef.current.height - 90;
      ballRef.current.y = groundY - ballRef.current.radius;
      ballRef.current.vy = 0;
      ballRef.current.jumpsLeft = 2;
      ballRef.current.isJumping = false;
    }
    
    lastSpawnTimeRef.current = Date.now();
    setGameState('playing');
    gameAudio.playLevelUp(); // Play upbeat starting sound
  };

  const onClickRestart = () => {
    onClickStart();
  };

  // Main Render/Physics Animation Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const gameLoop = () => {
      // Clear with elegant high-contrast dark palette
      ctx.fillStyle = '#09090b'; // Tailwind bg-zinc-950
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const groundY = canvas.height - 90;
      const playerX = 64; // Horizontal lock of rolling ball

      // Update state and render based on status
      if (gameStateRef.current === 'playing') {
        // --- 1. GENERAL SCENE UPDATES ---
        scrollOffsetRef.current = (scrollOffsetRef.current + speedRef.current) % 80;

        // Increase score slowly based on survival
        speedRef.current += 0.001 * getDifficultyMultiplier();

        // Level up and score mechanic using refs
        scoreRef.current += 1;
        const pointsPerLevel = 600;
        const nextLevel = Math.floor(scoreRef.current / pointsPerLevel) + 1;
        
        if (nextLevel > levelRef.current) {
          levelRef.current = nextLevel;
          gameAudio.playLevelUp();
          // Spawn celebration particles
          for (let k = 0; k < 30; k++) {
            particlesRef.current.push({
              id: Math.random().toString(),
              x: canvas.width * Math.random(),
              y: canvas.height * 0.3,
              vx: (Math.random() - 0.5) * 6,
              vy: (Math.random() - 0.5) * 6,
              size: 3 + Math.random() * 4,
              alpha: 1,
              color: k % 3 === 0 ? '#FFFFFF' : k % 3 === 1 ? '#e2e8f0' : '#4ade80',
              decay: 0.01 + Math.random() * 0.01,
              angle: Math.random() * Math.PI,
              spin: (Math.random() - 0.5) * 0.05
            });
          }
        }

        if (scoreRef.current > highScoreRef.current) {
          highScoreRef.current = scoreRef.current;
          localStorage.setItem('jumping_ball_high_score', scoreRef.current.toString());
        }

        // Extremely fast direct DOM updates for HUD (prevents 60fps react render bottleneck)
        const scoreEl = document.getElementById('hud-score');
        const levelEl = document.getElementById('hud-level');
        const bestEl = document.getElementById('hud-best');
        if (scoreEl) scoreEl.textContent = String(scoreRef.current);
        if (levelEl) levelEl.textContent = String(levelRef.current);
        if (bestEl) bestEl.textContent = String(highScoreRef.current);

        // --- 2. PHYSICS (BALL MOVEMENT) ---
        const ball = ballRef.current;
        const gravity = 0.52 * getDifficultyMultiplier();
        ball.vy += gravity;
        ball.y += ball.vy;

        // Ground Collision checking
        if (ball.y >= groundY - ball.radius) {
          ball.y = groundY - ball.radius;
          ball.vy = 0;
          ball.isJumping = false;
          ball.jumpsLeft = 2; // Reset jump state

          // Reduce spin slowly when touching ground to roll naturally
          ball.spin = 0.08 + (speedRef.current * 0.015);

          // Spawn micro ground-dust rolling elements
          if (Math.random() < 0.2) {
            particlesRef.current.push({
              id: Math.random().toString(),
              x: playerX + (Math.random() - 0.5) * 10,
              y: groundY - 2,
              vx: -speedRef.current * 0.6 + (Math.random() - 0.2) * 2,
              vy: (Math.random() - 0.9) * 2,
              size: 1 + Math.random() * 2.5,
              alpha: 0.7,
              color: '#4b5563', // dark grey dust
              decay: 0.03 + Math.random() * 0.03,
              angle: Math.random() * Math.PI,
              spin: (Math.random() - 0.5) * 0.1
            });
          }
        }

        // Rotate ball
        ball.angle += ball.spin;

        // Ball Trail Particle Effect
        if (activeSkin === 'ghost') {
          // Thick persistent ghost trail
          if (Math.random() < 0.6) {
            particlesRef.current.push({
              id: Math.random().toString(),
              x: playerX,
              y: ball.y,
              vx: -speedRef.current * 0.4,
              vy: (Math.random() - 0.5) * 0.5,
              size: ball.radius,
              alpha: 0.4,
              color: 'rgba(255,255,255,0.15)',
              decay: 0.05,
              angle: ball.angle,
              spin: 0
            });
          }
        } else {
          // Sparkle star sparks or standard neon dots
          if (Math.random() < 0.4) {
            particlesRef.current.push({
              id: Math.random().toString(),
              x: playerX - ball.radius * 0.8,
              y: ball.y + (Math.random() - 0.5) * 10,
              vx: -speedRef.current * 0.5 - Math.random() * 1.5,
              vy: (Math.random() - 0.5) * 1.5,
              size: activeSkin === 'star' ? 3 + Math.random() * 3 : 2 + Math.random() * 2,
              alpha: 0.8,
              color: activeSkin === 'neon' ? '#38bdf8' : '#e2e8f0', // blue glow or clean slate
              decay: 0.02 + Math.random() * 0.02,
              angle: Math.random() * Math.PI,
              spin: (Math.random() - 0.5) * 0.2
            });
          }
        }

        // --- 3. OBSTACLE GENERATOR & UPDATES ---
        const now = Date.now();
        const baseInterval = minSpawnIntervalRef.current;
        const spawnInterval = baseInterval + Math.random() * (baseInterval * 1.2);

        // Limit the maximum horizontal coordinates to keep logical boundaries
        if (now - lastSpawnTimeRef.current > spawnInterval) {
          const randType = Math.random();
          let obstacleType: 'spike' | 'block' | 'double-spike' | 'tall-wall' = 'spike';
          let obsHeight = 28 + Math.random() * 16;
          let obsWidth = 20 + Math.random() * 8;

          if (randType < 0.3) {
            obstacleType = 'block'; // box obstacle
            obsHeight = 24 + Math.random() * 10;
            obsWidth = 24 + Math.random() * 10;
          } else if (randType >= 0.3 && randType < 0.55) {
            obstacleType = 'double-spike'; // wider double-spike hazard
            obsHeight = 32 + Math.random() * 10;
            obsWidth = 38;
          } else if (randType >= 0.55 && randType < 0.7 && levelRef.current >= 2) {
            obstacleType = 'tall-wall'; // tall barrier needing perfect split jumping
            obsHeight = 52;
            obsWidth = 14;
          }

          obstaclesRef.current.push({
            id: Math.random().toString(),
            x: canvas.width + 50,
            y: groundY - obsHeight,
            width: obsWidth,
            height: obsHeight,
            speed: speedRef.current,
            passed: false,
            type: obstacleType,
            color: obstacleType === 'tall-wall' ? '#ef4444' : '#ffffff' // red highlight for extreme level wall
          });
          lastSpawnTimeRef.current = now;
        }

        // Move obstacle objects and check collision
        obstaclesRef.current = obstaclesRef.current.filter((obs) => {
          obs.x -= speedRef.current;

          // Score on successful pass
          if (!obs.passed && obs.x < playerX - obs.width) {
            obs.passed = true;
            gameAudio.playScore();
          }

          // AABB Collision with circular ball
          const closestX = Math.max(obs.x, Math.min(playerX, obs.x + obs.width));
          const closestY = Math.max(obs.y, Math.min(ball.y, obs.y + obs.height));
          const distanceX = playerX - closestX;
          const distanceY = ball.y - closestY;
          const distanceSquared = (distanceX * distanceX) + (distanceY * distanceY);

          // Safe buffer margin padding of 2px
          const bufferRadius = ball.radius - 2;

          if (distanceSquared < (bufferRadius * bufferRadius)) {
            // CRASH IMPACT! Trigger level reset, vibration feeling particles
            setGameState('gameover');
            gameAudio.playCrash();

            // Safe React update on game over phase transition (not inside 60fps render)
            setStats({
              score: scoreRef.current,
              highScore: highScoreRef.current,
              totalJumps: totalJumpsRef.current,
              level: levelRef.current,
              onGroundCount: 0
            });
            onHighScoreChange(highScoreRef.current);

            // Spawn massive explosion fireworks
            for (let j = 0; j < 35; j++) {
              const particleAngle = Math.random() * Math.PI * 2;
              const particleSpeed = 2 + Math.random() * 6;
              particlesRef.current.push({
                id: Math.random().toString(),
                x: playerX,
                y: ball.y,
                vx: Math.cos(particleAngle) * particleSpeed,
                vy: Math.sin(particleAngle) * particleSpeed - 1,
                size: 2 + Math.random() * 5,
                alpha: 1,
                color: j % 2 === 0 ? '#FFFFFF' : '#ef4444', // debris colors
                decay: 0.015 + Math.random() * 0.02,
                angle: Math.random() * Math.PI,
                spin: (Math.random() - 0.5) * 0.2
              });
            }
          }

          return obs.x > -100; // Keep obstacle in array while on screen
        });
      }

      // --- 4. RENDER BACKGROUND MATRIX DECORATIONS ---
      // Starry sky / scrolling grid dots to give scrolling dynamic space depth
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      for (let i = 0; i < canvas.width; i += 120) {
        const offset = (i - (scrollOffsetRef.current * 0.3) + canvas.width) % canvas.width;
        ctx.fillRect(offset, canvas.height * 0.15, 2, 2);
        ctx.fillRect(((offset + 50) % canvas.width), canvas.height * 0.35, 1.5, 1.5);
        ctx.fillRect(((offset + 90) % canvas.width), canvas.height * 0.55, 1, 1);
      }

      // Draw elegant visual horizon mountains in outline style
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.02)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, groundY - 40);
      for (let x = 0; x <= canvas.width + 50; x += 50) {
        // Slow wavy hills parallax depth
        const hillOffset = Math.sin((x / 100) + (scrollOffsetRef.current * 0.05)) * 15;
        ctx.lineTo(x, groundY - 50 + hillOffset);
      }
      ctx.stroke();

      // --- 5. RENDER OBSTACLES ---
      obstaclesRef.current.forEach((obs) => {
        ctx.fillStyle = '#0f172a'; // solid dark backfill to stop layers showing under obstacles
        ctx.strokeStyle = obs.color;
        ctx.lineWidth = 2.5;

        if (obs.type === 'spike') {
          // Sharp single spike
          ctx.beginPath();
          ctx.moveTo(obs.x, obs.y + obs.height);
          ctx.lineTo(obs.x + obs.width / 2, obs.y);
          ctx.lineTo(obs.x + obs.width, obs.y + obs.height);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (obs.type === 'double-spike') {
          // Double spike
          ctx.beginPath();
          ctx.moveTo(obs.x, obs.y + obs.height);
          ctx.lineTo(obs.x + obs.width * 0.25, obs.y);
          ctx.lineTo(obs.x + obs.width * 0.5, obs.y + obs.height);
          ctx.lineTo(obs.x + obs.width * 0.75, obs.y);
          ctx.lineTo(obs.x + obs.width, obs.y + obs.height);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (obs.type === 'block') {
          // Solid square pixel box
          ctx.beginPath();
          ctx.rect(obs.x, obs.y, obs.width, obs.height);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Diagonal warning line
          ctx.strokeStyle = '#3f3f46';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(obs.x + 2, obs.y + 2);
          ctx.lineTo(obs.x + obs.width - 2, obs.y + obs.height - 2);
          ctx.stroke();
        } else if (obs.type === 'tall-wall') {
          // High pillar wall
          ctx.beginPath();
          ctx.rect(obs.x, obs.y, obs.width, obs.height);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Danger stripe marks represent hazard
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(obs.x + 2, obs.y + 4, obs.width - 4, 6);
          ctx.fillRect(obs.x + 2, obs.y + 24, obs.width - 4, 6);
        }
      });

      // --- 6. RENDER PARTICLES ---
      particlesRef.current = particlesRef.current.filter((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= p.decay;

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.fillStyle = p.color;

        if (activeSkin === 'star') {
          // Star polygon particle
          ctx.beginPath();
          const starRadius = p.size;
          ctx.moveTo(0, -starRadius);
          ctx.lineTo(starRadius * 0.3, -starRadius * 0.3);
          ctx.lineTo(starRadius, 0);
          ctx.lineTo(starRadius * 0.3, starRadius * 0.3);
          ctx.lineTo(0, starRadius);
          ctx.lineTo(-starRadius * 0.3, starRadius * 0.3);
          ctx.lineTo(-starRadius, 0);
          ctx.lineTo(-starRadius * 0.3, -starRadius * 0.3);
          ctx.closePath();
          ctx.fill();
        } else {
          // Circle dot particle
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
        return p.alpha > 0;
      });

      // --- 7. RENDER THE SOLID DEEP BLACK GROUND ---
      // Ground fills up everything from groundY down to container height
      ctx.fillStyle = '#000000'; // pure AMOLED black ground
      ctx.fillRect(0, groundY, canvas.width, canvas.height - groundY);

      // White sharp horizon boundary line
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.lineTo(canvas.width, groundY);
      ctx.stroke();

      // Dashed scrolling pattern on ground to visualize linear motion speed
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.setLineDash([20, 20]);
      ctx.moveTo(-scrollOffsetRef.current, groundY + 12);
      ctx.lineTo(canvas.width + 40, groundY + 12);
      ctx.stroke();
      ctx.setLineDash([]); // clear dash formatting

      // Solid footer decorative border line
      ctx.strokeStyle = '#27272a';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, groundY + 36);
      ctx.lineTo(canvas.width, groundY + 36);
      ctx.stroke();

      // --- 8. RENDER WHITE BALL (PLAYER) ---
      const ball = ballRef.current;
      const ballDrawX = playerX;

      ctx.save();
      ctx.translate(ballDrawX, ball.y);
      ctx.rotate(ball.angle);

      // Aesthetic styling based on selected skin
      if (activeSkin === 'classic') {
        // Crisp smooth glowing classic white sphere
        ctx.shadowColor = '#ffffff';
        ctx.shadowBlur = 12;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, ball.radius, 0, Math.PI * 2);
        ctx.fill();

        // High gloss inner reflection dot
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#ffffff';
        // Minor dark ring to show spin rotation movement!
        ctx.strokeStyle = '#18181b';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, ball.radius - 5, 0, Math.PI);
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.beginPath();
        ctx.arc(-4, -4, 3, 0, Math.PI * 2);
        ctx.fill();
      } 
      else if (activeSkin === 'neon') {
        // Blue electric neon outline ball
        ctx.shadowColor = '#0ea5e9';
        ctx.shadowBlur = 15;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(0, 0, ball.radius - 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Inner glowing electric ring
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, ball.radius - 7, 0, Math.PI * 2);
        ctx.stroke();

        // Inner core
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, 3, 0, Math.PI * 2);
        ctx.fill();
      } 
      else if (activeSkin === 'star') {
        // Glowing star circle shield
        ctx.shadowColor = '#fbbf24';// Yellow star ambient halo
        ctx.shadowBlur = 10;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, ball.radius, 0, Math.PI * 2);
        ctx.fill();

        // Dark hollow center with pure white star inside
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#09090b';
        ctx.beginPath();
        ctx.arc(0, 0, ball.radius - 4, 0, Math.PI * 2);
        ctx.fill();

        // Beautiful star star center
        ctx.fillStyle = '#fbbf24';
        const starPoints = 5;
        ctx.beginPath();
        for (let j = 0; j < starPoints * 2; j++) {
          const r = j % 2 === 0 ? ball.radius - 5 : (ball.radius - 5) * 0.45;
          const a = (j * Math.PI) / starPoints;
          ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
      } 
      else if (activeSkin === 'donut') {
        // Dark futuristic circular core
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.fillStyle = '#09090b';
        ctx.beginPath();
        ctx.arc(0, 0, ball.radius - 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 4 interior spinning radial lines so spinning looks epic
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        for (let angleIdx = 0; angleIdx < 4; angleIdx++) {
          const lineY = Math.sin((angleIdx * Math.PI) / 2) * (ball.radius - 4);
          const lineX = Math.cos((angleIdx * Math.PI) / 2) * (ball.radius - 4);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(lineX, lineY);
          ctx.stroke();
        }
      } 
      else if (activeSkin === 'pattern') {
        // Hexagonal styled sports layout
        ctx.shadowBlur = 4;
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#09090b';
        ctx.lineWidth = 1.5;

        ctx.beginPath();
        ctx.arc(0, 0, ball.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Polygon internal cross intersections, simulating physical sphere lines
        ctx.beginPath();
        ctx.moveTo(-ball.radius, 0);
        ctx.lineTo(ball.radius, 0);
        ctx.moveTo(0, -ball.radius);
        ctx.lineTo(0, ball.radius);
        ctx.stroke();

        // Small cross-cut points
        ctx.fillStyle = '#09090b';
        ctx.fillRect(-3, -3, 6, 6);
      }

      ctx.restore();

      // Trigger next animation frame only if playing or drawing is relevant
      gameLoopRef.current = requestAnimationFrame(gameLoop);
    };

    // Spin start
    gameLoopRef.current = requestAnimationFrame(gameLoop);

    return () => {
      if (gameLoopRef.current) {
        cancelAnimationFrame(gameLoopRef.current);
      }
    };
  }, [gameState, activeSkin, difficulty]);

  return (
    <div 
      ref={containerRef} 
      className="relative flex-1 w-full h-full bg-zinc-950 flex flex-col justify-between overflow-hidden cursor-pointer"
      onClick={triggerJump}
      style={{ direction: 'rtl' }}
    >
      {/* 1. HTML5 Canvas Rendering Stage for Game Elements */}
      <canvas 
        ref={canvasRef} 
        className="absolute inset-0 w-full h-full block touch-none"
      />

      {/* 2. DYNAMIC HUD LAYOUT - OVERLAID ON CANVAS WHEN PLAYING */}
      {gameState === 'playing' && (
        <div className="absolute top-4 inset-x-4 flex items-center justify-between p-2 pointer-events-none select-none z-30 font-sans">
          {/* Pause overlay button - can be clicked */}
          <button
            onClick={(e) => {
              e.stopPropagation(); // prevent jumping on click
              // Synchronize refs to React state before pausing
              setStats({
                score: scoreRef.current,
                highScore: highScoreRef.current,
                totalJumps: totalJumpsRef.current,
                level: levelRef.current,
                onGroundCount: 0
              });
              setGameState('paused');
            }}
            className="w-10 h-10 rounded-xl bg-zinc-900/60 border border-zinc-805 text-white flex items-center justify-center hover:bg-neutral-800 pointer-events-auto transition active:scale-95"
            title="توقف موقت"
            id="pause-hud-button"
          >
            <Pause className="w-5 h-5 text-white" />
          </button>

          {/* Level Progress/Score Indicator */}
          <div className="flex flex-col items-end gap-1 font-sans text-right">
            <div className="flex items-center gap-2">
              <span className="text-zinc-500 text-xs font-mono">LEVEL</span>
              <span className="text-white text-base font-bold font-mono tracking-wide" id="hud-level">{scoreRef.current ? levelRef.current : stats.level}</span>
            </div>
            
            <div className="flex items-baseline gap-2">
              <span className="text-zinc-400 text-xs text-right">امتیاز فعلی:</span>
              <span className="text-white font-extrabold text-2xl font-mono tracking-tight" id="hud-score">{scoreRef.current ? scoreRef.current : stats.score}</span>
            </div>
          </div>

          {/* High Score banner */}
          <div className="bg-zinc-900/80 border border-zinc-800 px-3 py-1.5 rounded-xl flex items-center gap-2 font-mono text-xs">
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-zinc-400">BEST:</span>
            <span className="text-zinc-200 font-bold" id="hud-best">{highScoreRef.current ? highScoreRef.current : stats.highScore}</span>
          </div>
        </div>
      )}

      {/* 3. MENU / SPLASH SCREEN OVERLAY */}
      <AnimatePresence>
        {gameState === 'menu' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-zinc-950/90 z-40 flex flex-col justify-between p-6 overflow-y-auto text-right"
            onClick={(e) => e.stopPropagation()} // Stop jump click bubbling
          >
            {/* Logo/Title Section */}
            <div className="space-y-4 pt-8 text-center">
              <div className="mx-auto w-16 h-16 rounded-full bg-white flex items-center justify-center border-4 border-zinc-800 relative shadow-[0_0_30px_rgba(255,255,255,0.15)] animate-bounce mb-2">
                <div className="w-6 h-6 rounded-full bg-zinc-950 border-2 border-white" />
              </div>
              
              <h1 className="text-3xl font-extrabold pb-1 tracking-tight bg-gradient-to-b from-white to-zinc-400 bg-clip-text text-transparent">
                پرواز دایره سفید
              </h1>
              <p className="text-zinc-400 text-xs px-4 leading-relaxed font-sans">
                ضربه بزنید تا توپ سفید از روی موانع تیره پرش کند. دو بار کلیک کنید تا بالاتر پرواز کنید!
              </p>
            </div>

            {/* Skins & Preferences customization */}
            <div className="space-y-3 my-4">
              <div className="space-y-1.5 text-right">
                <span className="text-zinc-400 text-xs font-bold font-sans">🎨 انتخاب ظاهر توپ (Skin):</span>
                <div className="grid grid-cols-5 gap-2" id="skin-picker">
                  {[
                    { id: 'classic', label: 'کلاسیک', color: 'bg-white' },
                    { id: 'neon', label: 'سماوی', color: 'bg-sky-400 border border-sky-300' },
                    { id: 'star', label: 'ستاره', color: 'bg-amber-400' },
                    { id: 'donut', label: 'حلقه‌ای', color: 'bg-neutral-800 border-2 border-neutral-300' },
                    { id: 'pattern', label: 'توپی', color: 'bg-slate-200 border border-slate-900' }
                  ].map((skin) => (
                    <button
                      key={skin.id}
                      onClick={() => setActiveSkin(skin.id as BallSkin)}
                      className={`h-11 rounded-lg flex flex-col items-center justify-center gap-1 transition relative ${
                        activeSkin === skin.id 
                          ? 'bg-zinc-800 ring-2 ring-white border-transparent' 
                          : 'bg-zinc-900 hover:bg-zinc-850 border border-zinc-800'
                      }`}
                      title={skin.label}
                    >
                      <div className={`w-4 h-4 rounded-full ${skin.color}`} />
                      <span className="text-[9px] text-zinc-300">{skin.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Difficulty Selection */}
              <div className="space-y-1.5 pt-2 text-right font-sans">
                <span className="text-zinc-400 text-xs font-bold leading-relaxed">⚡ میزان سختی بازی:</span>
                <div className="grid grid-cols-3 gap-2" id="difficulty-picker">
                  {[
                    { id: 'easy', label: 'راحت' },
                    { id: 'normal', label: 'متوسط' },
                    { id: 'hard', label: 'حرفه‌ای' }
                  ].map((d) => (
                    <button
                      key={d.id}
                      onClick={() => setDifficulty(d.id as any)}
                      className={`py-1.5 rounded-lg text-xs font-semibold transition ${
                        difficulty === d.id 
                          ? 'bg-white text-black font-bold shadow-md' 
                          : 'bg-zinc-900 text-zinc-400 border border-zinc-800 hover:text-white'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Launch Game Button */}
            <div className="space-y-3 pb-4">
              <button
                onClick={onClickStart}
                className="w-full py-3.5 bg-white text-black font-bold rounded-xl flex items-center justify-center gap-2 hover:bg-zinc-200 active:scale-[0.98] transition shadow-lg text-base"
                id="start-button"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>شروع بازی اندروید</span>
              </button>

              {/* Volume Sound & Statistics */}
              <div className="flex items-center justify-between px-2 text-xs text-zinc-500 border-t border-zinc-900 pt-3">
                <div className="flex items-center gap-1 font-mono">
                  <Trophy className="w-3.5 h-3.5 text-zinc-400" />
                  <span>BEST: {stats.highScore}</span>
                </div>
                
                <button
                  onClick={toggleMute}
                  className="flex items-center gap-1 text-zinc-400 hover:text-white"
                  id="mute-menu-toggle"
                >
                  {isMuted ? <VolumeX className="w-4 h-4 text-rose-500" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
                  <span>{isMuted ? 'صدا مکتوم' : 'صدا و افکت'}</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 4. GAME OVER STATE SCREEN */}
      <AnimatePresence>
        {gameState === 'gameover' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/95 z-40 flex flex-col justify-between p-6 text-right"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Sad feedback screen header */}
            <div className="space-y-6 pt-12 text-center select-none">
              <div className="w-20 h-20 rounded-full border-4 border-red-500/20 bg-red-950/30 flex items-center justify-center mx-auto mb-4 animate-pulse">
                <Zap className="w-10 h-10 text-red-500" />
              </div>

              <h2 className="text-3xl font-extrabold text-white tracking-widest leading-none font-sans">
                آخ! توپ برخورد کرد
              </h2>
              <p className="text-zinc-400 text-xs px-6 leading-relaxed">
                موانع تاریک اجازه عبور ندادند. دوباره شانس خود را امتحان کنید یا ظاهر متفاوتی برای توپ انتخاب کنید!
              </p>
            </div>

            {/* Performance analysis metrics */}
            <div className="bg-zinc-950 border border-zinc-900 p-4 rounded-xl space-y-3 my-4">
              <h3 className="text-xs font-bold text-zinc-400 border-b border-zinc-900 pb-1.5 flex items-center justify-end gap-1 font-sans">
                <span>جدول آماری عملکرد شما</span>
                <BarChart3 className="w-4 h-4 text-zinc-500" />
              </h3>

              <div className="grid grid-cols-2 gap-4 font-mono">
                <div className="bg-zinc-900/60 p-2.5 rounded-lg text-right">
                  <span className="text-[10px] text-zinc-500 block">امتیاز بدست‌آمده</span>
                  <span className="text-lg font-bold text-white">{stats.score}</span>
                </div>
                <div className="bg-zinc-900/60 p-2.5 rounded-lg text-right">
                  <span className="text-[10px] text-zinc-500 block">بهترین رکورد</span>
                  <span className="text-lg font-bold text-amber-400">{stats.highScore}</span>
                </div>
                <div className="bg-zinc-900/60 p-2.5 rounded-lg text-right">
                  <span className="text-[10px] text-zinc-500 block">سطح نهایی</span>
                  <span className="text-lg font-bold text-white">Lvl {stats.level}</span>
                </div>
                <div className="bg-zinc-900/60 p-2.5 rounded-lg text-right">
                  <span className="text-[10px] text-zinc-500 block">کل پرش‌ها</span>
                  <span className="text-lg font-bold text-zinc-300">{stats.totalJumps}</span>
                </div>
              </div>
            </div>

            {/* Actions panel */}
            <div className="space-y-3 pb-8">
              <button
                onClick={onClickRestart}
                className="w-full py-4 bg-white hover:bg-zinc-200 text-black font-extrabold rounded-xl flex items-center justify-center gap-2 active:scale-95 transition"
                id="restart-button"
              >
                <RefreshCw className="w-5 h-5 shrink-0" />
                <span>شروع مجدد بازی</span>
              </button>

              <button
                onClick={() => setGameState('menu')}
                className="w-full py-2.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-850 rounded-xl text-center text-xs transition"
                id="quit-menu-button"
              >
                بازگشت به منوی تغییر ظاهر توپ
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 5. PAUSED STATE SCREEN */}
      <AnimatePresence>
        {gameState === 'paused' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/90 z-40 flex flex-col justify-center p-6 text-center space-y-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-2 select-none font-sans pt-12">
              <h2 className="text-2xl font-bold text-white">بازی متوقف شده است</h2>
              <p className="text-zinc-400 text-xs">برای از سرگیری مسابقه دکمه زیر را لمس کنید</p>
            </div>

            <div className="space-y-3 max-w-xs mx-auto w-full pb-8">
              <button
                onClick={() => setGameState('playing')}
                className="w-full py-3 bg-white text-black font-extrabold rounded-xl flex items-center justify-center gap-2 active:scale-95 transition text-sm"
                id="resume-button"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>ادامه بازی</span>
              </button>

              <button
                onClick={() => setGameState('menu')}
                className="w-full py-2 bg-zinc-900 text-zinc-400 border border-zinc-800 rounded-xl hover:text-white text-xs transition animate-none"
                id="quit-hud-button"
              >
                منوی اصلی و شخصی‌سازی
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 6. KEYBOARD GUIDE CAPTURE BLOCK - MOBILE HELPER NOTIFICATION */}
      {gameState === 'playing' && (
        <div className="absolute bottom-5 inset-x-0 mx-auto text-center pointer-events-none select-none z-10 font-sans opacity-50 text-[10px] text-zinc-500">
          برای پریدن صفحه را لمس کنید یا دکمه Space را بزنید
        </div>
      )}
    </div>
  );
}
