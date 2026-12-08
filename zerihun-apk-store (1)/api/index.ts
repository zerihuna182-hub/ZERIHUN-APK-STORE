import type { Express, Request, Response } from 'express';
import { createApiApp } from '../server/app.ts';

let cachedApp: Express | null = null;
let initPromise: Promise<Express> | null = null;

async function getApp(): Promise<Express> {
  if (cachedApp) return cachedApp;
  if (!initPromise) {
    initPromise = createApiApp()
      .then((app) => {
        cachedApp = app;
        return app;
      })
      .catch((err) => {
        initPromise = null;
        throw err;
      });
  }
  return initPromise;
}

export default async function handler(req: Request, res: Response) {
  try {
    const app = await getApp();
    return app(req, res);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Server initialization failed.';
    res.status(500).json({ error: message });
  }
}
