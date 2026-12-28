/**
 * Safari iPadOS-safe Web Audio playback manager.
 * Handles webkitAudioContext fallback, user-gesture unlock, ArrayBuffer decoding,
 * and precise clip-window (offset + duration) playback tracking.
 */
export class StudioAudioEngine {
  private ctx: AudioContext | null = null;
  private source: AudioBufferSourceNode | null = null;
  private gainNode: GainNode | null = null;
  private buffer: AudioBuffer | null = null;

  private isPlaying = false;
  private playStartCtxTime = 0;
  private playStartClipPos = 0; // 0..clipDuration
  private clipOffsetSec = 0;
  private clipDurationSec = 15;
  private pausedClipPos = 0;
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
      this.gainNode.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public async decodeArrayBuffer(arrayBuffer: ArrayBuffer): Promise<AudioBuffer> {
    const ctx = this.getOrCreateContext();
    // Clone buffer because decodeAudioData detaches the ArrayBuffer in Safari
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

    const absStart = this.clipOffsetSec + startPos;
    const remainingClip = Math.max(0.05, this.clipDurationSec - startPos);
    const remainingFile = Math.max(0, this.buffer.duration - absStart);

    const src = ctx.createBufferSource();
    src.buffer = this.buffer;
    src.connect(this.gainNode!);

    this.onEndedCallback = onEnded ?? null;
    this.playStartCtxTime = ctx.currentTime;
    this.playStartClipPos = startPos;
    this.isPlaying = true;
    this.source = src;

    if (remainingFile > 0.01) {
      const playDur = Math.min(remainingClip, remainingFile);
      src.start(0, absStart, playDur);
    }

    src.onended = () => {
      // Only handle natural end if this is still the active source
      if (this.source !== src) return;
      const elapsed = this.getCurrentClipTime();
      if (elapsed >= this.clipDurationSec - 0.12 || remainingFile <= remainingClip) {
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
      this.play(this.clipOffsetSec, this.clipDurationSec, clamped, this.onEndedCallback ?? undefined);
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
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
