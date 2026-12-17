import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.resolve(__dirname, 'dist');
const indexHtml = path.join(distDir, 'index.html');
const port = Number(process.env.PORT) || 3000;

if (!fs.existsSync(indexHtml)) {
  console.error(
    'Missing dist/index.html. Run `npm run build` in an environment with Vite available first.'
  );
  process.exit(1);
}

const LOOPBACK_HOSTS = new Set(['127.0.0.1', '[::1]', '::1', '0.0.0.0']);

/**
 * Extracts lowercase hostname and optional :port suffix from a Host header.
 */
function extractHostAndPort(hostHeader) {
  if (!hostHeader) return { hostname: '', portPart: '' };
  if (hostHeader.startsWith('[')) {
    const endBracket = hostHeader.indexOf(']');
    if (endBracket !== -1) {
      return {
        hostname: hostHeader.slice(0, endBracket + 1).toLowerCase(),
        portPart: hostHeader.slice(endBracket + 1),
      };
    }
  }
  const colonIdx = hostHeader.indexOf(':');
  if (colonIdx !== -1) {
    return {
      hostname: hostHeader.slice(0, colonIdx).toLowerCase(),
      portPart: hostHeader.slice(colonIdx),
    };
  }
  return { hostname: hostHeader.toLowerCase(), portPart: '' };
}

const app = express();
app.disable('x-powered-by');

// Redirect raw loopback IP hosts (e.g. 127.0.0.1) to localhost so Firebase Google Auth works.
app.use((req, res, next) => {
  const { hostname, portPart } = extractHostAndPort(req.headers.host);
  if (LOOPBACK_HOSTS.has(hostname)) {
    const targetPort = portPart || `:${port}`;
    const safePath = '/' + req.originalUrl.replace(/^\/+/, '');
    return res.redirect(302, `${req.protocol}://localhost${targetPort}${safePath}`);
  }
  next();
});

app.use(express.static(distDir, { extensions: ['html'] }));

app.get(/.*/, (_req, res) => {
  res.sendFile(indexHtml);
});

const server = app.listen(port, () => {
  console.log(`Pustaka server listening at http://localhost:${port}`);
});

server.on('error', (err) => {
  console.error(`Failed to start server on port ${port}:`, err);
  process.exit(1);
});
