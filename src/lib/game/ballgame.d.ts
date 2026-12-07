// Types for the ball game (plain JS, see ballgame.js).
export interface BallGame { start(): void; stop(): void; destroy(): void; canvas: HTMLCanvasElement; state(): { scene: string; stage: number; ball: { x: number; y: number; vx: number; vy: number }; hp: number; score: number } }
export function mountBallGame(host: HTMLElement, opts?: { autofocus?: boolean }): BallGame;
