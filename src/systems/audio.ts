/**
 * 8-bit 风格程序化音频：WebAudio 直接合成音效与循环 BGM。
 * 零外部素材依赖，符合像素风格。
 */

type SfxName =
  | 'shoot'
  | 'shoot_heavy'
  | 'railgun'
  | 'hit'
  | 'enemy_die'
  | 'player_hurt'
  | 'dash'
  | 'coin'
  | 'item'
  | 'ex'
  | 'door'
  | 'boss_die'
  | 'ui_move'
  | 'ui_confirm'
  | 'charge_full';

class AudioSystem {
  private ctx?: AudioContext;
  private master?: GainNode;
  private bgmGain?: GainNode;
  private bgmTimer?: number;
  private bgmStep = 0;
  private currentBgm: 'battle' | 'boss' | 'title' | null = null;
  private lastSfxAt: Record<string, number> = {};

  /** 需要用户手势后调用 */
  init(): void {
    if (this.ctx) return;
    this.ctx = new AudioContext();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.bgmGain = this.ctx.createGain();
    this.bgmGain.gain.value = 0.32;
    this.bgmGain.connect(this.master);
  }

  private tone(
    freq: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    slideTo?: number,
    delay = 0,
    dest?: AudioNode,
  ): void {
    if (!this.ctx || !this.master) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
    }
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(dest ?? this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  private noise(dur: number, vol: number, delay = 0, filterFreq = 4000): void {
    if (!this.ctx || !this.master) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  sfx(name: SfxName): void {
    if (!this.ctx) return;
    // 限流：同名音效 30ms 内不重复
    const now = performance.now();
    if (now - (this.lastSfxAt[name] ?? 0) < 30) return;
    this.lastSfxAt[name] = now;

    switch (name) {
      case 'shoot':
        this.tone(880, 0.07, 'square', 0.12, 440);
        break;
      case 'shoot_heavy':
        this.tone(520, 0.1, 'square', 0.16, 220);
        this.noise(0.05, 0.06);
        break;
      case 'railgun':
        this.tone(1400, 0.25, 'sawtooth', 0.22, 180);
        this.noise(0.2, 0.14, 0, 6000);
        break;
      case 'hit':
        this.tone(300, 0.05, 'square', 0.1, 200);
        break;
      case 'enemy_die':
        this.tone(400, 0.15, 'square', 0.15, 80);
        this.noise(0.12, 0.1);
        break;
      case 'player_hurt':
        this.tone(200, 0.25, 'sawtooth', 0.2, 60);
        this.noise(0.15, 0.12);
        break;
      case 'dash':
        this.tone(600, 0.1, 'sine', 0.1, 1200);
        break;
      case 'coin':
        this.tone(1200, 0.06, 'square', 0.1);
        this.tone(1600, 0.1, 'square', 0.08, undefined, 0.05);
        break;
      case 'item':
        [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.12, 'square', 0.12, undefined, i * 0.08));
        break;
      case 'ex':
        [262, 330, 392, 523, 659, 784].forEach((f, i) => this.tone(f, 0.15, 'square', 0.14, undefined, i * 0.05));
        this.noise(0.3, 0.1, 0.25);
        break;
      case 'door':
        this.tone(400, 0.15, 'sine', 0.1, 600);
        break;
      case 'boss_die':
        [80, 60, 100, 50].forEach((f, i) => {
          this.tone(f * 4, 0.3, 'sawtooth', 0.18, f, i * 0.15);
          this.noise(0.25, 0.15, i * 0.15, 2000);
        });
        break;
      case 'ui_move':
        this.tone(700, 0.04, 'square', 0.07);
        break;
      case 'ui_confirm':
        this.tone(880, 0.08, 'square', 0.1);
        this.tone(1320, 0.12, 'square', 0.1, undefined, 0.06);
        break;
      case 'charge_full':
        this.tone(1047, 0.08, 'square', 0.12);
        this.tone(1568, 0.15, 'square', 0.1, undefined, 0.07);
        break;
    }
  }

  // ---------- BGM：步进音序器 ----------

  playBgm(kind: 'battle' | 'boss' | 'title'): void {
    if (!this.ctx || this.currentBgm === kind) return;
    this.stopBgm();
    this.currentBgm = kind;
    this.bgmStep = 0;
    const bpm = kind === 'boss' ? 160 : kind === 'battle' ? 132 : 96;
    const stepMs = (60 / bpm / 2) * 1000; // 八分音符
    this.bgmTimer = window.setInterval(() => this.stepBgm(kind), stepMs);
  }

  stopBgm(): void {
    if (this.bgmTimer !== undefined) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = undefined;
    }
    this.currentBgm = null;
  }

  private stepBgm(kind: 'battle' | 'boss' | 'title'): void {
    if (!this.ctx || !this.bgmGain) return;
    const s = this.bgmStep++;
    const bar = Math.floor(s / 8) % 4;
    const beat = s % 8;

    // 音阶（小调，BA 风清爽感用和声小调）
    const A = 220;
    const scale = [1, 9 / 8, 6 / 5, 4 / 3, 3 / 2, 8 / 5, 15 / 8, 2];
    const note = (deg: number, oct = 1) => A * oct * scale[((deg % 7) + 7) % 7] * Math.pow(2, Math.floor(deg / 7));

    if (kind === 'title') {
      // 缓慢琶音
      const prog = [[0, 2, 4], [5, 0, 2], [3, 5, 0], [4, 6, 1]][bar];
      if (beat % 2 === 0) {
        this.tone(note(prog[(beat / 2) % 3], 1), 0.4, 'triangle', 0.1, undefined, 0, this.bgmGain);
      }
      return;
    }

    // bass
    const bassLine = kind === 'boss' ? [0, 0, 3, 3, 5, 5, 4, 4] : [0, 0, 5, 5, 3, 3, 4, 4];
    if (beat % 2 === 0) {
      this.tone(note(bassLine[bar * 2 + (beat >= 4 ? 1 : 0)], 0.5), 0.18, 'triangle', 0.16, undefined, 0, this.bgmGain);
    }
    // kick/hat
    if (beat === 0 || beat === 4) this.noise(0.06, 0.1, 0, 900);
    if (beat % 2 === 1) this.noise(0.02, 0.04, 0, 8000);
    // melody
    const melodyBattle = [0, 2, 4, 2, 5, 4, 2, 0, 4, 5, 7, 5, 4, 2, 1, 2];
    const melodyBoss = [0, 0, 7, 0, 6, 0, 5, 6, 7, 7, 6, 5, 4, 3, 2, 1];
    const mel = kind === 'boss' ? melodyBoss : melodyBattle;
    const mi = (bar * 8 + beat) % 16;
    if ((kind === 'boss' && beat % 2 === 0) || (kind === 'battle' && [0, 2, 3, 5, 6].includes(beat))) {
      this.tone(note(mel[mi], 2), 0.14, 'square', 0.07, undefined, 0, this.bgmGain);
    }
  }
}

export const audio = new AudioSystem();
