export type ChimeKind = 'attention' | 'batch';

// [frequency in Hz, start offset in s]. Attention falls a fifth, A5 to D5; a batch rings once, softer.
const NOTES: Readonly<Record<ChimeKind, readonly (readonly [number, number])[]>> = {
  attention: [
    [880, 0],
    [587.33, 0.16],
  ],
  batch: [[659.25, 0]],
};

const PEAK: Readonly<Record<ChimeKind, number>> = { attention: 0.16, batch: 0.08 };
const DECAY_S = 0.9;

const ring = (
  context: AudioContext,
  note: { readonly frequency: number; readonly at: number; readonly peak: number },
): void => {
  const gain = context.createGain();
  gain.gain.setValueAtTime(0.0001, note.at);
  gain.gain.exponentialRampToValueAtTime(note.peak, note.at + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, note.at + DECAY_S);
  gain.connect(context.destination);
  [1, 2].forEach((harmonic) => {
    const oscillator = context.createOscillator();
    const level = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = note.frequency * harmonic;
    level.gain.value = harmonic === 1 ? 1 : 0.18;
    oscillator.connect(level).connect(gain);
    oscillator.start(note.at);
    oscillator.stop(note.at + DECAY_S + 0.05);
  });
};

// A short chime drawn with the Web Audio API: no audio file, nothing fetched.
export const playChime = (context: AudioContext, kind: ChimeKind): void => {
  NOTES[kind].forEach(([frequency, offset]) => {
    ring(context, { frequency, at: context.currentTime + offset, peak: PEAK[kind] });
  });
};
