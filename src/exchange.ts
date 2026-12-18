export type Action = 'autre' | 'repeter' | 'attendre' | 'oui' | 'non';
export type Proposal = { texte: string; pictos: string[] };
export type Result = { simplifie: string; pictosPhrase: string[]; reponses: Proposal[]; ouiNon: boolean };
export type AssistantEvent =
  | { type: 'ecoute' | 'reflexion' }
  | { type: 'propositions'; resultat: Result }
  | { type: 'parle'; texte: string }
  | { type: 'fin-parole'; erreur?: string }
  | { type: 'erreur'; message: string; fatale: boolean };

export type Status = 'idle' | 'starting' | 'listening' | 'thinking' | 'ready' | 'composing' | 'speaking' | 'answered' | 'error';
export type Snapshot = { status: Status; question?: string; answer?: string };
export const initial: Snapshot = { status: 'idle' };
export const channelName = 'passerelle-echange-v1';
export const lockName = 'passerelle-source-v1';

export type ChannelMessage = { type: 'request' } | { type: 'snapshot'; value: Snapshot };

export const statusLabels: Record<Status, string> = {
  idle: 'En attente du client',
  starting: 'Démarrage de l’assistant…',
  listening: 'L’assistant est prêt',
  thinking: 'Préparation des réponses…',
  ready: 'Propositions affichées dans l’espace client',
  composing: 'Le client prépare sa réponse…',
  speaking: 'Réponse choisie par le client',
  answered: 'Réponse choisie par le client',
  error: 'L’assistant a rencontré un problème',
};
