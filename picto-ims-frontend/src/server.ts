import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { request as requestHttp, type IncomingHttpHeaders } from 'node:http';
import { request as requestHttps } from 'node:https';
import { join } from 'node:path';
import { pipeline } from 'node:stream';

const browserDistFolder = join(import.meta.dirname, '../browser');

const app = express();
const angularApp = new AngularNodeAppEngine();

// Match the development proxy when running the standalone Angular server.
const apiOrigin = new URL(process.env['PICTO_API_ORIGIN'] ?? 'http://127.0.0.1:5265');
const sendApiRequest = apiOrigin.protocol === 'https:' ? requestHttps : requestHttp;

const hopHeaders = ['connection', 'keep-alive', 'proxy-authenticate', 'proxy-authorization',
  'te', 'trailer', 'transfer-encoding', 'upgrade'];

function forwardHeaders(headers: IncomingHttpHeaders): IncomingHttpHeaders {
  const forwarded = { ...headers };
  const connectionHeaders = headers.connection?.toLowerCase().split(',').map(name => name.trim()) ?? [];
  for (const name of [...hopHeaders, ...connectionHeaders]) {
    delete forwarded[name];
  }
  return forwarded;
}

app.use('/api', (req, res) => {
  const headers = forwardHeaders(req.headers);
  delete headers.host;

  const upstream = sendApiRequest(apiOrigin, {
    method: req.method,
    path: req.originalUrl,
    headers,
  }, response => {
    res.writeHead(response.statusCode ?? 502, forwardHeaders(response.headers));
    pipeline(response, res, error => {
      if (error) upstream.destroy();
    });
  });

  upstream.setTimeout(10_000, () => upstream.destroy(new Error('API request timed out')));
  upstream.on('error', () => {
    if (!res.headersSent && !res.destroyed) {
      res.status(502).json({ message: 'Cannot reach the PICTO API' });
    } else {
      res.destroy();
    }
  });
  res.once('close', () => upstream.destroy());
  req.pipe(upstream);
});

/**
 * Serve static files from /browser
 */
app.use(
  express.static(browserDistFolder, {
    maxAge: '1y',
    index: false,
    redirect: false,
  }),
);

/**
 * Handle all other requests by rendering the Angular application.
 */
app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) =>
      response ? writeResponseToNodeResponse(response, res) : next(),
    )
    .catch(next);
});

/**
 * Start the server if this module is the main entry point.
 * The server listens on the port defined by the `PORT` environment variable, or defaults to 4000.
 */
if (isMainModule(import.meta.url)) {
  const port = process.env['PORT'] || 4000;
  app.listen(port, (error) => {
    if (error) {
      throw error;
    }

    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

/**
 * Request handler used by the Angular CLI (for dev-server and during build) or Firebase Cloud Functions.
 */
export const reqHandler = createNodeRequestHandler(app);
