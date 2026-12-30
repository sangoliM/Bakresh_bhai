(function (GG) {
  'use strict';

  var AudioCtx = window.AudioContext || window.webkitAudioContext;

  function AudioEngine() {
    this.ctx = null;
    this.master = null;
    this.sfxGain = null;
    this.musicGain = null;
    this.muted = false;
    this.unlocked = false;
    this.musicTimer = null;
    this.musicStep = 0;
    this.musicPlaying = false;
    this.worldIndex = 0;
    this.noiseBuffer = null;
  }

  AudioEngine.prototype.init = function () {
    if (this.ctx) return;
    if (!AudioCtx) return;
    try {
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.72;
      this.musicGain.gain.value = 0.22;
      this.master.gain.value = this.muted ? 0 : 0.85;
      this.sfxGain.connect(this.master);
      this.musicGain.connect(this.master);
      this.master.connect(this.ctx.destination);
      this.createNoiseBuffer();
    } catch (e) {
      this.ctx = null;
    }
  };

  AudioEngine.prototype.createNoiseBuffer = function () {
    if (!this.ctx) return;
    var sr = this.ctx.sampleRate;
    var buf = this.ctx.createBuffer(1, sr * 0.4, sr);
    var data = buf.getChannelData(0);
    for (var i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
  };

  AudioEngine.prototype.unlock = function () {
    this.init();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      try { this.ctx.resume(); } catch (e) {}
    }
    this.unlocked = true;
  };

  AudioEngine.prototype.setMuted = function (m) {
    this.muted = !!m;
    if (this.master && this.ctx) {
      var now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.85, now, 0.02);
    }
  };

  AudioEngine.prototype.setWorld = function (idx) {
    this.worldIndex = Math.max(0, Math.min(GG.WORLDS.length - 1, idx));
  };

  AudioEngine.prototype.setMusicDuck = function (ducked) {
    if (!this.musicGain || !this.ctx) return;
    var target = ducked ? 0.09 : 0.22;
    this.musicGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.12);
  };

  AudioEngine.prototype.startMusic = function () {
    if (this.musicPlaying) return;
    this.musicPlaying = true;
    var self = this;
    this.musicStep = 0;
    this.musicTimer = window.setInterval(function () {
      self.tickMusic();
    }, 240); // ~125 BPM eighth notes
  };

  AudioEngine.prototype.stopMusic = function () {
    this.musicPlaying = false;
    if (this.musicTimer) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  };

  AudioEngine.prototype.tickMusic = function () {
    if (!this.ctx || this.ctx.state !== 'running' || this.muted || !this.musicPlaying) return;
    var now = this.ctx.currentTime;
    var step = this.musicStep++;
    var bar = Math.floor(step / 8) % 4;
    var beat = step % 8;

    // World-adapted cheerful chord progressions
    var progressions = [
      // Farm: warm pastoral C - G - Am - F
      [[261.63, 329.63, 392.00], [196.00, 246.94, 293.66], [220.00, 261.63, 329.63], [174.61, 220.00, 261.63]],
      // Candy: sparkling playful D - A - Bm - G
      [[293.66, 369.99, 440.00], [220.00, 277.18, 329.63], [246.94, 293.66, 369.99], [196.00, 246.94, 293.66]],
      // Starry: dreamy cozy Am - F - C - G
      [[220.00, 261.63, 329.63], [174.61, 220.00, 261.63], [261.63, 329.63, 392.00], [196.00, 246.94, 293.66]]
    ];
    var prog = progressions[this.worldIndex] || progressions[0];
    var chord = prog[bar];
    var oscType = this.worldIndex === 0 ? 'triangle' : (this.worldIndex === 1 ? 'sine' : 'sine');

    // Warm plucked bass on beats 0 & 4
    if (beat === 0 || beat === 4) {
      var bass = this.ctx.createOscillator();
      var bg = this.ctx.createGain();
      bass.type = 'triangle';
      bass.frequency.setValueAtTime(chord[0] * 0.5, now);
      bg.gain.setValueAtTime(0.001, now);
      bg.gain.exponentialRampToValueAtTime(0.32, now + 0.018);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      bass.connect(bg);
      bg.connect(this.musicGain);
      bass.start(now);
      bass.stop(now + 0.38);
    }

    // Playful marimba/celesta arpeggio pattern
    var arpOrder = [0, 1, 2, 1, 2, 0, 1, 2];
    if (beat !== 3 && (this.worldIndex !== 2 || beat % 2 === 0 || beat === 7)) {
      var noteFreq = chord[arpOrder[beat]] * (beat >= 4 ? 2 : 1);
      var note = this.ctx.createOscillator();
      var ng = this.ctx.createGain();
      note.type = oscType;
      note.frequency.setValueAtTime(noteFreq, now);
      var dur = this.worldIndex === 2 ? 0.55 : 0.22;
      var peak = this.worldIndex === 2 ? 0.14 : 0.16;
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.exponentialRampToValueAtTime(peak, now + 0.01);
      ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
      note.connect(ng);
      ng.connect(this.musicGain);
      note.start(now);
      note.stop(now + dur + 0.03);
    }

    // Soft airy shaker on off-beats
    if (this.noiseBuffer && (beat === 2 || beat === 6)) {
      var sh = this.ctx.createBufferSource();
      sh.buffer = this.noiseBuffer;
      var flt = this.ctx.createBiquadFilter();
      flt.type = 'highpass';
      flt.frequency.value = 6200;
      var sg = this.ctx.createGain();
      sg.gain.setValueAtTime(0.045, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      sh.connect(flt);
      flt.connect(sg);
      sg.connect(this.musicGain);
      sh.start(now);
      sh.stop(now + 0.06);
    }
  };

  // --- Sound Effects ---
  AudioEngine.prototype.playTone = function (freq, endFreq, dur, type, vol, delay) {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    var t = this.ctx.currentTime + (delay || 0);
    var osc = this.ctx.createOscillator();
    var g = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
    }
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  };

  AudioEngine.prototype.playFlip = function (goingUp) {
    if (!this.ctx || this.muted) return;
    var f0 = goingUp ? 270 : 480;
    var f1 = goingUp ? 640 : 210;
    this.playTone(f0, f1, 0.14, 'triangle', 0.22);
    this.playTone(f0 * 1.5, f1 * 1.25, 0.09, 'sine', 0.09, 0.02);
  };

  AudioEngine.prototype.playLand = function () {
    if (!this.ctx || this.muted) return;
    this.playTone(135, 62, 0.09, 'triangle', 0.16);
    if (this.noiseBuffer && this.ctx.state === 'running') {
      var now = this.ctx.currentTime;
      var src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      var flt = this.ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.value = 600;
      var g = this.ctx.createGain();
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      src.connect(flt);
      flt.connect(g);
      g.connect(this.sfxGain);
      src.start(now);
      src.stop(now + 0.07);
    }
  };

  AudioEngine.prototype.playCorn = function (streak) {
    var scale = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66];
    var f = scale[Math.min(streak || 0, scale.length - 1)];
    this.playTone(f, f * 1.03, 0.13, 'triangle', 0.24);
    this.playTone(f * 2, f * 2.02, 0.09, 'sine', 0.1, 0.015);
  };

  AudioEngine.prototype.playGoldenCorn = function () {
    var notes = [523.25, 659.25, 783.99, 1046.50, 1318.51];
    for (var i = 0; i < notes.length; i++) {
      this.playTone(notes[i], notes[i] * 1.01, 0.22, 'triangle', 0.2, i * 0.045);
    }
  };

  AudioEngine.prototype.playShieldPickup = function () {
    this.playTone(392, 523.25, 0.16, 'sine', 0.22);
    this.playTone(587.33, 783.99, 0.22, 'triangle', 0.18, 0.06);
    this.playTone(1046.5, 1174.66, 0.28, 'sine', 0.14, 0.12);
  };

  AudioEngine.prototype.playShieldBreak = function () {
    this.playTone(920, 260, 0.24, 'triangle', 0.28);
    this.playTone(1380, 440, 0.18, 'sine', 0.16, 0.02);
    this.playTone(220, 140, 0.22, 'sawtooth', 0.08, 0.03);
  };

  AudioEngine.prototype.playCloseCall = function () {
    this.playTone(740, 1180, 0.12, 'sine', 0.13);
    this.playTone(1110, 1480, 0.12, 'sine', 0.09, 0.04);
  };

  AudioEngine.prototype.playCrash = function () {
    // Funny, family-friendly bonk + cute little goat bleat wobble
    this.playTone(165, 58, 0.22, 'triangle', 0.34);
    this.playTone(110, 48, 0.26, 'sawtooth', 0.11, 0.01);
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    var now = this.ctx.currentTime + 0.08;
    var osc = this.ctx.createOscillator();
    var lfo = this.ctx.createOscillator();
    var lfoG = this.ctx.createGain();
    var flt = this.ctx.createBiquadFilter();
    var g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(295, now + 0.34);
    lfo.frequency.value = 26;
    lfoG.gain.value = 28;
    lfo.connect(lfoG);
    lfoG.connect(osc.frequency);
    flt.type = 'bandpass';
    flt.frequency.value = 920;
    flt.Q.value = 2.4;
    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(0.24, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(flt);
    flt.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.38);
    lfo.stop(now + 0.38);
  };

  AudioEngine.prototype.playWorldChange = function () {
    var notes = [392.00, 493.88, 587.33, 783.99];
    for (var i = 0; i < notes.length; i++) {
      this.playTone(notes[i], notes[i] * 1.01, 0.42, 'triangle', 0.18, i * 0.075);
    }
  };

  AudioEngine.prototype.playMissionComplete = function () {
    var notes = [523.25, 659.25, 783.99, 1046.50];
    for (var i = 0; i < notes.length; i++) {
      this.playTone(notes[i], notes[i], 0.25, 'triangle', 0.22, i * 0.065);
    }
  };

  AudioEngine.prototype.playButton = function () {
    this.playTone(540, 720, 0.075, 'triangle', 0.14);
  };

  AudioEngine.prototype.playUnlock = function () {
    var notes = [440, 554.37, 659.25, 880, 1108.73];
    for (var i = 0; i < notes.length; i++) {
      this.playTone(notes[i], notes[i] * 1.01, 0.28, 'sine', 0.18, i * 0.055);
    }
  };

  GG.Audio = new AudioEngine();
})(window.GG = window.GG || {});
