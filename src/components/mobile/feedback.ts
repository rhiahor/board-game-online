export const defaults = { sound: false, vibrate: false, motion: true, awake: true };
export type Preferences = typeof defaults;

export function preferences(): Preferences {
  const result = { ...defaults };
  try {
    const saved = JSON.parse(localStorage.getItem('play-preferences') || '{}');
    for (const key of Object.keys(defaults) as (keyof Preferences)[]) {
      if (typeof saved[key] === 'boolean') result[key] = saved[key];
    }
  } catch { /* Storage can be unavailable in private mode. */ }
  return result;
}

let audio: AudioContext | undefined;

// Browsers require a user gesture before playback.
export function unlockSound() {
  if (!window.AudioContext || audio?.state === 'running') return;
  try {
    audio ??= new AudioContext();
    void audio.resume().catch(() => {});
  } catch { /* Sound is optional. */ }
}

export function cue(options = preferences()) {
  if (document.hidden) return;
  if (options.vibrate) navigator.vibrate?.(35);
  if (!options.sound || audio?.state !== 'running') return;
  const tone = audio.createOscillator();
  const gain = audio.createGain();
  const start = audio.currentTime;
  tone.frequency.setValueAtTime(523, start);
  tone.frequency.setValueAtTime(784, start + 0.09);
  gain.gain.setValueAtTime(0.001, start);
  gain.gain.exponentialRampToValueAtTime(0.09, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
  tone.connect(gain).connect(audio.destination);
  tone.start(start);
  tone.stop(start + 0.3);
}
