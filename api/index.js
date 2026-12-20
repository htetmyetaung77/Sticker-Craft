// Vercel serverless entry: serves the Express app from the esbuild
// bundle (server.js at project root, produced by `npm run build`).
import { getApp } from '../server.js';

export default async function handler(req, res) {
  const app = await getApp();
  return app(req, res);
}
