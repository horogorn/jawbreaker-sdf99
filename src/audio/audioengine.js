export const AudioEngine = (() => {
  let ctx = null, master = null, compressor = null, musicBus = null, mediaDest = null;
  let echoDelay = null, echoSend = null, echoFb = null;
  let pulse25Wave = null, pulse12Wave = null, bassCurve = null, noiseBuf = null;
  let stemBuses = {};
  let muted = false, playing = false, paused = false;

  let bpm = 134, baseBpm = 134;
  let step16 = 0, nextNoteTime = 0, beatCount = 0;
  let onBeatCb = null;

  let currentSeedStr = 'RND-' + Math.floor(1000 + Math.random() * 9000);
  let currentSection = 'INTRO';
  let currentGenre = null;
  let currentChordFreqs = [220, 277.18, 329.63, 440];
  let currentChordRootFreq = 220;
  let songBars = [];
  let beatChart = [];
  let inhaleNodes = null;
  let bossMode = false;
  let bossPhase2 = false;
  let dropoutSteps = 0;
  let bossRootMidi = 52;

  const BOSS_SCALE = [0, 1, 4, 5, 7, 8, 10];

  const ARCHETYPES = [
    {
      name: 'SHONEN ANTHEM',
      bpmRange: [132, 144],
      scale: [0, 2, 4, 5, 7, 9, 11],
      verseProg:  [[5, 'min7'], [3, 'maj7'], [4, 'dom7'], [0, 'maj7']],
      chorusProg: [[3, 'maj7'], [4, 'dom7'], [2, 'min7'], [5, 'min7']],
      turnaround: [4, 'dim7'],
      swing: 0.0,
      groove: 'rock',
      leadDuty: '25',
      keyLift: false
    },
    {
      name: 'CYBER-NOIR JAZZ',
      bpmRange: [112, 124],
      scale: [0, 2, 3, 5, 7, 9, 10],
      verseProg:  [[1, 'min7'], [4, 'dom7'], [0, 'min7'], [0, 'min7']],
      chorusProg: [[3, 'maj7'], [2, 'dom7'], [5, 'min7'], [0, 'dom7']],
      turnaround: [4, 'dom7'],
      swing: 0.16,
      groove: 'jazz',
      leadDuty: '25',
      keyLift: false
    },
    {
      name: 'DARK SEINEN DRAMA',
      bpmRange: [118, 132],
      scale: [0, 2, 3, 5, 7, 8, 11],
      verseProg:  [[0, 'min7'], [5, 'maj7'], [6, 'dom7'], [4, 'dom7']],
      chorusProg: [[0, 'min7'], [3, 'min7'], [5, 'maj7'], [4, 'dom7']],
      turnaround: [6, 'dim7'],
      swing: 0.0,
      groove: 'seinen',
      leadDuty: '12',
      keyLift: false
    },
    {
      name: 'BITTERSWEET ED',
      bpmRange: [96, 108],
      scale: [0, 2, 4, 5, 7, 9, 11],
      verseProg:  [[0, 'maj7'], [2, 'min7'], [3, 'maj7'], [3, 'min7']],
      chorusProg: [[3, 'maj7'], [4, 'dom7'], [2, 'dom7'], [5, 'min7']],
      turnaround: [3, 'min7'],
      swing: 0.05,
      groove: 'halftime',
      leadDuty: '25',
      keyLift: false
    },
    {
      name: 'HYPER-CYBER OP',
      bpmRange: [138, 148],
      scale: [0, 2, 3, 5, 7, 8, 10],
      verseProg:  [[0, 'min7'], [6, 'maj7'], [5, 'maj7'], [4, 'dom7']],
      chorusProg: [[5, 'maj7'], [6, 'maj7'], [0, 'min7'], [4, 'dom7']],
      turnaround: [4, 'dom7'],
      swing: 0.0,
      groove: 'tresillo',
      leadDuty: '12',
      keyLift: true
    },
    {
      name: 'TOKYO MATH-ROCK',
      bpmRange: [126, 138],
      scale: [0, 2, 4, 6, 7, 9, 11],
      verseProg:  [[3, 'add9'], [0, 'maj7'], [4, 'add9'], [5, 'min7']],
      chorusProg: [[3, 'maj7'], [4, 'add9'], [2, 'min7'], [5, 'add9']],
      turnaround: [1, 'min7'],
      swing: 0.0,
      groove: 'math',
      leadDuty: '25',
      keyLift: false
    }
  ];

  function midiToFreq(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  function buildPulseWave(ac, duty) {
    const N = 32;
    const real = new Float32Array(N);
    const imag = new Float32Array(N);
    for (let n = 1; n < N; n++) {
      imag[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * duty);
    }
    return ac.createPeriodicWave(real, imag, { disableNormalization: false });
  }

  function makeDistCurve(amount) {
    const n = 256, curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = ((3 + amount) * x * 20 * (Math.PI / 180)) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }

  function createStemBus(panVal, dest) {
    const gain = ctx.createGain();
    gain.gain.value = 1.0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 18000;
    filter.Q.value = 0.7;
    gain.connect(filter);
    if (ctx.createStereoPanner) {
      const pan = ctx.createStereoPanner();
      pan.pan.value = panVal;
      filter.connect(pan);
      pan.connect(dest);
    } else {
      filter.connect(dest);
    }
    return { gain, filter };
  }

  function init() {
    if (ctx) {
      if (ctx.state === 'suspended' && !paused) ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0.0 : 0.72;

    compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 12;
    compressor.ratio.value = 6;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.14;

    musicBus = ctx.createGain();
    musicBus.gain.value = 0.88;
    musicBus.connect(master);

    // 4 Independent Ghost-Stem Buses (subtle stereo placement)
    stemBuses = {
      lead:  createStemBus(-0.08, musicBus),
      bass:  createStemBus(0.0,   musicBus),
      brass: createStemBus(0.14,  musicBus),
      drum:  createStemBus(0.0,   master)
    };

    // Pre-allocated 1-second white noise buffer (zero per-hit GC)
    const nLen = Math.floor(ctx.sampleRate * 1.0);
    noiseBuf = ctx.createBuffer(1, nLen, ctx.sampleRate);
    const nData = noiseBuf.getChannelData(0);
    for (let i = 0; i < nLen; i++) nData[i] = Math.random() * 2 - 1;

    // Dotted-8th GBA Delay Echo
    echoDelay = ctx.createDelay(1.0);
    echoDelay.delayTime.value = (60 / bpm) * 0.75;
    echoFb = ctx.createGain();
    echoFb.gain.value = 0.24;
    echoSend = ctx.createGain();
    echoSend.gain.value = 0.22;
    const echoLp = ctx.createBiquadFilter();
    echoLp.type = 'lowpass';
    echoLp.frequency.value = 2600;
    echoSend.connect(echoDelay);
    echoDelay.connect(echoLp);
    echoLp.connect(echoFb);
    echoFb.connect(echoDelay);
    if (ctx.createStereoPanner) {
      const ep = ctx.createStereoPanner();
      ep.pan.value = 0.18;
      echoLp.connect(ep);
      ep.connect(musicBus);
    } else {
      echoLp.connect(musicBus);
    }

    master.connect(compressor);
    compressor.connect(ctx.destination);

    try {
      mediaDest = ctx.createMediaStreamDestination();
      compressor.connect(mediaDest);
    } catch (e) {}

    pulse25Wave = buildPulseWave(ctx, 0.25);
    pulse12Wave = buildPulseWave(ctx, 0.125);
    bassCurve = makeDistCurve(18);
  }

  function resetStems() {
    if (!ctx) return;
    const t = ctx.currentTime;
    Object.values(stemBuses).forEach(b => {
      b.gain.gain.cancelScheduledValues(t);
      b.gain.gain.setValueAtTime(1.0, t);
      b.filter.frequency.cancelScheduledValues(t);
      b.filter.frequency.setValueAtTime(18000, t);
    });
  }

  function boostStem(stem) {
    if (!ctx || !stemBuses[stem]) return;
    const t = ctx.currentTime;
    const b = stemBuses[stem];
    b.gain.gain.cancelScheduledValues(t);
    b.gain.gain.setValueAtTime(Math.max(b.gain.gain.value, 0.6), t);
    b.gain.gain.linearRampToValueAtTime(1.12, t + 0.02);
    b.gain.gain.setTargetAtTime(1.0, t + 0.08, 0.12);
    b.filter.frequency.cancelScheduledValues(t);
    b.filter.frequency.setTargetAtTime(18000, t, 0.03);
  }

  function muffleStem(stem) {
    if (!ctx || !stemBuses[stem]) return;
    const t = ctx.currentTime;
    const b = stemBuses[stem];
    const recDur = (60.0 / bpm) * 2.0;
    b.gain.gain.cancelScheduledValues(t);
    b.gain.gain.setTargetAtTime(0.34, t, 0.03);
    b.gain.gain.setTargetAtTime(1.0, t + recDur, 0.22);
    b.filter.frequency.cancelScheduledValues(t);
    b.filter.frequency.setTargetAtTime(650, t, 0.03);
    b.filter.frequency.setTargetAtTime(18000, t + recDur, 0.22);
  }

  function duckMusic(t) {
    if (!musicBus) return;
    musicBus.gain.cancelScheduledValues(t);
    musicBus.gain.setValueAtTime(0.88, t);
    musicBus.gain.linearRampToValueAtTime(0.56, t + 0.015);
    musicBus.gain.exponentialRampToValueAtTime(0.88, t + 0.14);
  }

  function playTone(type, freq, t, dur, vol, endFreq, destNode) {
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(destNode || master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function playNoise(t, dur, vol, filterFreq, q, filterType, destNode) {
    if (!noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const flt = ctx.createBiquadFilter();
    flt.type = filterType || 'bandpass';
    flt.frequency.value = filterFreq || 1800;
    flt.Q.value = q || 1.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(destNode || master);
    src.start(t, Math.random() * 0.5, dur + 0.02);
  }

  function playGbaLead(freq, t, dur, vol, duty, destNode) {
    const osc = ctx.createOscillator(), g = ctx.createGain();
    if (duty === '12' && pulse12Wave) osc.setPeriodicWave(pulse12Wave);
    else if (pulse25Wave) osc.setPeriodicWave(pulse25Wave);
    else osc.type = 'square';

    osc.frequency.setValueAtTime(freq * 0.965, t);
    osc.frequency.exponentialRampToValueAtTime(freq, t + 0.025);

    if (dur > 0.24) {
      const lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = 6.2;
      lg.gain.setValueAtTime(0.0, t);
      lg.gain.linearRampToValueAtTime(freq * 0.015, t + 0.16);
      lfo.connect(lg);
      lg.connect(osc.frequency);
      lfo.start(t);
      lfo.stop(t + dur + 0.03);
    }

    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.setValueAtTime(vol * 0.82, t + Math.max(0.02, dur * 0.7));
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);

    osc.connect(g);
    g.connect(destNode || stemBuses.lead.gain);
    if (echoSend && !destNode) g.connect(echoSend);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  function playFmSlapBass(freq, t, dur, isPickup, destNode) {
    const out = destNode || stemBuses.bass.gain;
    const car = ctx.createOscillator(), mod = ctx.createOscillator();
    const modG = ctx.createGain(), shaper = ctx.createWaveShaper();
    const flt = ctx.createBiquadFilter(), g = ctx.createGain();

    car.type = 'triangle';
    car.frequency.setValueAtTime(freq, t);
    mod.type = 'sine';
    mod.frequency.setValueAtTime(freq * 2.0, t);
    modG.gain.setValueAtTime(freq * (isPickup ? 2.4 : 3.6), t);
    modG.gain.exponentialRampToValueAtTime(freq * 0.35, t + 0.065);

    shaper.curve = bassCurve;
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(isPickup ? 1400 : 2100, t);
    flt.frequency.exponentialRampToValueAtTime(340, t + dur);

    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(isPickup ? 0.24 : 0.34, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);

    mod.connect(modG);
    modG.connect(car.frequency);
    car.connect(shaper);
    shaper.connect(flt);
    flt.connect(g);
    g.connect(out);
    car.start(t);
    mod.start(t);
    car.stop(t + dur + 0.02);
    mod.stop(t + dur + 0.02);

    playTone('sine', freq * 0.5, t, Math.min(0.18, dur), isPickup ? 0.14 : 0.24, null, out);
  }

  function playGbaBrass(freqs, t, dur, destNode) {
    const out = destNode || stemBuses.brass.gain;
    freqs.slice(0, 3).forEach(f => {
      [-7, 7].forEach(cents => {
        const osc = ctx.createOscillator(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f * 0.97, t);
        osc.frequency.exponentialRampToValueAtTime(f, t + 0.03);
        osc.detune.value = cents;
        flt.type = 'lowpass';
        flt.Q.value = 2.6;
        flt.frequency.setValueAtTime(900, t);
        flt.frequency.exponentialRampToValueAtTime(3200, t + 0.04);
        flt.frequency.exponentialRampToValueAtTime(1100, t + dur);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.075, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(flt);
        flt.connect(g);
        g.connect(out);
        osc.start(t);
        osc.stop(t + dur + 0.02);
      });
    });
  }

  function playMathGuitar(freq, t, dur) {
    const osc = ctx.createOscillator(), g = ctx.createGain(), flt = ctx.createBiquadFilter();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    flt.type = 'bandpass';
    flt.frequency.value = freq * 2.2;
    flt.Q.value = 1.4;
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.15, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(flt);
    flt.connect(g);
    g.connect(stemBuses.brass.gain);
    if (echoSend) g.connect(echoSend);
    osc.start(t);
    osc.stop(t + dur + 0.02);
    playTone('sine', freq * 2.0, t, 0.05, 0.055, null, stemBuses.brass.gain);
  }

  function playChordPad(freqs, t, dur, vol) {
    freqs.slice(0, 4).forEach(f => {
      playTone('triangle', f, t, dur, vol, null, stemBuses.brass.gain);
    });
  }

  function playRockKick(t) {
    duckMusic(t);
    const out = stemBuses.drum.gain;
    playTone('sine', 150, t, 0.14, 0.54, 36, out);
    playTone('triangle', 95, t, 0.07, 0.30, 42, out);
    playNoise(t, 0.018, 0.15, 2600, 1.0, 'bandpass', out);
  }

  function playRockSnare(t, accent, ghost, destNode) {
    const out = destNode || stemBuses.drum.gain;
    const v = ghost ? 0.12 : (accent ? 0.34 : 0.26);
    playNoise(t, ghost ? 0.05 : 0.14, v, ghost ? 2600 : 1900, 0.9, 'highpass', out);
    playTone('triangle', currentChordRootFreq * (ghost ? 1.0 : 2.0), t, 0.08, ghost ? 0.10 : 0.28, null, out);
  }

  function playHat(t, open) {
    playNoise(t, open ? 0.14 : 0.035, open ? 0.11 : 0.075, 7200, 1.0, 'highpass', stemBuses.drum.gain);
  }

  function playRiserSweep(t, dur) {
    if (!noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 3.2;
    filter.frequency.setValueAtTime(350, t);
    filter.frequency.exponentialRampToValueAtTime(4400, t + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.24, t + dur - 0.005);
    gain.gain.setValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(stemBuses.drum.gain);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  function playCrashImpact(t) {
    const out = stemBuses.drum.gain;
    playNoise(t, 0.55, 0.26, 3800, 1.0, 'highpass', out);
    playTone('sine', 110, t, 0.35, 0.42, 32, out);
  }

  function scaleMidi(rootMidi, scale, stepIdx) {
    const len = scale.length;
    const oct = Math.floor(stepIdx / len);
    const idx = ((stepIdx % len) + len) % len;
    return rootMidi + scale[idx] + oct * 12;
  }

  function buildDiatonicChord(rootMidi, scale, deg, add9) {
    return [
      scaleMidi(rootMidi, scale, deg),
      scaleMidi(rootMidi, scale, deg + 2),
      scaleMidi(rootMidi, scale, deg + 4),
      scaleMidi(rootMidi, scale, deg + (add9 ? 8 : 6))
    ];
  }

  function voiceLeadChord(prevMidi, targetMidi) {
    const voiced = targetMidi.map(m => {
      let v = m;
      while (v < 58) v += 12;
      while (v > 72) v -= 12;
      return v;
    }).sort((a, b) => a - b);
    if (!prevMidi) return voiced;
    const prevAvg = prevMidi.reduce((s, x) => s + x, 0) / prevMidi.length;
    const curAvg = voiced.reduce((s, x) => s + x, 0) / voiced.length;
    if (curAvg - prevAvg > 6) return voiced.map(v => v - 12);
    if (prevAvg - curAvg > 6) return voiced.map(v => v + 12);
    return voiced;
  }

  function snapToChordTone(targetMidi, chordMidi) {
    let best = chordMidi[0] + 12;
    let bestD = 99;
    for (const cm of chordMidi) {
      for (const oct of [0, 12, 24]) {
        const cand = cm + oct;
        const d = Math.abs(cand - targetMidi);
        if (d < bestD) { bestD = d; best = cand; }
      }
    }
    return best;
  }

  function generateFromSeed(rng, seedStr) {
    currentSeedStr = seedStr;
    currentGenre = ARCHETYPES[Math.floor(rng() * ARCHETYPES.length)];
    const [bMin, bMax] = currentGenre.bpmRange;
    baseBpm = Math.floor(bMin + rng() * (bMax - bMin + 1));
    bpm = baseBpm;
    if (echoDelay) echoDelay.delayTime.value = (60 / bpm) * 0.75;

    const rootMidi = 57 + Math.floor(rng() * 7);
    bossRootMidi = rootMidi - 5;
    const scale = currentGenre.scale;

    const contours = ['ARCH', 'RISING', 'FALLING', 'WAVE'];
    const contour = contours[Math.floor(rng() * contours.length)];
    const motif = [0];
    let cur = 2 + Math.floor(rng() * 3);
    let debt = 0;
    for (let i = 0; i < 4; i++) {
      if (i === 0) { motif[0] = cur; continue; }
      let step = 0;
      if (debt > 0) { step = -1; debt--; }
      else if (rng() < 0.25) { step = 3 + Math.floor(rng() * 2); debt = 2; }
      else {
        if (contour === 'ARCH') step = i < 2 ? 1 : -1;
        else if (contour === 'RISING') step = 1;
        else if (contour === 'FALLING') step = -1;
        else step = (i % 2 === 0) ? 1 : -1;
      }
      cur = Math.max(0, Math.min(10, cur + step));
      motif.push(cur);
    }

    songBars = [];
    beatChart = [];
    let prevVoiced = null;

    for (let bar = 0; bar < 16; bar++) {
      let sec = 'INTRO';
      if (bar >= 2 && bar < 6) sec = 'VERSE';
      else if (bar >= 6 && bar < 8) sec = 'BUILD';
      else if (bar >= 8 && bar < 14) sec = 'CHORUS';
      else if (bar >= 14) sec = 'FINALE';

      const prog = (sec === 'CHORUS' || sec === 'FINALE') ? currentGenre.chorusProg : currentGenre.verseProg;
      let [deg, qual] = prog[bar % prog.length];
      if (bar === 5 || bar === 11) [deg, qual] = currentGenre.turnaround;

      const lift = (currentGenre.keyLift && bar >= 12) ? 1 : 0;
      const rawChord = buildDiatonicChord(rootMidi + lift, scale, deg, qual === 'add9');
      const chordMidi = voiceLeadChord(prevVoiced, rawChord);
      prevVoiced = chordMidi;
      const chordFreqs = chordMidi.map(m => midiToFreq(m));
      const bassRootMidi = (sec === 'INTRO' || sec === 'BUILD') ? (rootMidi + lift - 12) : (rawChord[0] - 12);

      const leadSteps = new Array(16).fill(null);
      const isAnswerBar = (bar % 2 === 1);
      const isMath = currentGenre.groove === 'math';

      for (let b = 0; b < 4; b++) {
        const stepPos = b * 4;
        const mDeg = motif[b] + (bar % 4 === 2 ? 2 : 0) + (sec === 'CHORUS' ? 2 : 0);
        let noteMidi = rootMidi + lift + 12 + scale[mDeg % scale.length] + Math.floor(mDeg / scale.length) * 12;
        if (b === 0 || b === 2) noteMidi = snapToChordTone(noteMidi, rawChord);

        const isHold = (isAnswerBar && b === 2) || (sec === 'FINALE' && bar === 15 && b === 0);
        const isRest = (isAnswerBar && b === 3 && !isHold && sec !== 'CHORUS');
        const noteFreq = midiToFreq(noteMidi);

        if (sec === 'INTRO') {
          if (b === 0 || b === 2) leadSteps[stepPos] = { freq: noteFreq, dur: 0.36, deg: mDeg };
        } else if (!isRest) {
          leadSteps[stepPos] = { freq: noteFreq, dur: isHold ? 0.68 : 0.22, deg: mDeg };
          if (!isHold && (b === 1 || b === 3 || isMath)) {
            const passDeg = Math.max(0, mDeg + (isAnswerBar ? -1 : 1));
            const passMidi = rootMidi + lift + 12 + scale[passDeg % scale.length] + Math.floor(passDeg / scale.length) * 12;
            const offset = isMath ? 3 : (b === 3 && rng() < 0.45 ? 3 : 2);
            leadSteps[stepPos + offset] = { freq: midiToFreq(passMidi), dur: 0.15, deg: passDeg };
          }
        }

        let stem = 'lead';
        if (sec === 'INTRO') stem = (b % 2 === 0) ? 'bass' : 'drum';
        else if (sec === 'BUILD') stem = (b === 3) ? 'brass' : (b % 2 === 1 ? 'drum' : 'bass');
        else if (sec === 'CHORUS' && b === 0) stem = 'brass';
        else if (bar % 4 === 3 && b === 3) stem = 'drum';
        else if (b === 1 && rng() < 0.45) stem = 'bass';

        beatChart.push({
          section: sec,
          deg: mDeg,
          hasNote: !!leadSteps[stepPos],
          isDownbeat: b === 0,
          isCadenceHold: isHold,
          isFinaleHit: (bar === 15 && b === 0),
          stem,
          noteFreq
        });
      }

      songBars.push({ sec, chordMidi, chordFreqs, bassRootMidi, leadSteps, isTurnaround: (bar % 4 === 3) });
    }
    currentSection = 'INTRO';
  }

  function scheduleStep(s16, t) {
    const barIdx = Math.floor(s16 / 16) % Math.max(1, songBars.length);
    const localStep = s16 % 16;
    const bar = songBars[barIdx];
    if (!bar) return;

    const secPer16 = 60.0 / (bpm * 4.0);
    const swingDelay = (localStep % 2 === 1) ? (secPer16 * currentGenre.swing) : 0.0;
    const ts = t + swingDelay;
    const groove = currentGenre.groove;
    const fireBeatCallback = (section) => {
      if (localStep % 4 !== 0 || !onBeatCb) return;
      const bNum = beatCount++;
      const delayMs = Math.max(0, (t - ctx.currentTime) * 1000);
      setTimeout(() => {
        if (playing && !paused && onBeatCb) onBeatCb(bNum, { section });
      }, delayMs);
    };

    const inDropout = dropoutSteps > 0;
    if (dropoutSteps > 0) dropoutSteps--;

    if (bossMode) {
      const bossBar = Math.floor(s16 / 16) % 4;
      const chordDeg = [0, 1, 6, 0][bossBar];
      const bossChordMidi = buildDiatonicChord(bossRootMidi, BOSS_SCALE, chordDeg, false);
      currentChordFreqs = bossChordMidi.map(midiToFreq);
      currentChordRootFreq = midiToFreq(scaleMidi(bossRootMidi, BOSS_SCALE, chordDeg));
      currentSection = bossPhase2 ? 'NIGHTMARE' : 'BOSS DUEL';

      if (inDropout) {
        if (localStep % 4 === 0) {
          playTone('sine', currentChordRootFreq * 0.5, ts, secPer16 * 3.8, 0.22, null, stemBuses.bass.gain);
        }
      } else {
        let kick = localStep === 0 || localStep === 3 || localStep === 6 || localStep === 8 || localStep === 10 || localStep === 14;
        if (bossPhase2 && (localStep === 1 || localStep === 9)) kick = true;
        if (kick) playRockKick(ts);
        if (localStep === 4 || localStep === 12) playRockSnare(ts, true, false);
        if (bossPhase2 || localStep % 2 === 0) playHat(ts, bossPhase2 && localStep % 2 !== 0);

        if (localStep % 2 === 0 || (bossPhase2 && (localStep === 14 || localStep === 15))) {
          const bassFreq = currentChordRootFreq * ((localStep === 6 || localStep === 14) ? 1.0 : 0.5);
          playFmSlapBass(bassFreq, ts, secPer16 * 1.8, localStep % 2 !== 0, stemBuses.bass.gain);
        }

        const riffSteps = [0, 3, 6, 10, 12];
        const riffIndex = riffSteps.indexOf(localStep);
        if (riffIndex !== -1) {
          const riffDegrees = [0, 1, 2, 4, 1];
          const riffFreq = midiToFreq(scaleMidi(bossRootMidi, BOSS_SCALE, chordDeg + riffDegrees[riffIndex] + (bossPhase2 ? 7 : 0) + 7));
          playGbaLead(riffFreq, ts, secPer16 * 1.35, 0.16, '12', stemBuses.lead.gain);
        }
        if (localStep === 0 && (bossBar === 0 || bossBar === 1)) {
          playGbaBrass(currentChordFreqs.map(freq => freq * 2.0), ts, secPer16 * 2.2, stemBuses.brass.gain);
        }
      }

      fireBeatCallback(currentSection);
      return;
    }

    currentSection = bar.sec;
    currentChordFreqs = bar.chordFreqs;
    currentChordRootFreq = midiToFreq(bar.bassRootMidi + 12);

    if (barIdx === 7 && localStep >= 12) {
      fireBeatCallback(bar.sec);
      return;
    }

    if (barIdx === 7 && localStep === 0) playRiserSweep(ts, secPer16 * 12.0);
    if (barIdx === 8 && localStep === 0) playCrashImpact(ts);

    // 1. Drums
    let kick = false, snare = false, ghostSnare = false, openHat = false;
    if (groove === 'rock') {
      kick = (localStep === 0 || localStep === 6 || localStep === 8 || localStep === 14);
      snare = (localStep === 4 || localStep === 12);
      openHat = (localStep === 10);
    } else if (groove === 'jazz') {
      kick = (localStep === 0 || localStep === 10);
      snare = (localStep === 4 || localStep === 12);
      ghostSnare = (localStep === 7 || localStep === 15);
      openHat = (localStep === 2 || localStep === 10);
    } else if (groove === 'seinen') {
      kick = (localStep === 0 || localStep === 2 || localStep === 8 || localStep === 10);
      snare = (localStep === 4 || localStep === 12);
    } else if (groove === 'halftime') {
      kick = (localStep === 0 || localStep === 6);
      snare = (localStep === 8);
      openHat = (localStep === 14);
    } else if (groove === 'tresillo') {
      kick = (localStep === 0 || localStep === 3 || localStep === 6 || localStep === 8 || localStep === 11);
      snare = (localStep === 4 || localStep === 12);
    } else if (groove === 'math') {
      kick = (localStep === 0 || localStep === 6 || localStep === 12);
      snare = (localStep === 3 || localStep === 9 || localStep === 14);
      ghostSnare = (localStep === 7);
    }

    if (barIdx === 7 && localStep < 12) {
      if (localStep < 8) {
        if (localStep % 2 === 0) playRockSnare(ts, false, false);
      } else {
        playRockSnare(ts, true, false);
      }
    } else if (bar.isTurnaround && localStep >= 12) {
      if (localStep === 12 || localStep === 14) playRockSnare(ts, true, false);
      else playTone('triangle', 220 - (localStep - 12) * 32, ts, 0.08, 0.28, 85, stemBuses.drum.gain);
    } else if (barIdx !== 7) {
      if (kick) playRockKick(ts);
      if (snare) playRockSnare(ts, bar.sec === 'CHORUS', false);
      else if (ghostSnare) playRockSnare(ts, false, true);
    }
    if (barIdx !== 7 && (localStep % 2 === 0 || openHat)) playHat(ts, openHat);

    // 2. Genre-Specific FM Slap Basslines
    const bRoot = midiToFreq(bar.bassRootMidi);
    const bThird = midiToFreq(bar.bassRootMidi + 3);
    const bFifth = midiToFreq(bar.bassRootMidi + 7);
    const bNinth = midiToFreq(bar.bassRootMidi + 14);

    if (groove === 'rock') {
      if (localStep === 0 || localStep === 6 || localStep === 8) playFmSlapBass(bRoot, ts, secPer16 * 2.0, false);
      else if (localStep === 2 || localStep === 10) playFmSlapBass(bRoot, ts, secPer16 * 1.4, true);
      else if (localStep === 4 || localStep === 12) playFmSlapBass(bRoot * 2.0, ts, secPer16 * 1.2, true);
      else if (localStep === 14) playFmSlapBass(bRoot * 0.89, ts, secPer16 * 1.5, true);
    } else if (groove === 'jazz') {
      if (localStep === 0) playFmSlapBass(bRoot, ts, secPer16 * 3.2, false);
      else if (localStep === 4) playFmSlapBass(bThird, ts, secPer16 * 2.6, true);
      else if (localStep === 7) playFmSlapBass(bFifth, ts, secPer16 * 1.2, true);
      else if (localStep === 8) playFmSlapBass(bFifth, ts, secPer16 * 3.0, false);
      else if (localStep === 12) playFmSlapBass(bRoot * 2.0, ts, secPer16 * 1.8, true);
      else if (localStep === 14) playFmSlapBass(bRoot * 0.944, ts, secPer16 * 1.6, true);
    } else if (groove === 'seinen') {
      if (localStep === 0) playFmSlapBass(bRoot, ts, secPer16 * 6.5, false);
      else if (localStep === 8 || localStep === 10 || localStep === 12 || localStep === 14) {
        playFmSlapBass(localStep === 14 ? bFifth : bRoot, ts, secPer16 * 1.8, localStep !== 8);
      }
    } else if (groove === 'halftime') {
      if (localStep === 0) playFmSlapBass(bRoot, ts, secPer16 * 5.0, false);
      else if (localStep === 6) playFmSlapBass(bFifth, ts, secPer16 * 2.4, true);
      else if (localStep === 10) playFmSlapBass(bRoot * 0.5, ts, secPer16 * 4.5, false);
    } else if (groove === 'tresillo') {
      if (localStep === 0 || localStep === 3 || localStep === 6 || localStep === 8 || localStep === 11) {
        playFmSlapBass(localStep === 6 || localStep === 11 ? bRoot * 2.0 : bRoot, ts, secPer16 * 1.8, localStep % 2 === 1);
      } else if (localStep === 14) {
        playFmSlapBass(bFifth, ts, secPer16 * 1.5, true);
      }
    } else if (groove === 'math') {
      if (localStep === 0 || localStep === 6 || localStep === 12) playFmSlapBass(bRoot, ts, secPer16 * 2.1, false);
      else if (localStep === 3 || localStep === 9) playFmSlapBass(bFifth, ts, secPer16 * 1.6, true);
      else if (localStep === 14) playFmSlapBass(bNinth, ts, secPer16 * 1.5, true);
    }

    // 3. Chords / Brass / Math Guitar
    if (groove === 'math') {
      const arpNote = bar.chordFreqs[localStep % bar.chordFreqs.length] * (localStep % 3 === 0 ? 2.0 : 1.0);
      if (localStep % 2 === 0 || localStep === 3 || localStep === 9) {
        playMathGuitar(arpNote, ts, secPer16 * 1.8);
      }
    } else {
      if (localStep === 0 && (bar.sec === 'CHORUS' || bar.sec === 'FINALE')) {
        playGbaBrass(bar.chordFreqs.map(f => f * 2.0), ts, secPer16 * 4.5);
      } else if (localStep === 0 || localStep === 8) {
        playChordPad(bar.chordFreqs, ts, secPer16 * 6.0, groove === 'halftime' ? 0.08 : 0.05);
      }
    }

    // 4. GBA Lead Melody
    const ln = bar.leadSteps[localStep];
    if (ln) {
      playGbaLead(ln.freq, ts, ln.dur, bar.sec === 'CHORUS' ? 0.14 : 0.10, currentGenre.leadDuty);
    }

    // 5. Beat Callback every 4 sixteenth-notes
    fireBeatCallback(bar.sec);
  }

  return {
    init,
    generateFromSeed,
    boostStem,
    muffleStem,
    resetStems,
    getMediaStream() { init(); return mediaDest ? mediaDest.stream : null; },
    getGenreName() { return currentGenre ? currentGenre.name : 'SHONEN ANTHEM'; },
    getBaseBpm() { return baseBpm; },
    getSeedStr() { return currentSeedStr; },
    getSection() { return currentSection; },
    getBeatChart() { return beatChart; },
    setBpm(newBpm) {
      bpm = newBpm;
      if (echoDelay) echoDelay.delayTime.value = (60 / bpm) * 0.75;
    },
    setBossMode(active, isPhase2 = false) {
      bossMode = !!active;
      bossPhase2 = !!isPhase2;
    },
    triggerDrumDropout(beats) {
      dropoutSteps = Math.max(0, Math.round(beats * 4));
    },
    setOnBeat(cb) { onBeatCb = cb; },
    start() {
      init();
      paused = false;
      if (ctx.state === 'suspended') ctx.resume();
      resetStems();
      dropoutSteps = 0;
      playing = true;
      step16 = 0;
      beatCount = 0;
      nextNoteTime = ctx.currentTime + 0.06;
    },
    stop() {
      playing = false;
      paused = false;
      this.stopInhaleTone();
    },
    pause() {
      paused = true;
      if (ctx && ctx.state === 'running') ctx.suspend();
    },
    resume() {
      paused = false;
      if (ctx && ctx.state === 'suspended') ctx.resume();
    },
    playCountdownTick(isGo) {
      init();
      if (!ctx || muted) return;
      if (ctx.state === 'suspended') ctx.resume();
      playTone('square', isGo ? 880 : 440, ctx.currentTime, isGo ? 0.14 : 0.07, 0.18, null, master);
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0.0 : 0.72;
      return muted;
    },
    update() {
      if (!playing || paused || !ctx) return;
      const secPer16 = 60.0 / (bpm * 4.0);
      while (nextNoteTime < ctx.currentTime + 0.11) {
        scheduleStep(step16, nextNoteTime);
        nextNoteTime += secPer16;
        step16++;
      }
    },
    getBeatInfo() {
      if (!ctx || !playing) return { phase: 0, distFromBeat: 0.5, bpm };
      const secPerBeat = 60.0 / bpm;
      const beatPos = ((ctx.currentTime - nextNoteTime) / secPerBeat + step16 / 4.0) % 1.0;
      const phase = (beatPos + 1.0) % 1.0;
      const distFromBeat = Math.min(phase, 1.0 - phase);
      return { phase, distFromBeat, bpm };
    },
    playUiHover() {
      init(); if (!ctx || muted || paused) return;
      const t = ctx.currentTime;
      playTone('triangle', currentChordFreqs[0] * 2.0, t, 0.035, 0.08, currentChordFreqs[0] * 2.4, master);
    },
    playUiClick() {
      init(); if (!ctx || muted || paused) return;
      const t = ctx.currentTime;
      playTone('square', currentChordFreqs[2] * 2.0, t, 0.06, 0.14, currentChordFreqs[0] * 1.5, master);
      playNoise(t, 0.04, 0.14, 2400, 1.6, 'bandpass', master);
    },
    playJawSnap() {
      init(); if (!ctx || muted) return;
      const t = ctx.currentTime;
      playNoise(t, 0.045, 0.22, 1600, 1.4, 'bandpass', master);
      playTone('triangle', currentChordRootFreq * 2.0, t, 0.045, 0.16, null, master);
    },
    playParrySlap(isPerfect) {
      init(); if (!ctx || muted) return;
      const t = ctx.currentTime;
      playNoise(t, 0.07, 0.28, 3600, 1.3, 'highpass', master);
      if (isPerfect) {
        playTone('triangle', currentChordFreqs[2] * 2.0, t, 0.14, 0.20, null, master);
        boostStem('drum');
      }
    },
    playPerfectCrunch(combo) {
      init(); if (!ctx || muted) return;
      const t = ctx.currentTime;
      const boost = 1.0 + Math.min(combo, 12) * 0.03;
      playGbaLead(currentChordFreqs[0] * 2.0 * boost, t, 0.18, 0.18, '25', master);
      playGbaLead(currentChordFreqs[2] * 2.0 * boost, t + 0.03, 0.18, 0.16, '12', master);
      playNoise(t, 0.06, 0.24, 3400, 1.1, 'bandpass', master);
    },
    playGrazeCrunch() {
      init(); if (!ctx || muted) return;
      const t = ctx.currentTime;
      playTone('triangle', currentChordFreqs[0] * 2.0, t, 0.06, 0.16, null, master);
      playNoise(t, 0.05, 0.14, 1200, 1.2, 'bandpass', master);
    },
    playStemCrunch(stem, isPerfect, combo) {
      init(); if (!ctx || muted) return;
      boostStem(stem);
      if (!isPerfect) { this.playGrazeCrunch(); return; }
      const t = ctx.currentTime;
      const chord = currentChordFreqs;
      if (stem === 'bass') {
        playFmSlapBass(chord[0] * 0.5, t, 0.24, false, master);
        playTone('sine', chord[0] * 0.25, t, 0.22, 0.32, null, master);
        playNoise(t, 0.04, 0.18, 900, 1.4, 'lowpass', master);
      } else if (stem === 'brass') {
        playGbaBrass([chord[0] * 2.0, chord[1] * 2.0, chord[2] * 2.0], t, 0.30, master);
        playNoise(t, 0.06, 0.22, 3200, 1.2, 'bandpass', master);
      } else if (stem === 'drum') {
        playRockSnare(t, true, false, master);
        playTone('triangle', currentChordRootFreq * 2.0, t + 0.04, 0.09, 0.30, null, master);
        playNoise(t, 0.18, 0.22, 5400, 0.8, 'highpass', master);
      } else {
        this.playPerfectCrunch(combo);
      }
    },
    startInhaleTone(noteFreq) {
      init(); if (!ctx || muted) return;
      this.stopInhaleTone();
      boostStem('lead');
      const t = ctx.currentTime;
      const baseFreq = noteFreq || (currentChordFreqs[2] * 2.0);
      const osc = ctx.createOscillator(), lfo = ctx.createOscillator();
      const lfoG = ctx.createGain(), g = ctx.createGain();
      if (pulse25Wave) osc.setPeriodicWave(pulse25Wave);
      else osc.type = 'square';
      osc.frequency.setValueAtTime(baseFreq, t);
      lfo.type = 'sine'; lfo.frequency.value = 7.0;
      lfoG.gain.value = baseFreq * 0.018;
      lfo.connect(lfoG); lfoG.connect(osc.frequency);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.04);
      osc.connect(g); g.connect(master);
      if (echoSend) g.connect(echoSend);
      osc.start(t); lfo.start(t);
      inhaleNodes = { osc, lfo, g, baseFreq };
    },
    bendInhaleTone(progress) {
      if (!inhaleNodes || !ctx) return;
      const bend = progress > 0.65 ? (1.0 + ((progress - 0.65) / 0.35) * 0.059) : 1.0;
      inhaleNodes.osc.frequency.setTargetAtTime(inhaleNodes.baseFreq * bend, ctx.currentTime, 0.03);
    },
    stopInhaleTone() {
      if (!inhaleNodes || !ctx) return;
      const t = ctx.currentTime;
      try {
        inhaleNodes.g.gain.cancelScheduledValues(t);
        inhaleNodes.g.gain.setValueAtTime(inhaleNodes.g.gain.value, t);
        inhaleNodes.g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
        inhaleNodes.osc.stop(t + 0.07);
        inhaleNodes.lfo.stop(t + 0.07);
      } catch (e) {}
      inhaleNodes = null;
    },
    playCrowdCheer(big) {
      init(); if (!ctx || muted) return;
      const t = ctx.currentTime;
      const dur = big ? 0.55 : 0.32;
      playNoise(t, dur, big ? 0.20 : 0.13, 1400, 2.2, 'bandpass', master);
      playNoise(t + 0.03, dur, big ? 0.16 : 0.10, 2400, 2.6, 'bandpass', master);
    },
    playDamage() {
      init(); if (!ctx || muted) return;
      const t = ctx.currentTime;
      playTone('sawtooth', 140, t, 0.26, 0.34, 48, master);
      playNoise(t, 0.18, 0.26, 700, 1.0, 'lowpass', master);
    },
    playBossRoar() {
      init(); if (!ctx || muted) return;
      const t = ctx.currentTime;
      playTone('sawtooth', 92, t, 0.55, 0.28, 52, master);
      playTone('sawtooth', 130, t, 0.55, 0.24, 73, master);
      playNoise(t, 0.45, 0.24, 550, 1.5, 'bandpass', master);
    }
  };
})();