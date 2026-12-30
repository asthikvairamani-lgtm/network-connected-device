import http from 'node:http';
import { pathToFileURL } from 'node:url';

export function createReceiver(onReading = record => console.log(JSON.stringify(record))) {
  const seen = new Set();
  return http.createServer(async (req, res) => {
    if (req.method !== 'POST' || req.url !== '/readings') {
      res.writeHead(404).end();
      return;
    }
    try {
      let body = '';
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 2048) {
          res.writeHead(413).end();
          return;
        }
      }
      const reading = JSON.parse(body);
      if (typeof reading.device_id !== 'string' || !Number.isInteger(reading.boot_id) ||
          !Number.isInteger(reading.seq) || !Number.isInteger(reading.raw) ||
          !Number.isInteger(reading.sampled_ms)) {
        res.writeHead(400).end();
        return;
      }
      const key = JSON.stringify([reading.device_id, reading.boot_id, reading.seq]);
      if (!seen.has(key)) {
        await onReading({ received_at: new Date().toISOString(), ...reading });
        seen.add(key);
      }
      res.writeHead(200, { 'Content-Type': 'application/json' }).end('{"ok":true}');
    } catch {
      res.writeHead(400).end();
    }
  });
}

export function listen(server, port = 8080, host = '127.0.0.1') {
  return new Promise((resolve, reject) => {
    const onError = error => reject(error);
    server.once('error', onError);
    server.listen(port, host, () => {
      server.off('error', onError);
      resolve(server.address().port);
    });
  });
}

export function close(server) {
  return new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = createReceiver();
  const port = await listen(server, Number(process.env.PORT || 8080), '0.0.0.0');
  console.error('Listening for POST /readings on port ' + port);
}
