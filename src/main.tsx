import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './ui/App';
import './styles/global.css';

// iOS keeps pinch-zoom available in installed web apps even with
// `user-scalable=no`, so block the gesture events while running standalone.
if (
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(display-mode: standalone)').matches
) {
  const preventZoom = (event: Event) => event.preventDefault();
  const target = document as EventTarget;
  target.addEventListener('gesturestart', preventZoom, { passive: false });
  target.addEventListener('gesturechange', preventZoom, { passive: false });
  target.addEventListener('gestureend', preventZoom, { passive: false });
}

const container = document.getElementById('root');
if (!container) {
  throw new Error('Root element not found');
}

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
