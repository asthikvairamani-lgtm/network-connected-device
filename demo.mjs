import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
import { writeFile } from 'node:fs/promises';
import { ReadingBuffer } from './device.mjs';
import { createReceiver, listen, close } from './receiver.mjs';

const received = [];
const events = [];
const buffer = new ReadingBuffer(32);
const server = createReceiver(record => { received.push(record); });
const port = await listen(server, 0);
const url = 'http://127.0.0.1:' + port + '/readings';
let listening = true;
let nextAttemptMs = 0;
let failedSends = 0;

async function send(reading) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Connection: 'close' },
    body: JSON.stringify(reading),
    signal: AbortSignal.timeout(1500)
  });
  if (!response.ok) throw new Error('Receiver returned ' + response.status);
}

try {
  for (let seq = 0; seq < 12; seq++) {
    if (seq > 0) await sleep(100);
    const ms = seq * 100;
    const wifiConnected = seq < 3 || seq >= 6;
    if (seq === 3) {
      await close(server);
      listening = false;
      events.push(ms + ' ms: simulated WiFi offline; HTTP receiver stopped');
    }
    if (seq === 6) events.push(ms + ' ms: simulated WiFi reconnected; receiver still stopped');
    if (seq === 8) {
      await listen(server, port);
      listening = true;
      events.push(ms + ' ms: HTTP receiver restarted');
    }
    buffer.enqueue({ device_id: 'sim-01', boot_id: 1, seq, raw: 400 + seq * 25, sampled_ms: ms });
    if (!wifiConnected) {
      events.push(ms + ' ms: buffered seq ' + seq + ' while offline');
    } else if (ms >= nextAttemptMs) {
      const before = buffer.items.length;
      const sent = await buffer.flush(send);
      if (sent < before) {
        failedSends++;
        nextAttemptMs = ms + 300;
        events.push(ms + ' ms: delivery failed; ' + buffer.items.length + ' readings retained');
      } else {
        events.push(ms + ' ms: receiver acknowledged ' + sent + ' reading(s)');
      }
    }
  }
  assert.ok(failedSends > 0, 'Expected a failed send during receiver outage');
  assert.deepEqual(received.map(record => record.seq), Array.from({ length: 12 }, (_, i) => i));
  assert.equal(buffer.items.length, 0);
  assert.equal(buffer.dropped, 0);
} finally {
  if (listening) await close(server);
}

const fence = String.fromCharCode(96).repeat(3);
const report = [
  '# Task 03 — Delivery evidence', '',
  'This run used a simulated WiFi state and a real local HTTP receiver. The receiver was stopped and restarted during the run. No ESP32 hardware was used.', '',
  '## Event timeline', '', fence + 'text', ...events, fence, '',
  '## Records received over HTTP', '', fence + 'json',
  ...received.map(record => JSON.stringify(record)), fence, '',
  'All 12 sequence numbers arrived in order, including the readings buffered during the outage.', ''
].join('\n');

const reportFlag = process.argv.indexOf('--report');
if (reportFlag !== -1) {
  const path = process.argv[reportFlag + 1];
  if (!path) throw new Error('--report requires a new file path');
  await writeFile(path, report, { flag: 'wx' });
}
console.log(report);
