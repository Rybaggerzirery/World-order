// Synthesized SFX + Ambient Nature Soundscapes + Custom Voice Narration Engine

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  endFreq: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.08,
  delay = 0
) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== freq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export const sfx = {
  click(enabled = true) {
    if (!enabled) return;
    playTone(520, 440, 0.055, 'triangle', 0.04);
  },
  snap(enabled = true) {
    if (!enabled) return;
    playTone(560, 740, 0.08, 'triangle', 0.07);
    playTone(880, 960, 0.1, 'sine', 0.05, 0.04);
  },
  wrong(enabled = true) {
    if (!enabled) return;
    playTone(220, 175, 0.12, 'sawtooth', 0.035);
  },
  coin(enabled = true) {
    if (!enabled) return;
    playTone(880, 880, 0.07, 'sine', 0.06);
    playTone(1174, 1320, 0.14, 'sine', 0.06, 0.055);
  },
  victory(enabled = true) {
    if (!enabled) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      playTone(n, n * 1.01, 0.22, 'triangle', 0.07, idx * 0.085);
    });
  },
  punch(enabled = true) {
    if (!enabled) return;
    playTone(180, 58, 0.11, 'sawtooth', 0.09);
    playTone(110, 48, 0.09, 'triangle', 0.08, 0.02);
  },
  heavyHit(enabled = true) {
    if (!enabled) return;
    playTone(145, 42, 0.18, 'sawtooth', 0.11);
    playTone(290, 80, 0.14, 'square', 0.05, 0.01);
  },
  block(enabled = true) {
    if (!enabled) return;
    playTone(300, 190, 0.07, 'triangle', 0.065);
  },
  build(enabled = true) {
    if (!enabled) return;
    playTone(240, 140, 0.09, 'square', 0.045);
    playTone(340, 480, 0.11, 'triangle', 0.055, 0.08);
  },
  water(enabled = true) {
    if (!enabled) return;
    playTone(620, 880, 0.09, 'sine', 0.04);
    playTone(720, 1040, 0.1, 'sine', 0.035, 0.06);
  },
  rankUp(enabled = true) {
    if (!enabled) return;
    playTone(440, 440, 0.12, 'triangle', 0.06, 0);
    playTone(554.37, 554.37, 0.12, 'triangle', 0.06, 0.09);
    playTone(659.25, 659.25, 0.14, 'triangle', 0.06, 0.18);
    playTone(880, 900, 0.32, 'sine', 0.08, 0.27);
  },
  birdChirp(volume = 0.04) {
    const start = 1480 + Math.random() * 680;
    playTone(start, start * 1.28, 0.09, 'sine', volume, 0);
    playTone(start * 1.18, start * 0.92, 0.11, 'sine', volume * 0.85, 0.11);
  },
};

// === AMBIENT NATURE SOUNDSCAPE ENGINE ===
export type NatureScene = 'coastal' | 'city' | 'farm' | 'arena' | 'puzzle';

class NatureAudioEngine {
  private noiseNode: AudioBufferSourceNode | null = null;
  private filterNode: BiquadFilterNode | null = null;
  private gainNode: GainNode | null = null;
  private lfoOsc: OscillatorNode | null = null;
  private chirpTimer: number | null = null;
  private active = false;
  private currentScene: NatureScene = 'coastal';
  private volume = 0.35;

  private ensureGraph() {
    const ctx = getCtx();
    if (!ctx) return null;
    if (this.gainNode && this.filterNode) return ctx;

    // 3-second soft brown/pink noise loop for organic wind / water sound
    const length = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.028 * white) / 1.028;
      lastOut = data[i];
      data[i] *= 2.4;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 380;
    filter.Q.value = 0.7;

    const gain = ctx.createGain();
    gain.gain.value = 0.0001;

    // Gentle breathing wind swell LFO
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.14;
    lfoGain.gain.value = 95;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start();
    lfo.start();

    this.noiseNode = noise;
    this.filterNode = filter;
    this.gainNode = gain;
    this.lfoOsc = lfo;
    return ctx;
  }

  private scheduleBirds(enabled: boolean, scene: NatureScene) {
    if (this.chirpTimer !== null) {
      window.clearInterval(this.chirpTimer);
      this.chirpTimer = null;
    }
    if (!enabled || (scene !== 'farm' && scene !== 'coastal' && scene !== 'city')) return;
    const intervalMs = scene === 'farm' ? 3800 : scene === 'coastal' ? 5400 : 7200;
    this.chirpTimer = window.setInterval(() => {
      if (!this.active) return;
      if (Math.random() < (scene === 'farm' ? 0.75 : 0.45)) {
        sfx.birdChirp(0.03 * this.volume);
      }
    }, intervalMs);
  }

  update(scene: NatureScene, enabled: boolean, volume: number) {
    this.currentScene = scene;
    this.volume = Math.max(0, Math.min(1, volume));
    this.active = enabled && this.volume > 0.01;

    if (!this.active) {
      if (this.gainNode && audioCtx) {
        this.gainNode.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.25);
      }
      this.scheduleBirds(false, scene);
      return;
    }

    const ctx = this.ensureGraph();
    if (!ctx || !this.filterNode || !this.gainNode) return;

    const targetFreq =
      scene === 'city'
        ? 520 // fountain & harbor breeze
        : scene === 'farm'
        ? 440 // sunlit meadow wind
        : scene === 'arena'
        ? 210 // warm wood dojo resonance
        : scene === 'puzzle'
        ? 320 // calm focus breeze
        : 380;

    const targetGain = 0.095 * this.volume;
    this.filterNode.frequency.setTargetAtTime(targetFreq, ctx.currentTime, 0.4);
    this.gainNode.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.35);
    this.scheduleBirds(true, scene);
  }

  preview(scene: NatureScene, volume: number) {
    this.update(scene, true, volume);
    if (scene === 'farm' || scene === 'coastal') {
      sfx.birdChirp(0.045 * Math.max(0.4, volume));
    } else if (scene === 'city') {
      sfx.water(true);
    }
  }

  dispose() {
    if (this.chirpTimer !== null) window.clearInterval(this.chirpTimer);
    try {
      this.noiseNode?.stop();
      this.lfoOsc?.stop();
    } catch {
      // ignore
    }
  }
}

