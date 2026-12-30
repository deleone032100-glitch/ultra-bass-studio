import { BassBoostNodes, BassBoostSettings, createBassBoostChain } from './bassBoostDsp';

/**
 * Safari iPadOS-safe Web Audio playback manager with live Bass Boost DSP chain.
 */
export class StudioAudioEngine {
  private ctx: AudioContext | null = null;
  private source: AudioBufferSourceNode | null = null;
  private gainNode: GainNode | null = null;
  private dspChain: BassBoostNodes | null = null;
  private bassBoostSettings: BassBoostSettings = {
    enabled: false,
    gainDb: 6.5,
    subPump: true,
  };
  private buffer: AudioBuffer | null = null;

  private isPlaying = false;
  private playStartCtxTime = 0;
  private playStartClipPos = 0;
  private clipOffsetSec = 0;
  private clipDurationSec = 15;
  private pausedClipPos = 0;
  private playbackRate = 1.0;
  private onEndedCallback: (() => void) | null = null;

  /**
   * Creates or unlocks the shared AudioContext. MUST be called inside a tap/click on iPad Safari.
   */
  public getOrCreateContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtxCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtxCtor();
      this.gainNode = this.ctx.createGain();
      this.gainNode.gain.value = 1;
      this.dspChain = createBassBoostChain(this.ctx, this.bassBoostSettings);
      this.dspChain.output.connect(this.gainNode);
      this.gainNode.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setBassBoost(settings: BassBoostSettings): void {
    this.bassBoostSettings = { ...settings };
    this.dspChain?.update(this.bassBoostSettings);
  }

  public setPlaybackRate(rate: number): void {
    const clamped = Math.max(0.5, Math.min(1.5, rate));
    if (Math.abs(clamped - this.playbackRate) < 0.001) return;
    if (this.isPlaying && this.ctx && this.source) {
      // Snapshot current clip position before changing rate so playback stays seamless
      const currentPos = this.getCurrentClipTime();
      this.playStartClipPos = currentPos;
      this.playStartCtxTime = this.ctx.currentTime;
      this.source.playbackRate.setValueAtTime(clamped, this.ctx.currentTime);
    }
    this.playbackRate = clamped;
  }

  public async decodeArrayBuffer(arrayBuffer: ArrayBuffer): Promise<AudioBuffer> {
    const ctx = this.getOrCreateContext();
    const copy = arrayBuffer.slice(0);
    const decoded = await new Promise<AudioBuffer>((resolve, reject) => {
      const maybePromise = ctx.decodeAudioData(copy, resolve, reject);
      if (maybePromise && typeof maybePromise.then === 'function') {
        maybePromise.then(resolve).catch(reject);
      }
    });
    this.stop();
    this.buffer = decoded;
    this.pausedClipPos = 0;
    return decoded;
  }

  public getBuffer(): AudioBuffer | null {
    return this.buffer;
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }

  public setClipWindow(offsetSec: number, durationSec: number): void {
    this.clipOffsetSec = Math.max(0, offsetSec);
    this.clipDurationSec = Math.max(1, durationSec);
    if (this.pausedClipPos >= this.clipDurationSec) {
      this.pausedClipPos = 0;
    }
  }

  public play(
    offsetSec: number,
    durationSec: number,
    fromClipPos?: number,
    onEnded?: () => void
  ): void {
    if (!this.buffer) return;
    const ctx = this.getOrCreateContext();
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    this.stopSourceOnly();

    this.clipOffsetSec = Math.max(0, offsetSec);
    this.clipDurationSec = Math.max(1, durationSec);
    const startPos =
      fromClipPos !== undefined
        ? Math.max(0, Math.min(this.clipDurationSec - 0.05, fromClipPos))
        : this.pausedClipPos >= this.clipDurationSec - 0.05
          ? 0
          : this.pausedClipPos;

    const absStart = this.clipOffsetSec + startPos * this.playbackRate;
    const remainingClip = Math.max(0.05, this.clipDurationSec - startPos);
    const remainingSourceNeeded = remainingClip * this.playbackRate;
    const remainingFile = Math.max(0, this.buffer.duration - absStart);

    const src = ctx.createBufferSource();
    src.buffer = this.buffer;
    src.playbackRate.value = this.playbackRate;
    if (this.dspChain) {
      src.connect(this.dspChain.input);
    } else {
      src.connect(this.gainNode!);
    }

    this.onEndedCallback = onEnded ?? null;
    this.playStartCtxTime = ctx.currentTime;
    this.playStartClipPos = startPos;
    this.isPlaying = true;
    this.source = src;

    if (remainingFile > 0.01) {
      const playSourceDur = Math.min(remainingSourceNeeded, remainingFile);
      src.start(0, absStart, playSourceDur);
    }

    src.onended = () => {
      if (this.source !== src) return;
      const elapsed = this.getCurrentClipTime();
      if (elapsed >= this.clipDurationSec - 0.12 || remainingFile <= remainingSourceNeeded) {
        this.isPlaying = false;
        this.pausedClipPos = 0;
        this.source = null;
        this.onEndedCallback?.();
      }
    };
  }

  public pause(): number {
    if (!this.isPlaying) return this.pausedClipPos;
    this.pausedClipPos = this.getCurrentClipTime();
    this.stopSourceOnly();
    this.isPlaying = false;
    return this.pausedClipPos;
  }

  public stop(): void {
    this.stopSourceOnly();
    this.isPlaying = false;
    this.pausedClipPos = 0;
  }

  public seek(clipPosSec: number): void {
    const clamped = Math.max(0, Math.min(this.clipDurationSec, clipPosSec));
    this.pausedClipPos = clamped;
    if (this.isPlaying) {
      this.play(
        this.clipOffsetSec,
        this.clipDurationSec,
        clamped,
        this.onEndedCallback ?? undefined
      );
    }
  }

  public getCurrentClipTime(): number {
    if (!this.isPlaying || !this.ctx) {
      return this.pausedClipPos;
    }
    const elapsed = this.ctx.currentTime - this.playStartCtxTime;
    return Math.min(this.clipDurationSec, Math.max(0, this.playStartClipPos + elapsed));
  }

  private stopSourceOnly(): void {
    if (this.source) {
      try {
        this.source.onended = null;
        this.source.stop();
        this.source.disconnect();
      } catch {
        // Ignore already-stopped source errors on Safari
      }
      this.source = null;
    }
  }

  public dispose(): void {
    this.stop();
    this.dspChain?.dispose();
    this.dspChain = null;
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
