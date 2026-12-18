import { BackHome, Icon } from './visuals';

export function Home() {
  return (
    <main className="entry">
      <div className="entry-mark"><Icon name="chat" /></div>
      <h1>Passerelle</h1>
      <p>Un assistant de communication pour accompagner un appel.</p>
      <nav className="access-links" aria-label="Accès aux espaces">
        <a href="/client"><Icon name="profile" />Simulation client</a>
        <a href="/conseiller"><Icon name="ear" />Accès conseiller</a>
      </nav>
    </main>
  );
}

export function NotFound() {
  return (
    <main className="entry">
      <h1>Page introuvable</h1>
      <p>Cette adresse ne correspond à aucun espace.</p>
      <BackHome />
    </main>
  );
}
