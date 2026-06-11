/* ============================================================
   PASAPASA GUARDIANS — sound: all generated with Web Audio
   ============================================================ */
"use strict";

const SFX = (() => {
  let ac = null, master = null;
  let muted = localStorage.getItem("guardians_mute") === "1";
  let bgmTimer = null, bgmStep = 0;

  function init() {
    if (ac) { if (ac.state === "suspended") ac.resume(); return; }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) { return; }
    master = ac.createGain();
    master.gain.value = muted ? 0 : 1;
    master.connect(ac.destination);
    startBgm();
  }

  function setMuted(m) {
    muted = m;
    localStorage.setItem("guardians_mute", m ? "1" : "0");
    if (master) master.gain.value = m ? 0 : 1;
  }

  /* --- primitives --- */
  function tone(f0, f1, dur, vol, type = "sine", when = 0) {
    if (!ac) return;
    const t0 = ac.currentTime + when;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t0);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  let _noiseBuf = null;
  function noiseBuf() {
    if (_noiseBuf) return _noiseBuf;
    const len = ac.sampleRate * 0.5;
    _noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
    const d = _noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return _noiseBuf;
  }
  function noise(dur, vol, fc = 1200, q = 1, when = 0) {
    if (!ac) return;
    const t0 = ac.currentTime + when;
    const s = ac.createBufferSource();
    s.buffer = noiseBuf(); s.loop = true;
    const f = ac.createBiquadFilter();
    f.type = "bandpass"; f.frequency.value = fc; f.Q.value = q;
    const g = ac.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t0); s.stop(t0 + dur + 0.05);
  }

  /* --- sound effects --- */
  const fx = {
    click()  { tone(740, 880, 0.05, 0.03, "sine"); },
    shoot()  { tone(560 + Math.random() * 80, 300, 0.06, 0.018, "square"); },
    melee()  { noise(0.08, 0.035, 500, 0.8); tone(190, 90, 0.08, 0.03, "sawtooth"); },
    hit()    { tone(240, 110, 0.07, 0.024, "sawtooth"); noise(0.04, 0.018, 2200); },
    kill()   { tone(300, 560, 0.1, 0.026, "triangle"); noise(0.1, 0.02, 900, 0.6); },
    seed()   { tone(840 + Math.random() * 160, 1500, 0.07, 0.02, "sine"); },
    heart()  { tone(660, 660, 0.1, 0.03, "sine"); tone(990, 990, 0.14, 0.03, "sine", 0.09); },
    level()  { [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.12, 0.035, "triangle", i * 0.07)); },
    pick()   { tone(880, 1320, 0.09, 0.035, "sine"); tone(1320, 1760, 0.12, 0.025, "sine", 0.08); },
    skill()  { tone(220, 760, 0.24, 0.04, "triangle"); noise(0.22, 0.022, 1800, 1.4); },
    dash()   { noise(0.13, 0.03, 2600, 1.2); tone(420, 880, 0.1, 0.015, "sine"); },
    hurt()   { tone(170, 65, 0.18, 0.05, "sawtooth"); noise(0.1, 0.03, 700, 0.8); },
    shield() { tone(520, 260, 0.16, 0.035, "triangle"); },
    thorn()  { tone(720, 480, 0.05, 0.014, "square"); },
    freeze() { tone(1400, 360, 0.3, 0.032, "sine"); noise(0.25, 0.014, 3400, 2); },
    burstS() { noise(0.3, 0.05, 600, 0.7); tone(160, 60, 0.3, 0.05, "sawtooth"); },
    wave()   { tone(130, 130, 0.4, 0.04, "sine"); tone(392, 523, 0.3, 0.025, "triangle", 0.1); },
    boss()   { tone(82, 60, 0.7, 0.06, "sawtooth"); tone(110, 82, 0.7, 0.04, "square", 0.05); },
    clear()  { [659, 784, 988, 1319].forEach((f, i) => tone(f, f, 0.14, 0.03, "triangle", i * 0.08)); },
    over()   { [392, 330, 262, 196].forEach((f, i) => tone(f, f * 0.97, 0.3, 0.04, "triangle", i * 0.22)); },
    heal()   { tone(520, 1040, 0.3, 0.03, "sine"); tone(780, 1560, 0.32, 0.02, "sine", 0.06); },
  };

  function play(name) {
    if (!ac || muted) return;
    if (fx[name]) fx[name]();
  }

  /* --- ambient BGM: slow pads + sparse pentatonic plucks --- */
  const CHORDS = [
    [110.0, 164.8, 220.0, 329.6],   // Am
    [87.31, 130.8, 174.6, 261.6],   // F
    [130.8, 196.0, 261.6, 392.0],   // C
    [98.0, 146.8, 196.0, 293.7],    // G
  ];
  const PENTA = [440, 523.3, 587.3, 659.3, 784, 880];

  function pad(freqs, dur) {
    for (const f of freqs) {
      const t0 = ac.currentTime;
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = "sine";
      o.frequency.value = f * (1 + (Math.random() - 0.5) * 0.003);
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(0.012, t0 + dur * 0.4);
      g.gain.linearRampToValueAtTime(0, t0 + dur);
      o.connect(g); g.connect(master);
      o.start(t0); o.stop(t0 + dur + 0.1);
    }
  }
  function pluck() {
    const f = PENTA[(Math.random() * PENTA.length) | 0];
    tone(f, f * 0.995, 0.9, 0.012, "triangle");
  }

  function startBgm() {
    if (bgmTimer) return;
    const stepFn = () => {
      if (!ac || muted) return;
      pad(CHORDS[bgmStep % CHORDS.length], 4.6);
      if (Math.random() < 0.55) setTimeout(() => { if (!muted) pluck(); }, 600 + Math.random() * 2600);
      bgmStep++;
    };
    stepFn();
    bgmTimer = setInterval(stepFn, 4200);
  }

  return {
    init, play, setMuted,
    get muted() { return muted; },
    toggleMute() { setMuted(!muted); return muted; },
  };
})();