export const natureAudio = new NatureAudioEngine();

// === CUSTOM VOICE RECORDINGS & NARRATION ===
export type NarrationCueId =
  | 'welcome'
  | 'puzzle_enter'
  | 'puzzle_complete'
  | 'city_enter'
  | 'farm_enter'
  | 'arena_enter'
  | 'low_energy'
  | 'form_upgrade';

export interface NarrationCueMeta {
  id: NarrationCueId;
  label: string;
  defaultScript: string;
}

export const NARRATION_CUES: NarrationCueMeta[] = [
  {
    id: 'welcome',
    label: 'Hub Welcome',
    defaultScript: 'Welcome to Wayfare. Choose a puzzle, roam the city, or upgrade your character form.',
  },
  {
    id: 'puzzle_enter',
    label: 'Enter Puzzle Level',
    defaultScript: 'Puzzle started. Drag or tap each interlocking piece onto its matching outline to earn coins, cash, and new costumes.',
  },
  {
    id: 'puzzle_complete',
    label: 'Puzzle Complete',
    defaultScript: 'Puzzle complete! You earned rewards and unlocked stronger gear.',
  },
  {
    id: 'city_enter',
    label: 'Enter Harbor City',
    defaultScript: 'Harbor City Free Roam. Walk the square or scout a block for 1 energy to find loot and build houses.',
  },
  {
    id: 'farm_enter',
    label: 'Enter Valley Farm',
    defaultScript: 'Welcome to the Sunlit Valley Farm. Till the soil, plant seeds, water crops, and harvest at higher rank prices.',
  },
  {
    id: 'arena_enter',
    label: 'Enter Boxing Arena',
    defaultScript: 'Welcome to the Boxing and Martial Arts Arena. Block incoming strikes and unleash your blade-claw combo.',
  },
  {
    id: 'low_energy',
    label: 'Low Energy Alert',
    defaultScript: 'You need more energy. Recharge using coins, cash, the Play Store ad bonus, or the online store.',
  },
  {
    id: 'form_upgrade',
    label: 'Costume Form Upgrade',
    defaultScript: 'Upgrade complete! Your costume has evolved into a stronger cyber form.',
  },
];

const VOICE_STORAGE_KEY = 'wayfare_custom_voices_v1';

export function loadCustomVoices(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(VOICE_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function saveCustomVoice(cueId: NarrationCueId, dataUrl: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const all = loadCustomVoices();
    all[cueId] = dataUrl;
    window.localStorage.setItem(VOICE_STORAGE_KEY, JSON.stringify(all));
    return true;
  } catch {
    return false;
  }
}

export function deleteCustomVoice(cueId: NarrationCueId): void {
  if (typeof window === 'undefined') return;
  try {
    const all = loadCustomVoices();
    delete all[cueId];
    window.localStorage.setItem(VOICE_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // ignore
  }
}

let activeAudioEl: HTMLAudioElement | null = null;

export function stopNarration(): void {
  if (activeAudioEl) {
    activeAudioEl.pause();
    activeAudioEl = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export function narrateCue(
  cueId: NarrationCueId,
  voiceEnabled: boolean,
  customText?: string
): void {
  if (!voiceEnabled || typeof window === 'undefined') return;
  stopNarration();

  const customMap = loadCustomVoices();
  const recorded = customMap[cueId];
  if (recorded) {
    try {
      const el = new Audio(recorded);
      activeAudioEl = el;
      el.volume = 0.95;
      el.play().catch(() => {});
      return;
    } catch {
      // fall through to speech synthesis
    }
  }

  // Automatic spoken narration fallback if no personal recording saved yet
  if ('speechSynthesis' in window) {
    const meta = NARRATION_CUES.find((c) => c.id === cueId);
    const text = customText ?? meta?.defaultScript ?? '';
    if (!text) return;
    try {
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 0.98;
      utter.pitch = 1.0;
      utter.volume = 0.85;
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore synthesis errors
    }
  }
}
