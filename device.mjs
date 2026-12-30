// Bounded FIFO used by the simulated device.
export class ReadingBuffer {
  constructor(capacity = 32) {
    if (!Number.isInteger(capacity) || capacity < 1) throw new RangeError('Invalid capacity');
    this.capacity = capacity;
    this.items = [];
    this.dropped = 0;
  }

  enqueue(reading) {
    if (this.items.length === this.capacity) {
      this.items.shift();
      this.dropped++;
    }
    this.items.push(reading);
  }

  async flush(send) {
    let sent = 0;
    while (this.items.length) {
      try {
        await send(this.items[0]);
      } catch {
        break;
      }
      this.items.shift();
      sent++;
    }
    return sent;
  }
}
