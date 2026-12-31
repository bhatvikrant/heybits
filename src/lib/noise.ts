/** Something to work to, made on the spot: no file to fetch, so it plays with no signal. */
export type Noise = "off" | "rain" | "deep";
let ctx: AudioContext | null = null;
let stop: (() => void) | null = null;

export function play(kind: Noise): void {
  stop?.();
  stop = null;
  if (kind === "off") return;
  ctx ??= new AudioContext();
  void ctx.resume();
  const seconds = 6;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const d = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) {
    const white = Math.random() * 2 - 1;
    if (kind === "deep") { last = (last + 0.02 * white) / 1.02; d[i] = last * 3.2; } else d[i] = white * 0.35;
  }
  // the end runs into the start, so the loop has no click in it
  const fade = Math.floor(ctx.sampleRate / 4);
  for (let i = 0; i < fade; i++) { const t = i / fade; d[i] = d[i] * t + d[d.length - fade + i] * (1 - t); }
  const src = ctx.createBufferSource();
  src.buffer = buffer; src.loop = true; src.loopEnd = seconds - 0.25;
  const filter = ctx.createBiquadFilter();
  filter.type = kind === "rain" ? "bandpass" : "lowpass"; filter.frequency.value = kind === "rain" ? 1800 : 500; filter.Q.value = 0.4;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, ctx.currentTime); gain.gain.linearRampToValueAtTime(kind === "rain" ? 0.35 : 0.6, ctx.currentTime + 0.8);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start();
  const c = ctx;
  stop = () => { gain.gain.cancelScheduledValues(c.currentTime); gain.gain.setTargetAtTime(0, c.currentTime, 0.1); src.stop(c.currentTime + 0.5); };
}
