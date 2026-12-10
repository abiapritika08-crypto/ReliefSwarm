import 'dotenv/config';
import express from 'express';
import fs from 'fs';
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

  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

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

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/state', (_req, res) => {
    res.json(engine.getState());
  });

  app.post('/api/weather/refresh', async (_req, res, next) => {
    try {
      const state = await engine.initializeWeather();
      res.json({ ok: true, state });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/simulate/flood', async (_req, res, next) => {
    try {
      const result = await engine.simulateFlood();
      res.json({ ok: true, message: result.message, state: result.state });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/simulate/reset', async (_req, res, next) => {
    try {
      const state = await engine.reset();
      res.json({ ok: true, state });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/orders/:id/approve', async (req, res, next) => {
    try {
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
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/orders/:id/reject', async (req, res, next) => {
    try {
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
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/orders/:id/explain', async (req, res, next) => {
    try {
      const orderId = String(req.params.id ?? '').trim();
      if (!ORDER_ID_RE.test(orderId)) {
        res.status(400).json({ ok: false, error: 'Invalid order ID format.' });
        return;
      }
      const result = await engine.explainOrder(orderId);
      if (!result.ok) {
        res.status(result.status ?? 400).json(result);
        return;
      }
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  // Never let unmatched /api/* requests fall through to SPA index.html
  app.use('/api', (req, res) => {
    res.status(404).json({
      ok: false,
      error: `API endpoint not found: ${req.method} ${req.originalUrl}`,
    });
  });

  // Return JSON errors for /api/* instead of Express default HTML error pages
  app.use(
    (
      err: unknown,
      req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      if (res.headersSent) {
        next(err);
        return;
      }
      if (req.path === '/api' || req.path.startsWith('/api/')) {
        const status =
          typeof (err as { status?: number })?.status === 'number'
            ? (err as { status: number }).status
            : 500;
        const message =
          err instanceof Error ? err.message : 'Internal server error.';
        res.status(status).json({ ok: false, error: message });
        return;
      }
      next(err);
    },
  );

  const distDir = path.resolve(__dirname, 'dist');
  const useBuiltDist =
    process.env.NODE_ENV === 'production' ||
    (process.env.NODE_ENV !== 'development' &&
      fs.existsSync(path.join(distDir, 'index.html')));

  if (useBuiltDist) {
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
