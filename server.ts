import express from 'express';
import path from 'node:path';
import { app, IS_PRODUCTION, IS_VERCEL, PORT, store } from './server/app.mjs';

async function startLocalServer(): Promise<void> {
  if (!IS_PRODUCTION) {
    const vitePkg = 'vite';
    const { createServer: createViteServer } = await import(vitePkg);
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve('dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `Server listening on http://0.0.0.0:${PORT} (${IS_PRODUCTION ? 'production' : 'development'}, store=${store.backend})`
    );
  });
}

if (!IS_VERCEL) {
  void startLocalServer();
}

export default app;
