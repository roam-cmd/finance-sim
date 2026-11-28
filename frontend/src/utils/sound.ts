import type { EventPolarity } from '../constants/gameData';
import { getSoundEnabled } from './storage';

let sharedAudioCtx: AudioContext | null = null;
let lastTickMs = 0;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined' || !getSoundEnabled()) return null;

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedAudioCtx) {
    try {
      sharedAudioCtx = new AudioCtx();
    } catch {
      return null;
    }
  }

  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {
      // Ignore autoplay blocks until user interacts
    });
  }

  return sharedAudioCtx;
}

function playTone(
  freqStart: number,
  freqEnd: number,
  durationSec: number,
  type: OscillatorType,
  peakGain: number,
  delaySec = 0,
) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(20, freqEnd),
      now + durationSec,
    );
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

/**
 * Warm wooden/ceramic pawn drop thock when spawning onto the board.
 */
export function playPawnDrop(): void {
  playTone(230, 88, 0.11, 'triangle', 0.14);
  playTone(540, 290, 0.032, 'sine', 0.05);
}

/**
 * Crisp tabletop wooden clack when stepping onto a tile.
 */
export function playPawnMove(): void {
  playTone(320, 125, 0.085, 'triangle', 0.13);
  playTone(720, 410, 0.024, 'sine', 0.045);
}

/**
 * Launch whoosh + height-synced wooden landing thud for High -> Low cliff leaps.
 */
export function playPawnLeapDown(airDurationSec = 0.45): void {
  const whooshDur = Math.max(0.18, airDurationSec * 0.72);
  const landDelay = Math.max(0.12, airDurationSec - 0.02);
  playTone(340, 520, 0.12, 'sine', 0.04, 0);
  playTone(500, 170, whooshDur, 'sine', 0.048, 0.08);
  playTone(210, 68, 0.15, 'triangle', 0.17, landDelay);
}

/**
 * Crystalline rising harmonic shimmer for Low -> High teleportation.
 */
export function playTeleportAscend(): void {
  playTone(360, 980, 0.24, 'sine', 0.08, 0);
  playTone(540, 1320, 0.22, 'triangle', 0.055, 0.05);
}

/**
 * Subtle tactile mechanical detent tick when rotating/snapping the 3D camera.
 */
export function playCameraTick(): void {
  const nowMs = performance.now();
  if (nowMs - lastTickMs < 75) return;
  lastTickMs = nowMs;
  playTone(920, 480, 0.016, 'sine', 0.028);
}

/**
 * Distinct, subtle chimes for Event outcomes.
 */
export function playEventSound(polarity: EventPolarity): void {
  if (polarity === 'opportunity') {
    playTone(523.25, 523.25, 0.11, 'sine', 0.075, 0);
    playTone(659.25, 659.25, 0.14, 'sine', 0.085, 0.075);
    return;
  }
  if (polarity === 'hazard') {
    playTone(240, 175, 0.16, 'triangle', 0.09, 0);
    playTone(170, 130, 0.18, 'triangle', 0.075, 0.09);
    return;
  }
  // tradeoff
  playTone(440, 440, 0.1, 'triangle', 0.065, 0);
  playTone(554.37, 554.37, 0.12, 'sine', 0.065, 0.07);
}

/**
 * Crisp two-note coin/ledger chime on End Turn settlement.
 */
export function playTurnSettle(): void {
  playTone(587.33, 587.33, 0.09, 'sine', 0.07, 0);
  playTone(880, 880, 0.14, 'sine', 0.08, 0.07);
}

/**
 * Warm brass editorial two-note chime when a new round begins.
 */
export function playNewRoundChime(): void {
  playTone(392, 392, 0.14, 'triangle', 0.08, 0);
  playTone(587.33, 587.33, 0.22, 'sine', 0.085, 0.09);
}

/**
 * Bright ascending 3-note arpeggio shimmer when all 9 wards replenish event tiles.
 */
export function playReplenishChime(): void {
  playTone(440, 440, 0.12, 'sine', 0.075, 0);
  playTone(554.37, 554.37, 0.14, 'sine', 0.08, 0.07);
  playTone(659.25, 880, 0.24, 'triangle', 0.085, 0.14);
}
