import express, { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json());

app.use('/api/mercadopago', (_req: Request, res: Response) => {
  res.status(410).json({
    error: 'DeprecatedPaymentRoute',
    message: 'Use as rotas oficiais /api/payment/* do ERP.',
  });
});

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    app.use('/api', (_req: Request, res: Response) => {
      res.status(404).json({
        error: 'NotFound',
        message: 'Rota de API não encontrada.',
      });
    });
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    app.use('/api', (_req: Request, res: Response) => {
      res.status(404).json({
        error: 'NotFound',
        message: 'Rota de API não encontrada.',
      });
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sagas Brasil Moda server running on http://localhost:${PORT}`);
  });
}

startServer();
