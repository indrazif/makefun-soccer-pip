// Every sound is synthesised with WebAudio, so the game ships no audio files: the referee's whistle,
// the thud of a kick (deeper for a shot), the ripple of the net, and a crowd bed whose roar follows
// the excitement of play and bursts when a goal goes in. The crowd is filtered noise kept in the
// mid band so it is still heard on small laptop and phone speakers.

export function createSound() {
  let ctx = null;
  let crowdGain = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let seed = 99;
    for (let i = 0; i < len; i += 1) { seed = (seed * 16807) % 2147483647; data[i] = (seed / 2147483647) * 2 - 1; }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 900;
    band.Q.value = 0.7;
    crowdGain = ctx.createGain();
    crowdGain.gain.value = 0;
    noise.connect(band).connect(crowdGain).connect(ctx.destination);
    noise.start();
    return ctx;
  }

  function tone(freq, dur, type = 'sine', gain = 0.2, slide = 0) {
    if (muted || !ensure()) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  return {
    unlock() { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume(); },
    toggleMute() { muted = !muted; if (crowdGain) crowdGain.gain.value = 0; return muted; },
    get muted() { return muted; },
    whistle(long = false) {
      tone(2900, long ? 0.7 : 0.28, 'square', 0.05);
      tone(3150, long ? 0.7 : 0.28, 'sine', 0.06);
    },
    kick(power = 0.5, shot = false) { tone(shot ? 140 : 210, 0.09, 'triangle', 0.18 + power * 0.2, -80); },
    net() { tone(420, 0.35, 'sawtooth', 0.04, -200); },
    post() { tone(1250, 0.4, 'triangle', 0.12, -300); },
    /** Sets the crowd bed from the match excitement 0..1; `roar` adds the goal burst. */
    crowd(excite, roar = 0) {
      if (muted || !crowdGain) return;
      const target = 0.025 + excite * 0.06 + roar * 0.22;
      crowdGain.gain.setTargetAtTime(target, ctx.currentTime, 0.25);
    },
  };
}
