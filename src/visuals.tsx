const paths = {
  chat: 'M21 11.5a8.4 8.4 0 0 1-8.5 8.5H4l1.7-3.5A8.4 8.4 0 1 1 21 11.5ZM8 10h8m-8 4h5',
  profile: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1',
  back: 'm12 5-7 7 7 7M5 12h14',
  speaker: 'M3 9v6h4l5 4V5L7 9H3Zm13 0a4 4 0 0 1 0 6m2.5-8.5a8 8 0 0 1 0 11',
  repeat: 'M20 10a8 8 0 1 0-1 7m1-13v6h-6',
  pause: 'M9 5v14M15 5v14',
  check: 'm5 12 4 4L19 6',
  close: 'm6 6 12 12M18 6 6 18',
  more: 'M4 12h.01M12 12h.01M20 12h.01',
  ear: 'M7 9a5 5 0 0 1 10 0c0 4-4 5-4 8a3 3 0 0 1-6 0m3-8a2 2 0 0 1 4 0c0 1.5-2 2-2 3',
} as const;

export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth={name === 'more' ? 3.5 : 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}

export function BackHome() {
  return <a className="back-home" href="/"><Icon name="back" />Retour à l’accueil</a>;
}
