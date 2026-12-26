/** What a thing sounds like: letters are a kalimba, words a soft piano, frames strings, bulbs bells, blocks wood, doors a drum. */
export type Voice = "kalimba" | "piano" | "string" | "bell" | "wood" | "drum";

/** Five notes to the octave, chosen so that any two of them sound good together. */
const STEPS = [0, 2, 4, 7, 9];
const pitch = (note: number) => 220 * 2 ** ((STEPS[((note % 5) + 5) % 5] + 12 * Math.floor(note / 5)) / 12);

/** A small band made of oscillators. Nothing is downloaded. */
export function makeBand(ctx: AudioContext) {
  const out = ctx.createGain();
  out.gain.value = 0.5;
  const even = ctx.createDynamicsCompressor();
  even.threshold.value = -16;
  even.ratio.value = 5;
  out.connect(even).connect(ctx.destination);

  // A little room around the notes: noise that dies away.
  const long = Math.round(ctx.sampleRate * 1.7);
  const tail = ctx.createBuffer(2, long, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const data = tail.getChannelData(c);
    for (let i = 0; i < long; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / long) ** 3.2;
  }
  const room = ctx.createConvolver();
  room.buffer = tail;
  const wet = ctx.createGain();
  wet.gain.value = 0.2;
  room.connect(wet).connect(out);

  const strings = new Map<number, AudioBuffer>();
  /** A plucked string: a burst of noise that goes round and loses its edge. */
  const pluck = (f: number) => {
    const known = strings.get(f);
    if (known) return known;
    const n = Math.round(ctx.sampleRate / f - 0.5);
    const b = ctx.createBuffer(1, Math.round(ctx.sampleRate * 1.6), ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    for (let k = 0; k < 2; k++) for (let i = 1; i < n; i++) d[i] = (d[i] + d[i - 1]) / 2;
    for (let i = n; i < d.length; i++) d[i] = (d[i - n] + d[i - n + 1]) * 0.4985;
    strings.set(f, b);
    return b;
  };

  return {
    close: () => out.disconnect(),
    /** How loud everything is together, from 0 to 1. */
    loud: (to: number, seconds: number) => void out.gain.setTargetAtTime(to, ctx.currentTime, Math.max(0.001, seconds / 3)),
    play(voice: Voice, note: number, pan = 0) {
      const t = ctx.currentTime + 0.004;
      const side = ctx.createStereoPanner();
      side.pan.value = Math.max(-0.7, Math.min(0.7, pan));
      side.connect(out);
      side.connect(room);
      const tone = (f: number, much: number, dies: number, type: OscillatorType = "sine", bend = 0) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = type;
        o.frequency.setValueAtTime(f, t);
        if (bend) o.frequency.exponentialRampToValueAtTime(bend, t + dies * 0.6);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(much, t + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dies);
        o.connect(g).connect(side);
        o.start(t);
        o.stop(t + dies + 0.02);
        o.onended = () => g.disconnect();
      };
      const f = pitch(note);
      if (voice === "kalimba") {
        tone(f, 0.5, 1.1);
        tone(f * 2, 0.1, 0.5);
        tone(f * 5.4, 0.07, 0.12);
      } else if (voice === "piano") {
        tone(f, 0.36, 1.3, "triangle");
        tone(f * 2.002, 0.12, 0.8);
        tone(f * 3.004, 0.05, 0.4);
      } else if (voice === "bell") {
        tone(f * 2, 0.22, 2.2);
        tone(f * 4.02, 0.1, 1.5);
        tone(f * 5.52, 0.06, 0.9);
        tone(f * 8.1, 0.03, 0.4);
      } else if (voice === "wood") {
        tone(f * 2, 0.5, 0.26);
        tone(f * 7.8, 0.13, 0.05);
      } else if (voice === "drum") {
        tone(150, 0.95, 0.5, "sine", 46);
        tone(420, 0.16, 0.05, "triangle");
      } else {
        const s = ctx.createBufferSource(), g = ctx.createGain();
        s.buffer = pluck(f);
        // A string of whole samples is a little out of tune.
        s.playbackRate.value = (f * (Math.round(ctx.sampleRate / f - 0.5) + 0.5)) / ctx.sampleRate;
        g.gain.value = 0.55;
        s.connect(g).connect(side);
        s.start(t);
        s.onended = () => g.disconnect();
      }
      window.setTimeout(() => side.disconnect(), 4500);
    },
  };
}
