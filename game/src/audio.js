// KAMPUNG CUP — synthesized sounds, no audio files: a referee whistle, a kick
// thump, a crowd cheer and a save blip, all made with WebAudio. Audio starts
// on the first user gesture; M toggles mute.
export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  try { muted = localStorage.getItem('kampung-cup.muted') === '1'; } catch { /* private mode */ }

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, vol, when = 0) {
    if (!ctx) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, filterFreq, vol, when = 0) {
    if (!ctx) return;
    const t0 = ctx.currentTime + when;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 0.8;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
    src.stop(t0 + dur);
  }

  return {
    unlock() { ensure(); },
    isMuted() { return muted; },
    toggleMute() {
      muted = !muted;
      try { localStorage.setItem('kampung-cup.muted', muted ? '1' : '0'); } catch { /* ignore */ }
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    whistle() {
      if (!ensure()) return;
      tone(920, 0.22, 'square', 0.16);
      tone(920, 0.3, 'square', 0.16, 0.26);
      tone(1240, 0.4, 'square', 0.14, 0.26);
    },
    kick() {
      if (!ensure()) return;
      tone(95, 0.12, 'sine', 0.5);
      noise(0.08, 300, 0.25);
    },
    cheer() {
      if (!ensure()) return;
      noise(1.4, 900, 0.4);
      noise(1.1, 1400, 0.25, 0.1);
      tone(660, 0.5, 'triangle', 0.1, 0.05);
    },
    save() {
      if (!ensure()) return;
      tone(1240, 0.12, 'square', 0.14);
      tone(1560, 0.16, 'square', 0.12, 0.1);
    },
    /** Play one sound per match event the simulation produced. */
    consume(events) {
      for (const e of events) {
        if (e.type === 'goal') { this.cheer(); this.whistle(); }
        else if (e.type === 'whistle') this.whistle();
        else if (e.type === 'kick') this.kick();
        else if (e.type === 'save') this.save();
      }
    },
  };
}
