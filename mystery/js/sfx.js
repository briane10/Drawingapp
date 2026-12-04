/* Sound effects made on the fly with Web Audio (no sound files to download). */
(function (root) {
  'use strict';
  let ctx = null;
  let master = null;
  function ac() {
    if (!ctx) {
      const AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.7;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function noise(sec) {
    const c = ac();
    const buf = c.createBuffer(1, Math.floor(c.sampleRate * sec), c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    return src;
  }
  function env(g, t, a, peak, dec) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
  }
  function tone(freq, t, dur, type, vol, glideTo) {
    const c = ac();
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur);
    env(g, t, 0.01, vol || 0.3, dur);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  function burst(t, dur, vol, filterType, freq, q) {
    const c = ac();
    const n = noise(dur + 0.1);
    const f = c.createBiquadFilter();
    f.type = filterType || 'lowpass';
    f.frequency.value = freq || 1000;
    f.Q.value = q || 1;
    const g = c.createGain();
    env(g, t, 0.005, vol || 0.5, dur);
    n.connect(f).connect(g).connect(master);
    n.start(t);
    n.stop(t + dur + 0.1);
  }

  const FX = {
    crash() {
      const t = ac().currentTime;
      burst(t, 1.4, 0.9, 'lowpass', 900);
      tone(70, t, 1.2, 'sine', 0.8, 35);
      burst(t + 0.05, 0.6, 0.4, 'highpass', 3000);
      [0.15, 0.32, 0.5].forEach((d, i) => tone(900 + i * 370, t + d, 0.5, 'triangle', 0.08));
    },
    chime() {
      const t = ac().currentTime;
      [523, 659, 784, 1046].forEach((f, i) => { tone(f, t + i * 0.22, 1.6, 'sine', 0.18); tone(f * 2.01, t + i * 0.22, 0.8, 'sine', 0.04); });
    },
    bell() {
      const t = ac().currentTime;
      [0, 1.1, 2.2].forEach((d) => { tone(196, t + d, 2.2, 'sine', 0.35); tone(392.5, t + d, 1.4, 'sine', 0.12); tone(588, t + d, 0.9, 'sine', 0.06); });
    },
    ding() {
      const t = ac().currentTime;
      [0, 0.28].forEach((d) => { tone(1568, t + d, 0.7, 'sine', 0.2); tone(3136, t + d, 0.3, 'sine', 0.05); });
    },
    knock() {
      const t = ac().currentTime;
      [0, 0.22, 0.44].forEach((d) => { tone(110, t + d, 0.15, 'sine', 0.8, 60); burst(t + d, 0.06, 0.4, 'lowpass', 600); });
    },
    sting() {
      const t = ac().currentTime;
      [[110, 0.5], [155.6, 0.3], [207.7, 0.25], [220, 0.2]].forEach(([f, v]) => tone(f, t, 2.2, 'sawtooth', v * 0.25));
      burst(t, 0.4, 0.3, 'lowpass', 400);
    },
    gasp() {
      const t = ac().currentTime;
      burst(t, 0.35, 0.25, 'bandpass', 1800, 2);
    },
    whoosh() {
      const t = ac().currentTime;
      const c = ac();
      const n = noise(1);
      const f = c.createBiquadFilter();
      f.type = 'bandpass';
      f.Q.value = 3;
      f.frequency.setValueAtTime(300, t);
      f.frequency.exponentialRampToValueAtTime(3000, t + 0.6);
      const g = c.createGain();
      env(g, t, 0.2, 0.35, 0.5);
      n.connect(f).connect(g).connect(master);
      n.start(t);
      n.stop(t + 1);
    },
    sparkle() {
      const t = ac().currentTime;
      [1318, 1568, 1976, 2637, 3136].forEach((f, i) => tone(f, t + i * 0.07, 0.4, 'sine', 0.08));
    },
    tick() {
      const t = ac().currentTime;
      [0, 0.5, 1, 1.5].forEach((d, i) => burst(t + d, 0.03, 0.4, 'highpass', i % 2 ? 2500 : 3500));
    },
    wind() {
      const t = ac().currentTime;
      const c = ac();
      const n = noise(4);
      const f = c.createBiquadFilter();
      f.type = 'bandpass';
      f.Q.value = 6;
      f.frequency.setValueAtTime(400, t);
      f.frequency.linearRampToValueAtTime(900, t + 1.5);
      f.frequency.linearRampToValueAtTime(350, t + 3.8);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.25, t + 1.2);
      g.gain.linearRampToValueAtTime(0.0001, t + 3.9);
      n.connect(f).connect(g).connect(master);
      n.start(t);
      n.stop(t + 4);
    },
    siren() {
      const t = ac().currentTime;
      for (let i = 0; i < 3; i++) { tone(660, t + i * 0.8, 0.4, 'square', 0.05); tone(880, t + i * 0.8 + 0.4, 0.4, 'square', 0.05); }
    },
    ouch() {
      const t = ac().currentTime;
      tone(1200, t, 0.15, 'triangle', 0.15, 700);
    },

    // ---- board game ----
    dice() {
      const t = ac().currentTime;
      let d = 0;
      for (let i = 0; i < 9; i++) { burst(t + d, 0.035, 0.35 - i * 0.025, 'bandpass', 2400 + (i % 3) * 700, 3); d += 0.045 + i * 0.012; }
      tone(180, t + d, 0.12, 'sine', 0.35, 90);
      burst(t + d, 0.05, 0.3, 'lowpass', 900);
    },
    step() { const t = ac().currentTime; tone(95, t, 0.09, 'sine', 0.35, 60); burst(t, 0.04, 0.12, 'lowpass', 500); },
    sand() { const t = ac().currentTime; burst(t, 0.12, 0.18, 'bandpass', 3000, 0.8); },
    squeak() { const t = ac().currentTime; tone(1800, t, 0.07, 'sine', 0.08, 2600); },
    door() {
      const t = ac().currentTime;
      tone(140, t, 0.6, 'sawtooth', 0.05, 220);
      tone(160, t + 0.05, 0.55, 'sawtooth', 0.04, 260);
      tone(70, t + 0.55, 0.2, 'sine', 0.5, 45);
    },
    splash() { const t = ac().currentTime; burst(t, 0.5, 0.35, 'bandpass', 1200, 0.7); tone(600, t, 0.2, 'sine', 0.06, 1400); },
    whistle() { const t = ac().currentTime; [0, 0.18].forEach((d) => { tone(2300, t + d, 0.14, 'sine', 0.15); tone(2340, t + d, 0.14, 'sine', 0.1); }); },
    thunder() {
      const t = ac().currentTime;
      burst(t, 2.2, 0.8, 'lowpass', 300);
      burst(t + 0.05, 0.25, 0.4, 'highpass', 1500);
      tone(55, t, 1.8, 'sine', 0.5, 35);
    },
    wave() {
      const c = ac();
      const t = c.currentTime;
      const n = noise(2.6);
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(300, t);
      f.frequency.linearRampToValueAtTime(2400, t + 1.1);
      f.frequency.linearRampToValueAtTime(500, t + 2.5);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.6, t + 1.0);
      g.gain.linearRampToValueAtTime(0.0001, t + 2.5);
      n.connect(f).connect(g).connect(master);
      n.start(t);
      n.stop(t + 2.6);
    },
    drumroll() {
      const t = ac().currentTime;
      for (let i = 0; i < 26; i++) burst(t + i * 0.055, 0.05, 0.12 + i * 0.012, 'bandpass', 1800, 1.2);
      burst(t + 1.45, 0.6, 0.45, 'highpass', 5000);
    },
    fanfare() {
      const t = ac().currentTime;
      [[523, 0], [659, 0.14], [784, 0.28], [1046, 0.46]].forEach(([f, d]) => { tone(f, t + d, d === 0.46 ? 1.2 : 0.18, 'square', 0.07); tone(f / 2, t + d, d === 0.46 ? 1.2 : 0.18, 'triangle', 0.12); });
      [523, 659, 784].forEach((f) => tone(f, t + 0.46, 1.4, 'sawtooth', 0.04));
      burst(t + 0.46, 0.8, 0.25, 'highpass', 6000);
    },
    buzzer() { const t = ac().currentTime; tone(150, t, 0.7, 'sawtooth', 0.18, 90); tone(155, t, 0.7, 'square', 0.08, 92); },
    pop() { const t = ac().currentTime; tone(660, t, 0.08, 'sine', 0.18, 990); },
    yourturn() { const t = ac().currentTime; tone(880, t, 0.25, 'sine', 0.2); tone(1319, t + 0.14, 0.4, 'sine', 0.2); },
    cardflip() { const t = ac().currentTime; burst(t, 0.08, 0.3, 'highpass', 3000); tone(700, t + 0.06, 0.15, 'triangle', 0.12, 1100); },
    pickup() { const t = ac().currentTime; [784, 988, 1175, 1568].forEach((f, i) => tone(f, t + i * 0.06, 0.22, 'square', 0.05)); },
    dundun() { const t = ac().currentTime; [[196, 0], [185, 0.32], [147, 0.64]].forEach(([f, d]) => { tone(f, t + d, d ? 0.9 : 0.25, 'sawtooth', 0.1); tone(f / 2, t + d, d ? 0.9 : 0.25, 'triangle', 0.25); }); },
    cheer() {
      const c = ac();
      const t = c.currentTime;
      const n = noise(3);
      const f = c.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 1400;
      f.Q.value = 0.6;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.5, t + 0.4);
      g.gain.linearRampToValueAtTime(0.0001, t + 2.8);
      n.connect(f).connect(g).connect(master);
      n.start(t);
      n.stop(t + 3);
    },
  };

  // ---------------- background music (made up on the spot, one tune per theme) ----------------
  const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const SONGS = {
    // spooky harpsichord in D minor
    manor: { bpm: 76, chords: [[50, 53, 57], [46, 50, 53], [43, 46, 50], [45, 49, 52]], scale: [62, 64, 65, 67, 69, 70, 72, 74], style: 'manor' },
    // sunny marimba + steel drum calypso in C major
    island: { bpm: 112, chords: [[48, 52, 55], [53, 57, 60], [55, 59, 62], [48, 52, 55]], scale: [72, 74, 76, 79, 81, 84], style: 'island' },
    // stadium organ + stomps in G major
    sports: { bpm: 126, chords: [[55, 59, 62], [48, 52, 55], [50, 54, 57], [55, 59, 62]], scale: [67, 69, 71, 74, 76, 79], style: 'sports' },
  };
  let bus = null;
  let song = null;
  let songId = null;
  let timer = null;
  let nextTime = 0;
  let stepN = 0;
  let volume = 0.3;
  let ducked = false;
  function busNode() {
    const c = ac();
    if (!bus) { bus = c.createGain(); bus.gain.value = 0.0001; bus.connect(master); }
    return bus;
  }
  function setBus(to, sec) {
    const c = ac();
    if (!c) return;
    const b = busNode();
    b.gain.cancelScheduledValues(c.currentTime);
    b.gain.setValueAtTime(Math.max(0.0001, b.gain.value), c.currentTime);
    b.gain.linearRampToValueAtTime(Math.max(0.0001, to), c.currentTime + (sec || 0.6));
  }
  function mnote(m, t, dur, type, vol, opts) {
    const c = ac();
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(midi(m), t);
    if (opts && opts.detune) o.detune.value = opts.detune;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + ((opts && opts.attack) || 0.008));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let out = g;
    if (opts && opts.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = opts.lp; g.connect(f); out = f; }
    o.connect(g);
    out.connect(busNode());
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  function mdrum(kind, t, vol) {
    const c = ac();
    if (kind === 'kick') {
      const o = c.createOscillator();
      const g = c.createGain();
      o.frequency.setValueAtTime(140, t);
      o.frequency.exponentialRampToValueAtTime(45, t + 0.15);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      o.connect(g).connect(busNode());
      o.start(t);
      o.stop(t + 0.25);
      return;
    }
    const n = noise(0.2);
    const f = c.createBiquadFilter();
    f.type = kind === 'clap' ? 'bandpass' : 'highpass';
    f.frequency.value = kind === 'clap' ? 1500 : kind === 'shaker' ? 5000 : 7500;
    const g = c.createGain();
    const len = kind === 'clap' ? 0.12 : 0.04;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    n.connect(f).connect(g).connect(busNode());
    n.start(t);
    n.stop(t + len + 0.02);
  }
  // A short, catchy loop: 4 chords × 2 phrases. The melody is "random" but repeats, so it sounds like a tune.
  function melodyNote(phrase, bar, st) {
    const seed = (phrase % 2) * 997 + bar * 131 + st * 17 + 7;
    const r = ((Math.sin(seed) * 10000) % 1 + 1) % 1;
    return r;
  }
  function scheduleStep(n, t) {
    const S16 = 60 / song.bpm / 4;
    const st = n % 16;
    const bar = Math.floor(n / 16) % 4;
    const phrase = Math.floor(n / 64);
    const ch = song.chords[bar];
    const r = melodyNote(phrase, bar, st);
    const pick = song.scale[Math.floor(r * 997) % song.scale.length];
    if (song.style === 'manor') {
      if (st % 2 === 0) mnote(ch[(st / 2) % 3] + 12 + (st >= 8 ? 12 : 0), t, S16 * 3, 'sawtooth', 0.035, { lp: 1800 });
      if (st === 0 || st === 8) mnote(ch[0] - 12, t, S16 * 7, 'triangle', 0.14);
      if (st === 0) ch.forEach((m) => mnote(m, t, S16 * 15, 'sine', 0.035, { attack: 0.4 }));
      if (st % 4 === 2 && r > 0.55) mnote(pick, t, S16 * 3, 'triangle', 0.06);
      if (st === 0 && bar === 0 && phrase % 2 === 1) mnote(86, t, 2.2, 'sine', 0.03);
    } else if (song.style === 'island') {
      if (st === 0 || st === 8) mnote(ch[0] - 12, t, S16 * 3, 'triangle', 0.18);
      if (st === 6 || st === 14) mnote(ch[2] - 12, t, S16 * 2, 'triangle', 0.13);
      if (st % 4 === 2) ch.forEach((m) => mnote(m + 12, t, 0.22, 'sine', 0.035));
      if (st % 2 === 0 && r > 0.45) { mnote(pick, t, 0.35, 'sine', 0.06); mnote(pick + 12, t, 0.18, 'sine', 0.015, { detune: 8 }); }
      mdrum('shaker', t, st % 4 === 2 ? 0.06 : 0.025);
      if (st === 4 || st === 12) mdrum('clap', t, 0.05);
    } else {
      if (st === 0 || st === 8) mdrum('kick', t, 0.35);
      if (st === 4 || st === 12) mdrum('clap', t, 0.12);
      if (st % 2 === 0) mdrum('hat', t, 0.03);
      if (st % 2 === 0) mnote(ch[0] - 12, t, S16 * 1.6, 'triangle', 0.13);
      if (st === 0 || st === 6 || st === 10) ch.forEach((m) => mnote(m + 12, t, S16 * 3, 'square', 0.018, { lp: 2200 }));
      if (st % 2 === 0 && r > 0.5) mnote(pick, t, S16 * 2, 'square', 0.03, { lp: 2600 });
    }
  }
  function tick() {
    const c = ac();
    if (!c || !song) return;
    while (nextTime < c.currentTime + 0.2) {
      scheduleStep(stepN, nextTime);
      nextTime += 60 / song.bpm / 4;
      stepN++;
    }
  }
  const Music = {
    play(id) {
      if (!ac() || !SONGS[id]) return;
      if (songId === id && timer) return;
      Music.stop(true);
      song = SONGS[id];
      songId = id;
      stepN = 0;
      nextTime = ac().currentTime + 0.1;
      setBus(ducked ? volume * 0.3 : volume, 1.2);
      timer = setInterval(tick, 40);
    },
    stop(quick) {
      if (timer) clearInterval(timer);
      timer = null;
      songId = null;
      song = null;
      if (bus) setBus(0.0001, quick ? 0.1 : 0.8);
    },
    duck(on) { if (ducked === !!on) return; ducked = !!on; if (timer) setBus(ducked ? volume * 0.3 : volume, 0.6); },
    playing: () => songId,
  };

  root.Sfx = {
    unlock() { ac(); },
    play(name) { try { if (FX[name] && ac()) FX[name](); } catch (e) { /* audio not available */ } },
    names: Object.keys(FX),
    Music,
  };
})(window);
