# 🎛️ SYNTH MATRIX // 16-Step Cyberpunk Sequencer DAW & Sound Engine

[![CI Pipeline](https://github.com/RaximjonRaximov/synth-matrix-daw/actions/workflows/ci.yml/badge.svg)](https://github.com/RaximjonRaximov/synth-matrix-daw/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-20.x-green.svg)](https://nodejs.org/)
[![Docker](https://img.shields.io/badge/Docker-Ready-blue.svg)](https://www.docker.com/)

> **SYNTH MATRIX** is an in-browser 16-step polyphonic drum machine and synthesizer digital audio workstation (DAW). Features zero external audio sample files (all sounds synthesized real-time via Web Audio API oscillators and filtered noise generators), real-time oscilloscope visualizer, dynamic swing microtiming, resonant lowpass filters, stereo delay feedback, and an Express REST API for pattern storage and groove analysis.

---

## 🌟 Key Features

- **🎹 100% Procedural Web Audio Sound Engine:**
  - **Sub Kick 808:** Exponential pitch-dropping sine oscillator (160Hz -> 35Hz).
  - **Gated Snare:** Layered highpass filtered white noise buffer with snappy triangle body tone.
  - **Crisp Hi-Hat:** High-Q bandpass noise burst (9000Hz) with sharp envelope.
  - **Cyber Saw Bass:** Heavy resonant sawtooth bassline with 16th-note sync.
  - **Neon Synth Lead:** Polyphonic detuned dual oscillators (supersaw style) for arpeggiated melodies.

- **🎚️ Master FX & Real-Time Visualizer:**
  - Dynamic **Biquad Lowpass Filter** with resonance sweep (400Hz – 8000Hz).
  - Synchronized **Stereo Delay** with adjustable feedback loop.
  - Live **Oscilloscope Waveform** rendered on Canvas using `AnalyserNode`.

- **⚡ Step Sequencer Architecture:**
  - 16-step grid per instrument with visual playhead tracking.
  - Swing microtiming slider (0% to 60%).
  - Mute [M] and Solo [S] controls per track.
  - BPM control range: 60 to 180 BPM.

- **🎶 Built-in Presets:**
  1. **Night City Darksynth:** 128 BPM aggressive industrial drive.
  2. **Outrun Sunset 1984:** 116 BPM nostalgic analog retrowave groove.
  3. **Berlin Acid Warehouse:** 135 BPM driving techno with resonant sweeps.
  4. **Neon Rain Midnight:** 88 BPM warm downtempo chillhop rhythm.

- **⚡ Full-Stack REST API:**
  - `GET /api/health` — Audio service telemetry & uptime.
  - `GET /api/presets` — Catalog of preset patterns.
  - `POST /api/synth/metrics` — Server-side groove & syncopation analyzer.
  - `GET /api/tracks` & `POST /api/tracks` — Cloud pattern storage for user tracks.

- **🐳 Production Ready:**
  - Multi-stage Alpine Linux `Dockerfile`.
  - Built-in test runner (`node:test`).
  - Automated CI workflow with GitHub Actions.

---

## 🚀 Quick Start

### 1. Local Run

```bash
# Clone the repository
git clone https://github.com/RaximjonRaximov/synth-matrix-daw.git
cd synth-matrix-daw

# Install dependencies
npm install

# Run automated tests
npm test

# Start the audio server
npm start
```

Open **`http://localhost:3000`** in your browser.

---

### 2. Docker Run

```bash
docker build -t synth-matrix-daw .
docker run -d -p 3000:3000 --name synth-daw synth-matrix-daw
```

---

## 🕹️ Controls Guide

| Control | Action |
| :--- | :--- |
| **Grid Steps** | Click to toggle active drum or synth note |
| **Play / Pause** | `PLAY` button or Spacebar |
| **Stop** | `STOP` resets playhead to step 01 |
| **Mute / Solo** | `M` (mute track) or `S` (solo track) on track headers |
| **Filter Cutoff** | Adjust lowpass slider to create dramatic sweeps |
| **Analyze** | `API GROOVE ANALYSIS` computes density and syncopation |

---

## 📄 License

MIT © [Raximjon Raximov](https://github.com/RaximjonRaximov)
