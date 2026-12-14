import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { handleApiRequest } from './server/apiHandler.mjs';
import { getDb } from './server/db.mjs';

function ironForceLocalApiPlugin(): Plugin {
  return {
    name: 'iron-force-local-api',
    configureServer(server) {
      getDb();
      server.middlewares.use(async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
        if (req.url?.startsWith('/api/')) {
          await handleApiRequest(req, res);
          return;
        }
        next();
      });
    },
    configurePreviewServer(server) {
      getDb();
      server.middlewares.use(async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
        if (req.url?.startsWith('/api/')) {
          await handleApiRequest(req, res);
          return;
        }
        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), ironForceLocalApiPlugin()],
  server: {
    port: 5173,
    host: true,
  },
});
