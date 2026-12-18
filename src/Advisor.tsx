import { useEffect, useState } from 'react';
import { channelName, initial, statusLabels, type ChannelMessage } from './exchange';
import { BackHome } from './visuals';

export function Advisor() {
  const [snapshot, setSnapshot] = useState(initial);
  const available = 'BroadcastChannel' in window;
  useEffect(() => {
    if (!available) return;
    const bus = new BroadcastChannel(channelName);
    const request = () => bus.postMessage({ type: 'request' } satisfies ChannelMessage);
    bus.onmessage = ({ data }: MessageEvent<ChannelMessage>) => {
      if (data?.type === 'snapshot' && data.value && Object.hasOwn(statusLabels, data.value.status)) {
        setSnapshot(data.value);
      }
    };
    request();
    window.addEventListener('pageshow', request);
    return () => {
      window.removeEventListener('pageshow', request);
      bus.close();
    };
  }, [available]);

  return (
    <main className="advisor">
      <header className="space-header">
        <BackHome />
        <h1>Espace conseiller</h1>
        <p className="space-note">Lecture seule · aucun micro dans cet onglet.</p>
      </header>
      <div className="advisor-intro">
        <p>Ouvrez l’espace client dans un autre onglet du même navigateur, sur la même adresse locale.</p>
        <p>Parlez en phrases courtes, une question à la fois.</p>
      </div>
      <div className="advisor-panels">
        <section className="visible-question" aria-labelledby="visible-question">
          <h2 className="eyebrow" id="visible-question">Ce que voit le client</h2>
          <p>{snapshot.question ?? 'Aucune question pour le moment'}</p>
        </section>
        <section className="exchange" aria-labelledby="exchange">
          <h2 className="eyebrow" id="exchange">Échange</h2>
          <p className="exchange-line" role="status">{available ? statusLabels[snapshot.status] : 'Utilisez Chrome sur localhost pour relier les deux onglets.'}</p>
          {snapshot.answer && <div className="exchange-line selected"><p className="eyebrow">Réponse du client</p><p>{snapshot.answer}</p></div>}
        </section>
      </div>
    </main>
  );
}
