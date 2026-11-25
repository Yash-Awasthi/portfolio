// The server entry `tools/prerender.mjs` imports to write real markup into every route's HTML. Without it
// the pages ship an empty <div id="root"> and the first contentful paint waits for the whole JS bundle:
// measured at 3.8 s on Slow 4G before this existed.
//
// `renderToString` cannot follow `React.lazy` (every route is lazy), so this streams and waits for
// `onAllReady` — the point at which every suspended import has resolved.
import { StrictMode } from 'react';
import { renderToPipeableStream } from 'react-dom/server';
import { StaticRouter } from 'react-router';
import { Writable } from 'node:stream';
import App from './App';
import { LiteProvider } from './lib/lite';
import { resetPaint } from './lib/paint';

export function render(path) {
  // Every route the prerenderer writes is "painted": the markup must be readable with JS off.
  resetPaint();
  const element = (
    <StrictMode>
      <StaticRouter location={path}>
        <LiteProvider>
          <App />
        </LiteProvider>
      </StaticRouter>
    </StrictMode>
  );

  return new Promise((resolve, reject) => {
    let html = '';
    const sink = new Writable({
      write(chunk, _encoding, done) {
        html += chunk.toString();
        done();
      },
    });
    const { pipe } = renderToPipeableStream(element, {
      onAllReady() {
        sink.on('finish', () => resolve(html));
        sink.on('error', reject);
        pipe(sink);
      },
      onError(error) {
        reject(error);
      },
    });
  });
}
