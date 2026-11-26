import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import App from './App';
import { LiteProvider } from './lib/lite';
import './styles.css';

// Posters are stills of the 3D scenes; one that 404s would otherwise show the browser's broken-image
// glyph in the middle of a page. Marking it lets the stylesheet give it back its plain box.
window.addEventListener(
  'error',
  (event) => {
    if (event.target instanceof window.HTMLImageElement) event.target.dataset.broken = '';
  },
  true,
);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <LiteProvider>
        <App />
      </LiteProvider>
    </BrowserRouter>
  </StrictMode>,
);
