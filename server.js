const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Presets collection
const presets = {
  cyberpunk_2077: {
    id: 'cyberpunk_2077',
    name: 'Night City Darksynth',
    bpm: 128,
    cutoff: 2800,
    delay: 0.28,
    grid: {
      kick:  [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
      snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
      hihat: [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,1],
      bass:  [1,0,1,0, 0,0,1,0, 1,0,1,0, 0,1,1,0],
      lead:  [0,0,1,0, 0,1,0,0, 1,0,0,1, 0,1,0,1]
    }
  },
  synthwave_80s: {
    id: 'synthwave_80s',
    name: 'Outrun Sunset 1984',
    bpm: 116,
    cutoff: 3500,
    delay: 0.35,
    grid: {
      kick:  [1,0,0,0, 0,0,1,0, 1,0,0,0, 0,0,1,0],
      snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
      hihat: [1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1],
      bass:  [1,0,1,1, 1,0,1,1, 1,0,1,1, 1,0,1,1],
      lead:  [1,0,0,1, 0,0,1,0, 0,1,0,0, 1,0,1,0]
    }
  },
  acid_techno: {
    id: 'acid_techno',
    name: 'Berlin Acid Warehouse',
    bpm: 135,
    cutoff: 4200,
    delay: 0.18,
    grid: {
      kick:  [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
      snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
      hihat: [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,0],
      bass:  [1,1,0,1, 1,0,1,1, 0,1,1,0, 1,1,0,1],
      lead:  [0,0,1,0, 1,0,0,1, 0,1,1,0, 0,0,1,0]
    }
  },
  chill_lofi: {
    id: 'chill_lofi',
    name: 'Neon Rain Midnight',
    bpm: 88,
    cutoff: 1800,
    delay: 0.42,
    grid: {
      kick:  [1,0,0,0, 0,0,0,1, 0,0,1,0, 0,0,0,0],
      snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
      hihat: [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
      bass:  [1,0,0,0, 0,0,1,0, 0,0,1,0, 0,0,0,0],
      lead:  [0,0,1,0, 0,0,0,1, 0,1,0,0, 0,0,1,0]
    }
  }
};

// In-memory saved tracks
const savedTracks = [];

// System Health
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'synth-matrix-daw-api',
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString()
  });
});

// Presets List
app.get('/api/presets', (req, res) => {
  const list = Object.keys(presets).map(k => ({
    id: presets[k].id,
    name: presets[k].name,
    bpm: presets[k].bpm,
    cutoff: presets[k].cutoff
  }));
  res.json({ count: list.length, presets: list });
});

// Single Preset
app.get('/api/presets/:id', (req, res) => {
  const p = presets[req.params.id];
  if (!p) return res.status(404).json({ error: 'Preset not found.' });
  res.json(p);
});

// Track Metrics Analyzer
app.post('/api/synth/metrics', (req, res) => {
  const { bpm = 120, grid = {} } = req.body || {};
  const validBpm = Math.max(40, Math.min(240, Number(bpm) || 120));

  let totalNotes = 0;
  let activeInstruments = 0;
  const instruments = ['kick', 'snare', 'hihat', 'bass', 'lead'];

  instruments.forEach(inst => {
    const row = Array.isArray(grid[inst]) ? grid[inst] : [];
    const notesInRow = row.filter(val => val === 1).length;
    if (notesInRow > 0) activeInstruments++;
    totalNotes += notesInRow;
  });

  const barDurationSec = (60 / validBpm) * 4;
  const noteDensity = totalNotes / 16;
  const syncopation = totalNotes > 0 ? (totalNotes % 4) / 4 : 0;

  res.json({
    bpm: validBpm,
    totalNotes,
    activeInstruments,
    barDurationSeconds: Math.round(barDurationSec * 100) / 100,
    noteDensity: Math.round(noteDensity * 100) / 100,
    syncopationRating: syncopation === 0 ? 'Straight Groove' : 'Syncopated / Poly-rhythmic'
  });
});

// User Tracks Storage
app.get('/api/tracks', (req, res) => {
  res.json({ count: savedTracks.length, tracks: savedTracks });
});

app.post('/api/tracks', (req, res) => {
  const { title, producer = 'Cyber Artist', bpm = 120, grid } = req.body || {};
  if (!title || !grid || typeof grid !== 'object') {
    return res.status(400).json({ error: 'Title and sequencer grid are required.' });
  }

  const newTrack = {
    id: `trk_${Date.now()}`,
    title: title.slice(0, 40),
    producer: producer.slice(0, 25),
    bpm: Number(bpm) || 120,
    grid,
    createdAt: new Date().toISOString()
  };

  savedTracks.unshift(newTrack);
  res.status(201).json({ success: true, track: newTrack });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`[SynthMatrix DAW] Running at http://localhost:${PORT}`);
  });
}

module.exports = app;
