export interface BassBoostSettings {
  enabled: boolean;
  gainDb: number; // 0 .. 12 dB
  subPump: boolean;
}

export interface BassBoostNodes {
  input: AudioNode;
  output: AudioNode;
  update: (settings: BassBoostSettings) => void;
  dispose: () => void;
}

/**
 * Builds the Epicenter 50-80 Hz Bass Boost DSP chain on any AudioContext or OfflineAudioContext:
 *   input -> Peaking (62 Hz) -> LowShelf (52 Hz, Sub Pump) -> Soft Limiter (DynamicsCompressorNode) -> output
 */
export function createBassBoostChain(
  ctx: BaseAudioContext,
  initial: BassBoostSettings
): BassBoostNodes {
  const peakFilter = ctx.createBiquadFilter();
  peakFilter.type = 'peaking';
  peakFilter.frequency.value = 62;
  peakFilter.Q.value = 1.15;

  const subShelf = ctx.createBiquadFilter();
  subShelf.type = 'lowshelf';
  subShelf.frequency.value = 52;

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -13;
  compressor.knee.value = 14;
  compressor.ratio.value = 3.5;
  compressor.attack.value = 0.004;
  compressor.release.value = 0.14;

  const makeupGain = ctx.createGain();
  makeupGain.gain.value = 1.0;

  peakFilter.connect(subShelf);
  subShelf.connect(compressor);
  compressor.connect(makeupGain);

  const apply = (s: BassBoostSettings) => {
    const t = ctx.currentTime;
    if (!s.enabled) {
      peakFilter.gain.setValueAtTime(0, t);
      subShelf.gain.setValueAtTime(0, t);
      makeupGain.gain.setValueAtTime(1.0, t);
    } else {
      const clampedDb = Math.max(0, Math.min(12, s.gainDb));
      peakFilter.gain.setValueAtTime(clampedDb, t);
      subShelf.gain.setValueAtTime(s.subPump ? Math.min(5.5, 2.5 + clampedDb * 0.25) : 0, t);
      makeupGain.gain.setValueAtTime(1.05, t);
    }
  };

  apply(initial);

  return {
    input: peakFilter,
    output: makeupGain,
    update: apply,
    dispose: () => {
      try {
        peakFilter.disconnect();
        subShelf.disconnect();
        compressor.disconnect();
        makeupGain.disconnect();
      } catch {
        // Ignore cleanup errors
      }
    },
  };
}
