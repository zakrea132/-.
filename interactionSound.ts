export type InteractionSound = "soft" | "confirm";

const SOUND_STORAGE_KEY = "rajih-shal-sound-enabled";

export function getSoundEnabled() {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(SOUND_STORAGE_KEY) === "true";
}

export function setSoundEnabled(enabled: boolean) {
  if (typeof window === "undefined") return enabled;
  window.localStorage.setItem(SOUND_STORAGE_KEY, String(enabled));
  window.dispatchEvent(new CustomEvent("rajih-shal-sound-change", { detail: enabled }));
  return enabled;
}

export function playInteractionSound(kind: InteractionSound = "soft") {
  if (!getSoundEnabled() || typeof window === "undefined") return;
  const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return;
  const context = new AudioContextClass();
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const now = context.currentTime;
  const startFrequency = kind === "confirm" ? 520 : 360;
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(startFrequency, now);
  oscillator.frequency.exponentialRampToValueAtTime(kind === "confirm" ? 700 : 430, now + 0.08);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(kind === "confirm" ? 0.045 : 0.025, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.15);
  oscillator.addEventListener("ended", () => void context.close());
}
