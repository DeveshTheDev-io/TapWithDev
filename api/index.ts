import express from 'express';
import { createApiRouter } from '../server/api.ts';

const app = express();
app.use(express.json({ limit: '1mb' }));

const apiRouter = createApiRouter();

// Mount at both /api and / so Vercel rewrites work regardless of whether /api prefix is preserved.
app.use('/api', apiRouter);
app.use('/', apiRouter);

export default app;
