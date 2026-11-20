import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import App from './App';
import { LiteProvider } from './lib/lite';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <LiteProvider>
        <App />
      </LiteProvider>
    </BrowserRouter>
  </StrictMode>,
);
