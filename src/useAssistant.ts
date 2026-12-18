import { useLayoutEffect, useRef, useState } from 'react';
import { createAssistant } from '../assistant.js';
import { CLE_GEMINI } from '../config.js';
import catalogue from '../pictos.json';
import { channelName, initial, lockName, type Action, type ChannelMessage, type Result, type Snapshot } from './exchange';

type Assistant = ReturnType<typeof createAssistant>;

export function useAssistant() {
  const channel = useRef<BroadcastChannel | null>(null);
  const engine = useRef<Assistant | null>(null);
  const release = useRef<(() => void) | null>(null);
  const attempt = useRef(0);
  const current = useRef<Snapshot>(initial);
  const [snapshot, setSnapshot] = useState(initial);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState('');

  function publish(value: Snapshot, shared = true) {
    current.current = value;
    setSnapshot(value);
    if (shared) channel.current?.postMessage({ type: 'snapshot', value } satisfies ChannelMessage);
  }

  function stop() {
    attempt.current++;
    const active = release.current !== null;
    engine.current?.arreter();
    engine.current = null;
    publish(initial, active);
    release.current?.();
    release.current = null;
    setResult(null);
    setError('');
  }

  useLayoutEffect(() => {
    if (!('BroadcastChannel' in window)) return;
    const bus = new BroadcastChannel(channelName);
    channel.current = bus;
    bus.onmessage = ({ data }: MessageEvent<ChannelMessage>) => {
      if (data?.type === 'request' && release.current) {
        bus.postMessage({ type: 'snapshot', value: current.current } satisfies ChannelMessage);
      }
    };
    window.addEventListener('pagehide', stop);
    return () => {
      window.removeEventListener('pagehide', stop);
      stop();
      bus.close();
      channel.current = null;
    };
  }, []);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function handle(event: any) {
    const state = current.current;
    switch (event.type) {
      case 'ecoute':
        if (state.status === 'starting') publish({ status: 'listening' });
        break;
      case 'reflexion':
        setError('');
        setResult(null);
        publish({ status: 'thinking' });
        break;
      case 'propositions': {
        // assistant.js envoie les pictos comme objets { id, mot, fichier }
        // on extrait uniquement les IDs pour le composant Pictograms
        const resultat: Result = {
          simplifie: event.simplifie,
          pictosPhrase: (event.pictosPhrase ?? []).map((p: any) => p.id),
          reponses: (event.reponses ?? []).map((r: any) => ({
            texte: r.texte,
            pictos: (r.pictos ?? []).map((p: any) => p.id),
          })),
          ouiNon: !!event.ouiNon,
        };
        setResult(resultat);
        publish({ status: 'ready', question: resultat.simplifie });
        break;
      }
      case 'parle':
        publish({ ...state, status: 'speaking', answer: event.texte });
        break;
      case 'fin-parole':
        publish({ ...state, status: 'answered' });
        break;
      case 'erreur':
        publish({ ...state, status: 'error' });
        setError(event.message);
        break;
    }
  }

  function start() {
    if (release.current || current.current.status === 'starting') return;
    if (!channel.current || !navigator.locks) {
      setError('Utilisez Chrome sur localhost pour relier les deux onglets.');
      return;
    }
    const ticket = ++attempt.current;
    publish({ status: 'starting' }, false);
    setError('');
    void navigator.locks.request(lockName, { ifAvailable: true }, async (lock) => {
      if (ticket !== attempt.current) return;
      if (!lock) {
        publish(initial, false);
        setError('Un autre onglet de l\u2019espace client pilote déjà l\u2019assistant. Arrêtez-le avant de continuer.');
        return;
      }
      const done = new Promise<void>((resolve) => { release.current = resolve; });
      publish({ status: 'starting' });
      engine.current = createAssistant({
        mode: 'live',
        pictos: catalogue,
        llm: {
          endpoint: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
          model: 'gemini-3.1-flash-lite',
          headers: { Authorization: `Bearer ${CLE_GEMINI}` },
          jsonMode: false,
        },
        profil: { nom: 'Martine Durand', numeroClient: '1234 5678' },
        onEvent: handle,
      });
      engine.current.demarrer();
      await done;
    }).catch(() => {
      if (ticket !== attempt.current) return;
      stop();
      setError('Impossible de démarrer l\u2019assistant dans cet onglet.');
    });
  }

  return {
    snapshot, result, error, active: engine.current !== null, start, stop,
    compose: () => {
      if (current.current.status === 'ready') publish({ ...current.current, status: 'composing' });
    },
    choose: (answer: string) => engine.current?.choisir(answer),
    action: (act: Action) => {
      switch (act) {
        case 'autre':    engine.current?.autreChose(); break;
        case 'repeter':  engine.current?.repetez();    break;
        case 'attendre': engine.current?.attendez();   break;
        case 'oui':      engine.current?.choisir('Oui.'); break;
        case 'non':      engine.current?.choisir('Non.'); break;
      }
    },
  };
}
