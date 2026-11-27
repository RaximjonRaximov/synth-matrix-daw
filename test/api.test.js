const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const app = require('../server.js');

let server;
let baseUrl;

test.before((t, done) => {
  server = http.createServer(app);
  server.listen(0, () => {
    baseUrl = `http://127.0.0.1:${server.address().port}`;
    done();
  });
});

test.after((t, done) => {
  server.close(done);
});

test('GET /api/health verifies audio server status', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.status, 'ok');
  assert.equal(data.service, 'synth-matrix-daw-api');
});

test('GET /api/presets lists synthwave patterns', async () => {
  const res = await fetch(`${baseUrl}/api/presets`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.ok(data.count >= 4);
  const cp = data.presets.find(p => p.id === 'cyberpunk_2077');
  assert.ok(cp);
  assert.equal(cp.bpm, 128);
});

test('GET /api/presets/:id returns single preset pattern grid', async () => {
  const res = await fetch(`${baseUrl}/api/presets/synthwave_80s`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.id, 'synthwave_80s');
  assert.ok(data.grid.kick);
  assert.equal(data.grid.kick.length, 16);
});

test('POST /api/synth/metrics calculates groove density and bar duration', async () => {
  const payload = {
    bpm: 120,
    grid: {
      kick: [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
      snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0]
    }
  };

  const res = await fetch(`${baseUrl}/api/synth/metrics`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.bpm, 120);
  assert.equal(data.totalNotes, 6);
  assert.equal(data.barDurationSeconds, 2);
  assert.ok(data.syncopationRating);
});

test('POST /api/tracks stores new track and GET /api/tracks retrieves it', async () => {
  const payload = {
    title: 'Neon Drift Horizon',
    producer: 'Retro Pulse',
    bpm: 124,
    grid: {
      kick: [1,0,0,0, 0,0,1,0, 1,0,0,0, 0,0,0,0]
    }
  };

  const postRes = await fetch(`${baseUrl}/api/tracks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  assert.equal(postRes.status, 201);
  const postData = await postRes.json();
  assert.equal(postData.success, true);
  assert.equal(postData.track.title, 'Neon Drift Horizon');

  const getRes = await fetch(`${baseUrl}/api/tracks`);
  const getData = await getRes.json();
  assert.ok(getData.count >= 1);
});
