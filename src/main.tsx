import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router';
import { App } from './ui/App';
import './styles/global.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* HashRouter: GitHub Pages no admite rutas "limpias" (GDD 16.1) */}
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
);
