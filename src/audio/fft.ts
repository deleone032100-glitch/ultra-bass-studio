/**
 * Lightweight in-place Radix-2 Cooley-Tukey FFT in pure TypeScript.
 * Used identically for live preview and deterministic frame-by-frame MP4 export.
 */
export function computeMagnitudeSpectrum(
  input: Float32Array,
  binsOut: number
): Float32Array {
  const n = input.length; // Must be power of 2 (e.g. 512 or 1024)
  const real = new Float32Array(n);
  const imag = new Float32Array(n);

  // Apply Hann window to eliminate spectral leakage
  const factor = (2 * Math.PI) / (n - 1);
  for (let i = 0; i < n; i++) {
    const win = 0.5 * (1 - Math.cos(factor * i));
    real[i] = input[i] * win;
  }

  // Bit-reversal permutation
  let j = 0;
  for (let i = 1; i < n; i++) {
    let bit = n >> 1;
    while (j & bit) {
      j ^= bit;
      bit >>= 1;
    }
    j ^= bit;
    if (i < j) {
      const tr = real[i];
      real[i] = real[j];
      real[j] = tr;
    }
  }

  // Iterative FFT butterflies
  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1;
    const angle = (-2 * Math.PI) / len;
    const wLenReal = Math.cos(angle);
    const wLenImag = Math.sin(angle);

    for (let i = 0; i < n; i += len) {
      let wReal = 1;
      let wImag = 0;
      for (let k = 0; k < half; k++) {
        const uReal = real[i + k];
        const uImag = imag[i + k];
        const vReal = real[i + k + half] * wReal - imag[i + k + half] * wImag;
        const vImag = real[i + k + half] * wImag + imag[i + k + half] * wReal;

        real[i + k] = uReal + vReal;
        imag[i + k] = uImag + vImag;
        real[i + k + half] = uReal - vReal;
        imag[i + k + half] = uImag - vImag;

        const nextWReal = wReal * wLenReal - wImag * wLenImag;
        wImag = wReal * wLenImag + wImag * wLenReal;
        wReal = nextWReal;
      }
    }
  }

  const halfN = n >> 1;
  const out = new Float32Array(binsOut);
  const invN = 2 / n;

  // Group FFT bins into binsOut buckets (covering 0..halfN, emphasizing low-end resolution)
  const stride = Math.max(1, halfN / binsOut);
  for (let b = 0; b < binsOut; b++) {
    const start = Math.floor(b * stride);
    const end = Math.min(halfN, Math.max(start + 1, Math.floor((b + 1) * stride)));
    let sum = 0;
    for (let i = start; i < end; i++) {
      sum += Math.hypot(real[i], imag[i]) * invN;
    }
    out[b] = sum / (end - start);
  }

  return out;
}
