import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { registrerServiceWorker } from './ramme/pwa';
import { Ramme } from './ramme/Ramme';
import './index.css';

registrerServiceWorker();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Ramme />
    </BrowserRouter>
  </StrictMode>,
);
