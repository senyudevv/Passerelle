import { Pictograms } from './Pictograms';
import { statusLabels, type Action } from './exchange';
import { useAssistant } from './useAssistant';
import { BackHome, Icon } from './visuals';

const quick = [
  ['repeter', 'repeat', 'Répétez'],
  ['attendre', 'pause', 'Attendez'],
  ['autre', 'more', 'Autre chose'],
] as const;

export function Client() {
  const { snapshot, result, error, active, start, stop, compose, choose, action } = useAssistant();
  const starting = snapshot.status === 'starting';
  const frozen = snapshot.status === 'speaking';
  const quickButton = (name: Action, icon: Parameters<typeof Icon>[0]['name'], label: string) => (
    <button key={name} type="button" className={`control ${name === 'autre' ? 'soft' : 'outline'}`} disabled={frozen} onClick={() => action(name)}>
      <Icon name={icon} />{label}
    </button>
  );

  return (
    <main className="client">
      <header className="space-header">
        <BackHome />
        <h1>Simulation client</h1>
        <p className="space-note">Passerelle ne lance ni ne raccroche l’appel.</p>
      </header>
      {!active && !starting ? (
        <section className="question-card" aria-labelledby="activation">
          <h2 id="activation">Démarrer l’assistant</h2>
          <p id="micro-info">Le micro capte le son ambiant. La reconnaissance vocale de Chrome peut traiter l’audio en ligne ; le texte de la dernière phrase est envoyé à Gemini. Utilisez seulement des paroles fictives, avec l’accord des personnes présentes.</p>
          <button type="button" className="control primary" aria-describedby="micro-info" onClick={start}>Activer le micro</button>
        </section>
      ) : (
        <div className="call-header">
          <p>Mode direct</p>
          <button type="button" className="control danger" onClick={stop}>Arrêter l’assistant</button>
        </div>
      )}
      <p role="status">{active || starting ? statusLabels[snapshot.status] : ''}</p>
      {error && <p className="error-note" role="alert">{error}</p>}
      {result && (
        <>
          <section className="question-card" aria-labelledby="question">
            <p className="eyebrow"><Icon name="speaker" />Le conseiller dit</p>
            <h2 id="question">{result.simplifie}</h2>
            <Pictograms ids={result.pictosPhrase} />
          </section>
          <section className="answer-area" aria-labelledby="answer" onFocus={compose}>
            <h2 className="eyebrow" id="answer">Je réponds · touche pour dire</h2>
            <div className="choices">
              {result.reponses.map(({ texte, pictos }, index) => (
                <button type="button" className="control" disabled={frozen} key={`${index}:${texte}`} onPointerDown={compose} onClick={() => choose(texte)}>
                  <Pictograms ids={pictos} /><span>{texte}</span>
                </button>
              ))}
            </div>
            {result.ouiNon && (
              <div className="quick-grid">
                {quickButton('oui', 'check', 'Oui')}
                {quickButton('non', 'close', 'Non')}
              </div>
            )}
          </section>
        </>
      )}
      {snapshot.answer && <p className="chosen"><strong>Réponse choisie :</strong> {snapshot.answer}</p>}
      {active && <footer className="quick-actions" aria-label="Actions rapides">
        {quick.map(([name, icon, label]) => quickButton(name, icon, label))}
      </footer>}
      <p className="credits">Pictogrammes : <a href="/liste-fermee-pictos/liste-fermee/ATTRIBUTION.md">Mulberry Symbols (Steve Lee) et OpenMoji · CC BY-SA 4.0</a>.</p>
    </main>
  );
}
