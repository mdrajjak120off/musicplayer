import type {GenreKey} from '../types/music';

// Pure client-side WAV generator for demo-fallback sample audio tracks.
// Producing real PCM WAV Blobs lets demo tracks play through the native HTML5 <audio>
// element so Media Session lock-screen controls, seek, pause, and ended events behave
// identically to real offline audio files — with zero external URLs or CORS issues.

const SAMPLE_RATE = 22050;
const CHORD_SECONDS = 3.2;

const GENRE_VOICINGS: Record<GenreKey, {chords: number[][]; brightness: number; tempoSec: number}> = {
  lofi: {
    chords: [
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [164.81, 196.0, 246.94, 293.66], // Em7
      [146.83, 174.61, 220.0, 261.63], // Dm7
      [130.81, 164.81, 196.0, 246.94], // Cmaj7
    ],
    brightness: 0.14,
    tempoSec: 3.4,
  },
  pop: {
    chords: [
      [220.0, 261.63, 329.63], // Am
      [174.61, 220.0, 261.63], // F
      [130.81, 164.81, 196.0], // C
      [196.0, 246.94, 293.66], // G
    ],
    brightness: 0.22,
    tempoSec: 2.8,
  },
  acoustic: {
    chords: [
      [196.0, 246.94, 293.66, 392.0], // G
      [164.81, 196.0, 246.94, 329.63], // Em
      [130.81, 164.81, 196.0, 261.63], // C
      [146.83, 185.0, 220.0, 293.66], // D
    ],
    brightness: 0.19,
    tempoSec: 3.1,
  },
  edm: {
    chords: [
      [110.0, 164.81, 220.0, 261.63], // Am pad
      [174.61, 220.0, 261.63, 329.63],
      [146.83, 220.0, 261.63, 329.63],
      [164.81, 196.0, 246.94, 329.63],
    ],
    brightness: 0.25,
    tempoSec: 2.0,
  },
  bangla: {
    chords: [
      [146.83, 220.0, 261.63, 293.66], // Open folk D
      [174.61, 220.0, 261.63, 349.23],
      [196.0, 220.0, 293.66, 329.63],
      [146.83, 207.65, 220.0, 293.66],
    ],
    brightness: 0.17,
    tempoSec: 3.2,
  },
  trending: {
    chords: [
      [196.0, 246.94, 293.66, 369.99],
      [164.81, 207.65, 246.94, 329.63],
      [130.81, 164.81, 196.0, 246.94],
      [146.83, 185.0, 220.0, 293.66],
    ],
    brightness: 0.2,
    tempoSec: 2.9,
  },
  hindi: {
    chords: [
      [146.83, 174.61, 220.0, 293.66], // Dm warm drone
      [130.81, 196.0, 246.94, 293.66],
      [116.54, 174.61, 220.0, 261.63],
      [130.81, 164.81, 196.0, 261.63],
    ],
    brightness: 0.18,
    tempoSec: 3.1,
  },
  english: {
    chords: [
      [220.0, 261.63, 329.63, 392.0], // Am7
      [174.61, 220.0, 261.63, 349.23],
      [130.81, 164.81, 196.0, 261.63],
      [196.0, 246.94, 293.66, 392.0],
    ],
    brightness: 0.23,
    tempoSec: 2.7,
  },
};

const blobUrlCache = new Map<string, string>();

function writeAscii(view: DataView, offset: number, text: string): void {
  for (let i = 0; i < text.length; i += 1) {
    view.setUint8(offset + i, text.charCodeAt(i));
  }
}

function buildSampleWavBlob(genre: GenreKey, repetitions = 2): Blob {
  const voicing = GENRE_VOICINGS[genre] ?? GENRE_VOICINGS.lofi;
  const chordDuration = voicing.tempoSec || CHORD_SECONDS;
  const totalChords = voicing.chords.length * repetitions;
  const totalDurationSec = totalChords * chordDuration;
  const numSamples = Math.floor(SAMPLE_RATE * totalDurationSec);
  const dataByteLength = numSamples * 2; // 16-bit mono PCM

  const buffer = new ArrayBuffer(44 + dataByteLength);
  const view = new DataView(buffer);

  // RIFF / WAVE header
  writeAscii(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataByteLength, true);
  writeAscii(view, 8, 'WAVE');
  writeAscii(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 2, true); // Byte rate
  view.setUint16(32, 2, true); // Block align
  view.setUint16(34, 16, true); // Bits per sample
  writeAscii(view, 36, 'data');
  view.setUint32(40, dataByteLength, true);

  let lpState = 0;
  const lpAlpha = 0.08 + voicing.brightness * 0.25;

  for (let i = 0; i < numSamples; i += 1) {
    const t = i / SAMPLE_RATE;
    const chordIdx = Math.floor(t / chordDuration) % voicing.chords.length;
    const chordTime = t % chordDuration;
    const freqs = voicing.chords[chordIdx];

    // Smooth Rhodes-like attack and long warm release envelope
    const attack = Math.min(1, chordTime / 0.14);
    const release = Math.min(1, Math.max(0, (chordDuration - chordTime) / 0.65));
    const decay = Math.exp(-chordTime * (genre === 'edm' ? 0.85 : 0.42));
    const env = attack * release * (0.45 + 0.55 * decay);

    // Subtle rhythmic shimmer for EDM / Pop
    const pulse = genre === 'edm'
      ? 0.72 + 0.28 * Math.sin(2 * Math.PI * 2.0 * chordTime)
      : genre === 'pop'
        ? 0.88 + 0.12 * Math.sin(2 * Math.PI * 1.4 * chordTime)
        : 1.0;

    let sample = 0;
    for (let n = 0; n < freqs.length; n += 1) {
      const f = freqs[n];
      const detune = n % 2 === 0 ? 1.0018 : 0.9982;
      const fundamental = Math.sin(2 * Math.PI * f * t);
      const second = Math.sin(2 * Math.PI * f * 2 * detune * t) * voicing.brightness;
      const gentleArp = n === freqs.length - 1
        ? 0.65 + 0.35 * Math.sin(2 * Math.PI * (genre === 'acoustic' ? 1.1 : 0.5) * chordTime)
        : 1.0;
      sample += (fundamental + second) * gentleArp * (n === 0 ? 0.34 : 0.22);
    }

    // Soft one-pole lowpass filter for warm analog tone
    const shaped = (sample / freqs.length) * env * pulse * 0.78;
    lpState += lpAlpha * (shaped - lpState);

    // Global fade-in and fade-out at track edges so auto-advance is click-free
    const edgeIn = Math.min(1, t / 0.25);
    const edgeOut = Math.min(1, (totalDurationSec - t) / 0.4);
    const finalSample = Math.max(-0.92, Math.min(0.92, lpState * edgeIn * edgeOut));

    view.setInt16(44 + i * 2, Math.round(finalSample * 32767), true);
  }

  return new Blob([buffer], {type: 'audio/wav'});
}

export function getDemoAudioUrl(genre: GenreKey, trackId: string): string {
  const key = `${genre}:${trackId}`;
  const cached = blobUrlCache.get(key);
  if (cached) return cached;

  const blob = buildSampleWavBlob(genre, 2);
  const url = URL.createObjectURL(blob);
  blobUrlCache.set(key, url);
  return url;
}

export function clearDemoAudioCache(): void {
  blobUrlCache.forEach((url) => URL.revokeObjectURL(url));
  blobUrlCache.clear();
}
