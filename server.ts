import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocket, WebSocketServer } from 'ws';
import { ReliefSwarmEngine } from './server/engine.ts';
import type { SwarmState } from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ORDER_ID_RE = /^ORD-\d{1,6}$/;

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  const broadcastState = (state: SwarmState): void => {
    const payload = JSON.stringify(state);
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload);
      }
    }
  };

  const engine = new ReliefSwarmEngine(broadcastState);

  wss.on('connection', (socket) => {
    socket.send(JSON.stringify(engine.getState()));
  });

  app.get('/api/state', (_req, res) => {
    res.json(engine.getState());
  });

  app.post('/api/weather/refresh', async (_req, res) => {
    const state = await engine.initializeWeather();
    res.json({ ok: true, state });
  });

  app.post('/api/simulate/flood', async (_req, res) => {
    const result = await engine.simulateFlood();
    res.json({ ok: true, message: result.message, state: result.state });
  });

  app.post('/api/simulate/reset', async (_req, res) => {
    const state = await engine.reset();
    res.json({ ok: true, state });
  });

  app.post('/api/orders/:id/approve', async (req, res) => {
    const orderId = String(req.params.id ?? '').trim();
    if (!ORDER_ID_RE.test(orderId)) {
      res.status(400).json({ ok: false, error: 'Invalid order ID format.' });
      return;
    }
    const result = await engine.approveOrder(orderId);
    if (!result.ok) {
      res.status(400).json(result);
      return;
    }
    res.json(result);
  });

  app.post('/api/orders/:id/reject', async (req, res) => {
    const orderId = String(req.params.id ?? '').trim();
    if (!ORDER_ID_RE.test(orderId)) {
      res.status(400).json({ ok: false, error: 'Invalid order ID format.' });
      return;
    }
    const result = await engine.rejectOrder(orderId);
    if (!result.ok) {
      res.status(400).json(result);
      return;
    }
    res.json(result);
  });

  app.post('/api/orders/:id/explain', async (req, res) => {
    const orderId = String(req.params.id ?? '').trim();
    if (!ORDER_ID_RE.test(orderId)) {
      res.status(400).json({ ok: false, error: 'Invalid order ID format.' });
      return;
    }
    const result = await engine.explainOrder(orderId);
    if (!result.ok) {
      res.status(400).json(result);
      return;
    }
    res.json(result);
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT) || 3000;
  server.listen(port, '0.0.0.0', () => {
    console.log(`ReliefSwarm server listening on http://0.0.0.0:${port}`);
    void engine.initializeWeather();
  });
}

startServer().catch((err) => {
  console.error('Failed to start ReliefSwarm server:', err);
  process.exit(1);
});
