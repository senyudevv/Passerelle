# Guide de branchage — `assistant.js`

Ce guide est destiné au **dev interface**. Le module IA est dans `assistant.js` — tu n'as pas besoin d'y toucher.

---

## 1. Fichiers nécessaires

```
assistant.js
pictos.json
config.js                  ← contient CLE_GEMINI (ne pas committer)
liste-fermee-pictos/       ← dossier des SVG
```

## 2. Initialisation

Dans ton script (type `module`) :

```js
import { createAssistant } from './assistant.js';
import { CLE_GEMINI } from './config.js';

const pictos = await (await fetch('pictos.json')).json();

const assistant = createAssistant({
  mode: 'live',         // 'scenario' pour la démo sans micro
  pictos,
  llm: {
    endpoint: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    model: 'gemini-3.1-flash-lite',
    headers: { Authorization: `Bearer ${CLE_GEMINI}` },
    jsonMode: false,
  },
  profil: { nom: 'Martine Durand', numeroClient: '1234 5678' },
  onEvent: gererEvenement,
});
```

---

## 3. Boutons à brancher

```js
assistant.demarrer()          // bouton "Appeler" — annonce vocale puis micro
assistant.arreter()           // bouton "Raccrocher"
assistant.choisir(r.texte)    // tuile de réponse touchée par Martine
assistant.mesInfos()          // bouton fixe "Mes informations"
assistant.autreChose()        // bouton fixe "Autre chose"
assistant.repetez()           // bouton fixe "Répétez"
assistant.attendez()          // bouton fixe "Attendez"
```

> Les boutons Oui et Non de la zone fixe appellent aussi `choisir` :
> ```js
> assistant.choisir('Oui.')
> assistant.choisir('Non.')
> ```

---

## 4. Événements

Toute la logique arrive via `onEvent`. Voici chaque cas et l'écran concerné :

### `ecoute`
Le micro est actif, le module attend que le conseiller parle.
```js
// Afficher l'indicateur micro actif
```

### `transcription` → `{ texte }`
Le conseiller parle, transcription en temps réel.
```js
// Écran 08 (page conseiller) : afficher evt.texte en direct
```

### `reflexion` → `{ phrase }`
La phrase est finie, le LLM prépare les réponses (~1 s).
```js
// Afficher "Je prépare des réponses…"
```

### `propositions` → `{ simplifie, pictosPhrase, reponses, ouiNon }`
Les réponses sont prêtes. C'est l'événement principal.

```js
// evt.simplifie    : string — phrase courte du conseiller (ex. "Votre box a un voyant rouge ?")
// evt.pictosPhrase : [{ id, mot, fichier }] — pictos pour la zone "Le conseiller dit"
// evt.reponses     : [{ texte, pictos: [{ id, mot, fichier }] }] — 4 à 6 tuiles
// evt.ouiNon       : boolean — true = écran grands Oui/Non (écran 06)
```

**Afficher les tuiles :**
```js
evt.reponses.forEach((r) => {
  // Pour chaque picto : <img src="{p.fichier}" alt="{p.mot}">
  // Puis le texte : r.texte
  // Sur tap : assistant.choisir(r.texte)
});
```

**Si `evt.ouiNon === true`** → basculer sur l'écran 06 (grands Oui / Non).

### `parle` → `{ texte }`
Le module parle au conseiller (synthèse vocale en cours).
```js
// Écran 05 : afficher evt.texte dans le bandeau ambre
```

### `fin-parole`
La synthèse vocale est terminée, le micro reprend tout seul.
```js
// Retirer le bandeau ambre, revenir à l'écran d'écoute
```

### `erreur` → `{ message }`
Quelque chose a échoué (timeout LLM, micro indispo…).
```js
// Afficher evt.message de façon non bloquante
// La zone fixe reste toujours active — Martine peut quand même répondre
```

---

## 5. Exemple minimal complet

```js
function gererEvenement(evt) {
  if (evt.type === 'ecoute')        afficherEcranEcoute();
  if (evt.type === 'transcription') afficherTranscription(evt.texte);
  if (evt.type === 'reflexion')     afficherChargement();
  if (evt.type === 'parle')         afficherBandeauParle(evt.texte);
  if (evt.type === 'fin-parole')    cacherBandeau();
  if (evt.type === 'erreur')        afficherErreur(evt.message);

  if (evt.type === 'propositions') {
    if (evt.ouiNon) {
      afficherEcranOuiNon(); // écran 06
    } else {
      afficherTuiles(evt.simplifie, evt.pictosPhrase, evt.reponses); // écran 04
    }
  }
}

function afficherTuiles(simplifie, pictosPhrase, reponses) {
  // Zone "Le conseiller dit"
  zonePhraseSimplifiee.textContent = simplifie;
  zonePictosPhrase.innerHTML = '';
  pictosPhrase.forEach((p) => {
    const img = document.createElement('img');
    img.src = p.fichier; img.alt = p.mot;
    zonePictosPhrase.appendChild(img);
  });

  // Tuiles de réponse
  zoneTuiles.innerHTML = '';
  reponses.forEach((r) => {
    const tuile = document.createElement('button');
    r.pictos.forEach((p) => {
      const img = document.createElement('img');
      img.src = p.fichier; img.alt = p.mot;
      tuile.appendChild(img);
    });
    tuile.appendChild(document.createTextNode(r.texte));
    tuile.addEventListener('click', () => assistant.choisir(r.texte));
    zoneTuiles.appendChild(tuile);
  });
}
```

---

## 6. Contraintes importantes

- **Chrome uniquement** — la reconnaissance vocale (`SpeechRecognition`) et la synthèse (`speechSynthesis`) ne fonctionnent pas dans les autres navigateurs.
- **HTTPS ou localhost** — le micro est bloqué en HTTP sur un vrai domaine.
- **Rien n'est prononcé sans un tap** — c'est garanti par le module. Ne pas contourner.
- **La zone fixe doit toujours rester visible** — même pendant `reflexion` et `parle`.
- **`config.js` ne doit pas être commité** — il est dans `.gitignore`.
