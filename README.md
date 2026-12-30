# Task 03 — Network-connected device

An ESP32 samples a potentiometer on GPIO34 once per second and publishes JSON readings over WiFi using HTTP POST. A Node.js receiver prints each accepted reading. The device retains readings in a bounded FIFO while WiFi or the receiver is unavailable.

## Evidence

See [evidence.md](evidence.md) for a captured run with actual HTTP receipts. The demonstration simulates WiFi loss and stops and restarts the local receiver. It verifies that all 12 readings arrive in order after reconnection. The evidence uses the simulator, and the ESP32 sketch has not been tested on physical hardware.

## How it works

- WiFi connection attempts repeat every 10 seconds while disconnected.
- Each sample gets a sequence number and a boot ID. Failed HTTP sends remain at the front of the queue for retry after 3 seconds.
- Successful sends remove the oldest reading. The queue holds 32 readings and drops the oldest on overflow, counting dropped readings in the serial output.
- The receiver acknowledges duplicate device, boot and sequence combinations without printing them twice during its current run. The queue and receiver's duplicate list are in memory and reset when restarted.

## Run the demonstration

Install Node.js 18 or newer. In the repository folder run

```sh
node --test device.test.mjs
node demo.mjs
```

The demo starts a local HTTP receiver, simulates a WiFi outage, stops the receiver, reconnects WiFi, and restarts the receiver. Its output includes the received JSON records and an event timeline. To save a new report, run `node demo.mjs --report new-evidence.md`. The report path must not already exist.

## Run on an ESP32 DevKit

1. With power disconnected, connect a potentiometer's outer terminals to 3V3 and GND and its middle terminal to GPIO34.
2. Run `node receiver.mjs` on a computer on the same WiFi network. The receiver prints incoming JSON on port 8080.
3. Open `arduino/telemetry/telemetry.ino` in Arduino IDE with ESP32 board support. Set `WIFI_SSID`, `WIFI_PASSWORD`, and `RECEIVER_URL` to your WiFi details and the computer's local address. Keep your actual WiFi password out of the repository.
4. Select the ESP32 board and port, upload, and turn the potentiometer. The receiver should print changing `raw` readings. Open Serial Monitor at 115200 baud to see send and queue status.
5. Stop the receiver briefly and start it again. The device retries and sends buffered readings when it can reach the receiver. An outage longer than the buffer capacity causes old readings to be dropped.

HTTP sends have a 1.5-second timeout, so sampling may be delayed during a failed request. Buffered readings are lost on a device restart.

## Files

- `arduino/telemetry/telemetry.ino` — ESP32 WiFi publisher
- `receiver.mjs` — HTTP receiver
- `device.mjs` — simulated device's bounded FIFO
- `demo.mjs` — repeatable outage and recovery demonstration
- `device.test.mjs` — buffer tests
- `evidence.md` — captured receiver output and event timeline
