import http from 'node:http';
import process from 'node:process';
import { renderGraphView, renderLibraryView, renderPaperView } from './render.js';

function send(res, statusCode, contentType, body) {
  res.writeHead(statusCode, { 'content-type': contentType });
  res.end(body);
}

export function createReadOnlyServer({ rootPath }) {
  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

      if (req.method !== 'GET') {
        send(res, 405, 'text/plain; charset=utf-8', 'Read-only UI. Use GET requests only.\n');
        return;
      }

      if (url.pathname === '/') {
        send(res, 200, 'text/html; charset=utf-8', await renderGraphView(rootPath));
        return;
      }

      if (url.pathname === '/library') {
        send(res, 200, 'text/html; charset=utf-8', await renderLibraryView(rootPath));
        return;
      }

      const paperMatch = url.pathname.match(/^\/paper\/([^/]+)$/);
      if (paperMatch) {
        send(res, 200, 'text/html; charset=utf-8', await renderPaperView(rootPath, paperMatch[1]));
        return;
      }

      send(res, 404, 'text/plain; charset=utf-8', 'Not found\n');
    } catch (error) {
      send(res, 500, 'text/plain; charset=utf-8', `Server error: ${error.message}\n`);
    }
  });
}

export function startServer({ rootPath = process.env.PAPER_TUTOR_ROOT || process.cwd(), port = Number(process.env.PORT || 3030) } = {}) {
  const server = createReadOnlyServer({ rootPath });

  server.listen(port, () => {
    process.stdout.write(`Paper-to-Gut read-only UI listening on http://localhost:${port}\n`);
    process.stdout.write(`Workspace root: ${rootPath}\n`);
  });

  return server;
}

const isDirectRun = process.argv[1] && import.meta.url === new URL(process.argv[1], 'file:').href;
if (isDirectRun) {
  startServer();
}
