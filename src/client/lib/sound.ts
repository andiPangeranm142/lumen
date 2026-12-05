/**
 * Soft chimes via WebAudio — no asset files. A crystal lighting plays a
 * short two-note chime; a solve plays a small rising arpeggio. Everything
 * is guarded: no AudioContext is created until a user gesture has
 * happened, and every failure is swallowed (mute-safe).
 */
let audioContext: AudioContext | undefined;

const getContext = (): AudioContext | undefined => {
  try {
    if (audioContext === undefined) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (Ctor === undefined) {
        return undefined;
      }
      audioContext = new Ctor();
    }
    if (audioContext.state === 'suspended') {
      void audioContext.resume().catch(() => undefined);
    }
    return audioContext;
  } catch {
    return undefined;
  }
};

const tone = (
  context: AudioContext,
  frequency: number,
  startAt: number,
  duration: number,
  volume: number
): void => {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = 'sine';
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0, startAt);
  gain.gain.linearRampToValueAtTime(volume, startAt + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(startAt);
  oscillator.stop(startAt + duration + 0.05);
};

/** A crystal just lit: a soft two-note chime. */
export const playChime = (): void => {
  const context = getContext();
  if (context === undefined) {
    return;
  }
  try {
    const now = context.currentTime;
    tone(context, 880, now, 0.25, 0.08);
    tone(context, 1318.5, now + 0.08, 0.35, 0.06);
  } catch {
    // Sound never breaks gameplay.
  }
};

/** The board is solved: a short rising arpeggio. */
export const playSolve = (): void => {
  const context = getContext();
  if (context === undefined) {
    return;
  }
  try {
    const now = context.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => {
      tone(context, frequency, now + index * 0.09, 0.4, 0.07);
    });
  } catch {
    // Sound never breaks gameplay.
  }
};
