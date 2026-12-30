import test from 'node:test';
import assert from 'node:assert/strict';
import { ReadingBuffer } from './device.mjs';

test('failed delivery retains the reading and later flush preserves order', async () => {
  const buffer = new ReadingBuffer(4);
  buffer.enqueue({ seq: 0 });
  buffer.enqueue({ seq: 1 });
  assert.equal(await buffer.flush(async () => { throw new Error('offline'); }), 0);
  assert.deepEqual(buffer.items.map(r => r.seq), [0, 1]);
  const delivered = [];
  assert.equal(await buffer.flush(async r => { delivered.push(r.seq); }), 2);
  assert.deepEqual(delivered, [0, 1]);
});

test('a full buffer drops the oldest reading', () => {
  const buffer = new ReadingBuffer(2);
  for (let seq = 0; seq < 3; seq++) buffer.enqueue({ seq });
  assert.deepEqual(buffer.items.map(r => r.seq), [1, 2]);
  assert.equal(buffer.dropped, 1);
});
