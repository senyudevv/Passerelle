import { createRoot } from 'react-dom/client';
import '@fontsource/atkinson-hyperlegible/latin-400.css';
import '@fontsource/atkinson-hyperlegible/latin-700.css';
import { Home, NotFound } from './Home';
import { Client } from './Client';
import { Advisor } from './Advisor';
import './style.css';

const path = window.location.pathname.replace(/\/$/, '') || '/';
if (path === '/martine') {
  const { search, hash } = window.location;
  window.location.replace(`/client${search}${hash}`);
} else {
  const [Page, title] = path === '/' ? [Home, 'Accueil'] as const
    : path === '/client' ? [Client, 'Simulation client'] as const
    : path === '/conseiller' ? [Advisor, 'Espace conseiller'] as const
    : [NotFound, 'Page introuvable'] as const;

  document.title = `${title} — Passerelle`;

  const root = document.getElementById('root');
  if (!root) throw new Error('Conteneur de l’assistant introuvable.');
  createRoot(root).render(<Page />);
}
