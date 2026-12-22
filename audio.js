let context, tone, volume;
export function enableAudio() {
  if (!window.AudioContext) return;
  if (!context) {
    context = new AudioContext();
    tone = context.createOscillator();
    tone.type = "triangle";
    volume = context.createGain();
    volume.gain.value = 0;
    tone.connect(volume).connect(context.destination);
    tone.start();
  }
  context.resume().catch(() => {});
}
export function engine(amount, speed) {
  if (!context) return;
  const now = context.currentTime;
  tone.frequency.setTargetAtTime(47 + Math.abs(speed) * 6, now, 0.14);
  volume.gain.setTargetAtTime(amount * 0.00085, now, 0.08);
}
