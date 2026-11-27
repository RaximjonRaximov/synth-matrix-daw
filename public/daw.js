// SYNTH MATRIX // 16-Step Web Audio Sequencer DAW
(function() {
  'use strict';

  // --- AUDIO ENGINE ---
  class SynthEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.filter = null;
      this.delay = null;
      this.delayFeedback = null;
      this.analyser = null;
      this.noiseBuffer = null;
      this.initialized = false;
    }

    init() {
      if (this.initialized) {
        if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();

      // Master Gain
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.8, this.ctx.currentTime);

      // Lowpass Filter
      this.filter = this.ctx.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.frequency.setValueAtTime(3000, this.ctx.currentTime);
      this.filter.Q.setValueAtTime(2.5, this.ctx.currentTime);

      // Delay Line
      this.delay = this.ctx.createDelay(1.0);
      this.delay.delayTime.setValueAtTime(0.25, this.ctx.currentTime);

      this.delayFeedback = this.ctx.createGain();
      this.delayFeedback.gain.setValueAtTime(0.35, this.ctx.currentTime);

      this.delay.connect(this.delayFeedback);
      this.delayFeedback.connect(this.delay);

      // Analyser Node for Visualizer
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;

      // Routing: Synth -> Filter -> Delay/Dry -> Master -> Analyser -> Output
      this.filter.connect(this.masterGain);
      this.filter.connect(this.delay);
      this.delay.connect(this.masterGain);

      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);

      // Create White Noise buffer for Snares & Hi-Hats
      const bufferSize = this.ctx.sampleRate * 1.5;
      this.noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      this.initialized = true;
    }

    playKick(time) {
      if (!this.initialized) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(160, time);
      osc.frequency.exponentialRampToValueAtTime(35, time + 0.12);

      gain.gain.setValueAtTime(1.0, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.3);

      osc.connect(gain);
      gain.connect(this.filter);

      osc.start(time);
      osc.stop(time + 0.3);
    }

    playSnare(time) {
      if (!this.initialized) return;
      // Noise burst
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const noiseFilter = this.ctx.createBiquadFilter();
      noiseFilter.type = 'highpass';
      noiseFilter.frequency.setValueAtTime(1200, time);

      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.7, time);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, time + 0.18);

      noise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(this.filter);

      // Body tone
      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(190, time);
      osc.frequency.exponentialRampToValueAtTime(80, time + 0.08);

      oscGain.gain.setValueAtTime(0.5, time);
      oscGain.gain.exponentialRampToValueAtTime(0.001, time + 0.12);

      osc.connect(oscGain);
      oscGain.connect(this.filter);

      noise.start(time);
      noise.stop(time + 0.2);
      osc.start(time);
      osc.stop(time + 0.15);
    }

    playHiHat(time) {
      if (!this.initialized) return;
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const bandpass = this.ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.setValueAtTime(9000, time);
      bandpass.Q.setValueAtTime(4, time);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.4, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05);

      noise.connect(bandpass);
      bandpass.connect(gain);
      gain.connect(this.filter);

      noise.start(time);
      noise.stop(time + 0.06);
    }

    playBass(time, step) {
      if (!this.initialized) return;
      const notes = [55, 55, 65.41, 73.42, 55, 82.41, 73.42, 65.41]; // A1, C2, D2, E2...
      const freq = notes[step % notes.length];

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, time);

      gain.gain.setValueAtTime(0.65, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.2);

      osc.connect(gain);
      gain.connect(this.filter);

      osc.start(time);
      osc.stop(time + 0.22);
    }

    playLead(time, step) {
      if (!this.initialized) return;
      const scale = [220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33]; // A minor pentatonic / full
      const freq = scale[(step * 2) % scale.length];

      // Dual detuned oscillators
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc1.type = 'sawtooth';
      osc2.type = 'square';

      osc1.frequency.setValueAtTime(freq, time);
      osc2.frequency.setValueAtTime(freq * 1.008, time); // Detuned

      gain.gain.setValueAtTime(0.3, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.28);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(this.filter);

      osc1.start(time);
      osc2.start(time);
      osc1.stop(time + 0.3);
      osc2.stop(time + 0.3);
    }
  }

  const audio = new SynthEngine();

  // --- SEQUENCER STATE ---
  const instruments = [
    { id: 'kick',  name: '🔴 KICK SUB-808',   color: '#ff3344' },
    { id: 'snare', name: '🟡 GATED SNARE',    color: '#ffee00' },
    { id: 'hihat', name: '⚪ CRISP HI-HAT',   color: '#ffffff' },
    { id: 'bass',  name: '🟣 CYBER SAW BASS', color: '#9d4edd' },
    { id: 'lead',  name: '🔵 NEON SYNTH LEAD',color: '#00f3ff' }
  ];

  let grid = {
    kick:  new Array(16).fill(0),
    snare: new Array(16).fill(0),
    hihat: new Array(16).fill(0),
    bass:  new Array(16).fill(0),
    lead:  new Array(16).fill(0)
  };

  let mutes = { kick: false, snare: false, hihat: false, bass: false, lead: false };
  let solos = { kick: false, snare: false, hihat: false, bass: false, lead: false };

  let isPlaying = false;
  let currentStep = 0;
  let bpm = 128;
  let swing = 0;
  let timerId = null;

  // --- RENDER MATRIX DOM ---
  const tracksBody = document.getElementById('tracks-body');

  function renderMatrix() {
    tracksBody.innerHTML = '';
    instruments.forEach(inst => {
      const row = document.createElement('div');
      row.className = `track-row track-${inst.id}`;

      // Left Track Info
      const info = document.createElement('div');
      info.className = 'track-info';
      info.innerHTML = `
        <span class="inst-name" style="color: ${inst.color}">${inst.name}</span>
        <div>
          <button class="track-btn-mute" data-inst="${inst.id}">M</button>
          <button class="track-btn-solo" data-inst="${inst.id}">S</button>
        </div>
      `;
      row.appendChild(info);

      // 16 Step Buttons
      const stepGrid = document.createElement('div');
      stepGrid.className = 'step-grid';

      for (let i = 0; i < 16; i++) {
        const btn = document.createElement('button');
        btn.className = `step-btn ${i % 4 === 0 ? 'beat-marker' : ''} ${grid[inst.id][i] ? 'active' : ''}`;
        btn.dataset.inst = inst.id;
        btn.dataset.step = i;

        btn.addEventListener('click', () => {
          audio.init();
          grid[inst.id][i] = grid[inst.id][i] ? 0 : 1;
          btn.classList.toggle('active', Boolean(grid[inst.id][i]));
          updateActiveNotesCount();
        });

        stepGrid.appendChild(btn);
      }

      row.appendChild(stepGrid);
      tracksBody.appendChild(row);
    });

    // Attach Mute & Solo events
    document.querySelectorAll('.track-btn-mute').forEach(b => {
      b.addEventListener('click', () => {
        const id = b.dataset.inst;
        mutes[id] = !mutes[id];
        b.classList.toggle('active', mutes[id]);
      });
    });

    document.querySelectorAll('.track-btn-solo').forEach(b => {
      b.addEventListener('click', () => {
        const id = b.dataset.inst;
        solos[id] = !solos[id];
        b.classList.toggle('active', solos[id]);
      });
    });

    updateActiveNotesCount();
  }

  function updateActiveNotesCount() {
    let count = 0;
    Object.keys(grid).forEach(k => {
      count += grid[k].filter(v => v === 1).length;
    });
    document.getElementById('hud-notes').textContent = count;
  }

  // --- SEQUENCER CLOCK ---
  function tick() {
    audio.init();
    const now = audio.ctx.currentTime;

    // Check Solo active
    const hasSolo = Object.values(solos).some(v => v);

    function shouldPlay(instId) {
      if (hasSolo) return solos[instId];
      return !mutes[instId];
    }

    // Trigger instruments on current step
    if (grid.kick[currentStep] && shouldPlay('kick')) audio.playKick(now);
    if (grid.snare[currentStep] && shouldPlay('snare')) audio.playSnare(now);
    if (grid.hihat[currentStep] && shouldPlay('hihat')) audio.playHiHat(now);
    if (grid.bass[currentStep] && shouldPlay('bass')) audio.playBass(now, currentStep);
    if (grid.lead[currentStep] && shouldPlay('lead')) audio.playLead(now, currentStep);

    // Update playhead visual
    document.querySelectorAll('.step-btn').forEach(btn => {
      btn.classList.remove('playhead');
      if (parseInt(btn.dataset.step, 10) === currentStep) {
        btn.classList.add('playhead');
      }
    });

    document.getElementById('hud-step').textContent = String(currentStep + 1).padStart(2, '0');

    // Calculate step duration with Swing
    const baseStepTime = (60 / bpm) / 4; // 16th note in seconds
    let swingOffset = 0;
    if (currentStep % 2 === 0 && swing > 0) {
      swingOffset = baseStepTime * (swing / 100) * 0.4;
    }

    currentStep = (currentStep + 1) % 16;
    const intervalMs = (baseStepTime + (currentStep % 2 === 1 ? swingOffset : -swingOffset)) * 1000;

    if (isPlaying) {
      timerId = setTimeout(tick, Math.max(20, intervalMs));
    }
  }

  function startPlayback() {
    audio.init();
    if (isPlaying) return;
    isPlaying = true;
    document.getElementById('btn-play').textContent = '⏸ PAUSE';
    tick();
  }

  function stopPlayback() {
    isPlaying = false;
    clearTimeout(timerId);
    currentStep = 0;
    document.getElementById('btn-play').textContent = '▶ PLAY';
    document.getElementById('hud-step').textContent = '--';
    document.querySelectorAll('.step-btn').forEach(b => b.classList.remove('playhead'));
  }

  // --- AUDIO CANVAS VISUALIZER ---
  const scopeCanvas = document.getElementById('scope-canvas');
  const scopeCtx = scopeCanvas.getContext('2d');

  function resizeVisualizer() {
    scopeCanvas.width = scopeCanvas.parentElement.clientWidth;
    scopeCanvas.height = scopeCanvas.parentElement.clientHeight;
  }
  window.addEventListener('resize', resizeVisualizer);

  function drawVisualizer() {
    requestAnimationFrame(drawVisualizer);

    scopeCtx.fillStyle = '#020308';
    scopeCtx.fillRect(0, 0, scopeCanvas.width, scopeCanvas.height);

    if (!audio.analyser) {
      // Idle neon line
      scopeCtx.strokeStyle = 'rgba(0, 243, 255, 0.2)';
      scopeCtx.lineWidth = 1;
      scopeCtx.beginPath();
      scopeCtx.moveTo(0, scopeCanvas.height / 2);
      scopeCtx.lineTo(scopeCanvas.width, scopeCanvas.height / 2);
      scopeCtx.stroke();
      return;
    }

    const bufferLength = audio.analyser.frequencyBinCount;
    const timeData = new Uint8Array(bufferLength);
    audio.analyser.getByteTimeDomainData(timeData);

    // Oscilloscope Waveform
    scopeCtx.lineWidth = 2;
    scopeCtx.strokeStyle = '#00f3ff';
    scopeCtx.shadowColor = '#00f3ff';
    scopeCtx.shadowBlur = 8;
    scopeCtx.beginPath();

    const sliceWidth = scopeCanvas.width / bufferLength;
    let x = 0;

    for (let i = 0; i < bufferLength; i++) {
      const v = timeData[i] / 128.0;
      const y = (v * scopeCanvas.height) / 2;

      if (i === 0) scopeCtx.moveTo(x, y);
      else scopeCtx.lineTo(x, y);

      x += sliceWidth;
    }
    scopeCtx.stroke();
    scopeCtx.shadowBlur = 0;
  }

  // --- EVENT LISTENERS ---
  document.getElementById('btn-play').addEventListener('click', () => {
    if (isPlaying) {
      isPlaying = false;
      clearTimeout(timerId);
      document.getElementById('btn-play').textContent = '▶ PLAY';
    } else {
      startPlayback();
    }
  });

  document.getElementById('btn-stop').addEventListener('click', stopPlayback);

  document.getElementById('btn-clear').addEventListener('click', () => {
    Object.keys(grid).forEach(k => grid[k].fill(0));
    renderMatrix();
  });

  document.getElementById('slider-bpm').addEventListener('input', e => {
    bpm = parseInt(e.target.value, 10);
    document.getElementById('val-bpm').textContent = bpm;
  });

  document.getElementById('slider-swing').addEventListener('input', e => {
    swing = parseInt(e.target.value, 10);
    document.getElementById('val-swing').textContent = `${swing}%`;
  });

  document.getElementById('slider-cutoff').addEventListener('input', e => {
    audio.init();
    const val = parseFloat(e.target.value);
    document.getElementById('val-cutoff').textContent = `${val} Hz`;
    if (audio.filter) audio.filter.frequency.setValueAtTime(val, audio.ctx.currentTime);
  });

  document.getElementById('slider-delay').addEventListener('input', e => {
    audio.init();
    const val = parseFloat(e.target.value);
    document.getElementById('val-delay').textContent = `${Math.round(val * 1000)} ms`;
    if (audio.delay) audio.delay.delayTime.setValueAtTime(val, audio.ctx.currentTime);
  });

  document.getElementById('slider-volume').addEventListener('input', e => {
    audio.init();
    const val = parseFloat(e.target.value);
    document.getElementById('val-volume').textContent = `${Math.round(val * 100)}%`;
    if (audio.masterGain) audio.masterGain.gain.setValueAtTime(val, audio.ctx.currentTime);
  });

  // Presets Modal
  document.getElementById('btn-presets-modal').addEventListener('click', () => {
    document.getElementById('modal-presets').classList.add('active');
  });

  document.getElementById('btn-close-presets').addEventListener('click', () => {
    document.getElementById('modal-presets').classList.remove('active');
  });

  document.querySelectorAll('.p-card').forEach(card => {
    card.addEventListener('click', async () => {
      const pId = card.dataset.preset;
      try {
        const res = await fetch(`/api/presets/${pId}`);
        const data = await res.json();

        bpm = data.bpm;
        document.getElementById('slider-bpm').value = bpm;
        document.getElementById('val-bpm').textContent = bpm;

        if (data.cutoff && audio.filter) {
          audio.init();
          audio.filter.frequency.setValueAtTime(data.cutoff, audio.ctx.currentTime);
          document.getElementById('slider-cutoff').value = data.cutoff;
          document.getElementById('val-cutoff').textContent = `${data.cutoff} Hz`;
        }

        grid = JSON.parse(JSON.stringify(data.grid));
        renderMatrix();
        document.getElementById('modal-presets').classList.remove('active');
      } catch (err) {
        console.error(err);
      }
    });
  });

  // Save Track Modal
  document.getElementById('btn-save').addEventListener('click', () => {
    document.getElementById('modal-save').classList.add('active');
  });

  document.getElementById('btn-close-save').addEventListener('click', () => {
    document.getElementById('modal-save').classList.remove('active');
  });

  document.getElementById('form-save-track').addEventListener('submit', async e => {
    e.preventDefault();
    const title = document.getElementById('input-track-title').value.trim();
    const producer = document.getElementById('input-producer').value.trim() || 'Cyber Artist';
    try {
      await fetch('/api/tracks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, producer, bpm, grid })
      });
      document.getElementById('modal-save').classList.remove('active');
      alert(`Track '${title}' successfully stored in mainframe!`);
    } catch (_) {}
  });

  // API Groove Analysis
  document.getElementById('btn-analyze').addEventListener('click', async () => {
    const tag = document.getElementById('analysis-result');
    tag.textContent = 'Analyzing...';
    try {
      const res = await fetch('/api/synth/metrics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bpm, grid })
      });
      const data = await res.json();
      tag.textContent = `${data.syncopationRating} (${data.barDurationSeconds}s/bar)`;
    } catch (_) {
      tag.textContent = 'Analysis Offline';
    }
  });

  // --- INITIALIZE DEFAULT PATTERN ---
  async function loadInitial() {
    try {
      const res = await fetch('/api/presets/cyberpunk_2077');
      const data = await res.json();
      grid = data.grid;
      bpm = data.bpm;
      document.getElementById('slider-bpm').value = bpm;
      document.getElementById('val-bpm').textContent = bpm;
    } catch (_) {}
    renderMatrix();
  }

  resizeVisualizer();
  loadInitial();
  drawVisualizer();

})();
