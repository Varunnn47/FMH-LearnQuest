
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/tokens.css';
import './styles/components.css';
import './styles/landing.css';
import './styles/auth.css';
import './styles/app.css';
import './styles/responsive.css';
import App from './App';
import { loadThemePref } from './services/authService';

const savedTheme = loadThemePref();
if (savedTheme) {
  document.documentElement.setAttribute('data-theme', savedTheme);
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
