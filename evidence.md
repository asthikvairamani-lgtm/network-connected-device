# Task 03 — Delivery evidence

This run used simulated WiFi state and a real local HTTP receiver. The receiver was stopped and restarted during the run. No ESP32 hardware was used.

## Event timeline

```text
0 ms: receiver acknowledged 1 reading(s)
100 ms: receiver acknowledged 1 reading(s)
200 ms: receiver acknowledged 1 reading(s)
300 ms: simulated WiFi offline; HTTP receiver stopped
300 ms: buffered seq 3 while offline
400 ms: buffered seq 4 while offline
500 ms: buffered seq 5 while offline
600 ms: simulated WiFi reconnected; receiver still stopped
600 ms: delivery failed; 4 readings retained
800 ms: HTTP receiver restarted
900 ms: receiver acknowledged 7 reading(s)
1000 ms: receiver acknowledged 1 reading(s)
1100 ms: receiver acknowledged 1 reading(s)
```

## Records received over HTTP

```json
{"received_at":"2026-12-30T07:06:27.566Z","device_id":"sim-01","boot_id":1,"seq":0,"raw":400,"sampled_ms":0}
{"received_at":"2026-12-30T07:06:27.693Z","device_id":"sim-01","boot_id":1,"seq":1,"raw":425,"sampled_ms":100}
{"received_at":"2026-12-30T07:06:27.803Z","device_id":"sim-01","boot_id":1,"seq":2,"raw":450,"sampled_ms":200}
{"received_at":"2026-12-30T07:06:28.583Z","device_id":"sim-01","boot_id":1,"seq":3,"raw":475,"sampled_ms":300}
{"received_at":"2026-12-30T07:06:28.588Z","device_id":"sim-01","boot_id":1,"seq":4,"raw":500,"sampled_ms":400}
{"received_at":"2026-12-30T07:06:28.592Z","device_id":"sim-01","boot_id":1,"seq":5,"raw":525,"sampled_ms":500}
{"received_at":"2026-12-30T07:06:28.597Z","device_id":"sim-01","boot_id":1,"seq":6,"raw":550,"sampled_ms":600}
{"received_at":"2026-12-30T07:06:28.603Z","device_id":"sim-01","boot_id":1,"seq":7,"raw":575,"sampled_ms":700}
{"received_at":"2026-12-30T07:06:28.610Z","device_id":"sim-01","boot_id":1,"seq":8,"raw":600,"sampled_ms":800}
{"received_at":"2026-12-30T07:06:28.620Z","device_id":"sim-01","boot_id":1,"seq":9,"raw":625,"sampled_ms":900}
{"received_at":"2026-12-30T07:06:28.734Z","device_id":"sim-01","boot_id":1,"seq":10,"raw":650,"sampled_ms":1000}
{"received_at":"2026-12-30T07:06:28.844Z","device_id":"sim-01","boot_id":1,"seq":11,"raw":675,"sampled_ms":1100}
```

All 12 sequence numbers arrived in order, including the readings buffered during the outage.
