/*
 * assistant.js : le "cerveau" de l'assistant de communication.
 * Écoute le conseiller, demande au LLM une version simplifiée et des réponses,
 * puis prononce la réponse choisie par la personne.
 *
 * L'interface ne fait QUE deux choses :
 *   1. afficher ce que le module envoie dans onEvent ;
 *   2. appeler assistant.choisir(texte) quand la personne touche une réponse.
 *
 * Navigateur : Chrome (reconnaissance vocale intégrée). Aucune dépendance.
 *
 * ---------------------------------------------------------------
 * UTILISATION CÔTÉ INTERFACE
 * ---------------------------------------------------------------
 *   import { createAssistant } from './assistant.js';
 *   const pictos = await (await fetch('pictos.json')).json();
 *
 *   const assistant = createAssistant({
 *     mode: 'live',                 // 'live' (micro + LLM) ou 'scenario' (plan B, réponses écrites d'avance)
 *     pictos,                       // [{ "id": "box", "mot": "box", "fichier": "pictos/box.svg" }, ...]
 *     llm: {
 *       // Gemini (point d'accès compatible OpenAI) :
 *       endpoint: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
 *       model: 'gemini-3.8-flash',
 *       headers: { Authorization: 'Bearer CLE_GEMINI' },
 *       jsonMode: false             // Gemini : on n'envoie pas response_format, le JSON est extrait de la réponse
 *       // OpenAI : endpoint = https://api.openai.com/v1/chat/completions, model = 'gpt-4o-mini', jsonMode: true
 *       // Azure OpenAI : endpoint = .../openai/deployments/<deploiement>/chat/completions?api-version=...
 *       //                headers = { 'api-key': 'CLE_ICI' }
 *     },
 *     profil: { nom: 'Martine Durand', numeroClient: '1234 5678' },
 *     onEvent: (evt) => { ... }     // voir la liste des événements plus bas
 *   });
 *
 *   assistant.demarrer();           // bouton "Appeler" : annonce puis micro
 *   assistant.choisir("Il clignote."); // tuile de réponse ou bouton de la zone fixe
 *   assistant.mesInfos();           // bouton "Mes informations"
 *   assistant.autreChose();         // bouton "Autre chose" (secours niveau 2)
 *   assistant.repetez();            // bouton "Répétez"
 *   assistant.attendez();           // bouton "Attendez"
 *   assistant.arreter();            // raccrocher
 *
 * ---------------------------------------------------------------
 * ÉVÉNEMENTS (evt.type)
 * ---------------------------------------------------------------
 *   'ecoute'          micro actif, en attente du conseiller
 *   'transcription'   { texte }  phrase du conseiller en cours (page conseiller : "Transcription en direct")
 *   'reflexion'       { phrase } phrase finie, l'IA prépare les réponses (afficher "Je prépare des réponses…")
 *   'propositions'    { phrase, simplifie, pictosPhrase, reponses, ouiNon }
 *                       simplifie    : "Votre box a un voyant rouge ?"
 *                       pictosPhrase : [{ id, mot, fichier }]           (zone "Le conseiller dit")
 *                       reponses     : [{ texte, pictos: [{ id, mot, fichier }] }]  (zone "Je réponds", 6 max)
 *                       ouiNon       : true si c'est une question fermée (écran 06 : grands Oui / Non)
 *   'parle'           { texte }  l'appli parle au conseiller (écran 05, bandeau ambre)
 *   'fin-parole'      retour à l'écoute
 *   'erreur'          { message } (afficher un message simple, garder la zone fixe active)
 */

const ANNONCE =
  "Bonjour, vous êtes en ligne avec une personne qui utilise un assistant de communication. " +
  "Elle comprend ce que vous dites et répond avec des images. " +
  "Ses réponses prennent quelques secondes, merci de votre patience.";

const PHRASES_FIXES = {
  autreChose: "Aucune proposition ne me convient. Pouvez-vous me poser des questions auxquelles je peux répondre par oui ou par non ?",
  repetez: "Pouvez-vous répéter, plus lentement s'il vous plaît ?",
  attendez: "Un instant, je prépare ma réponse.",
};

// Plan B : une réponse écrite d'avance par phrase du conseiller, dans l'ordre du script de démo.
const SCENARIO = [
  {
    simplifie: "Votre numéro client ?",
    pictos: ["numero"],
    reponses: [{ texte: "__MES_INFOS__", pictos: ["moi_femme"] }],
  },
  {
    simplifie: "Quel est le problème ?",
    pictos: ["probleme"],
    reponses: [
      { texte: "Ma box n'a plus internet.", pictos: ["box", "internet", "non"] },
      { texte: "Ma télé ne marche pas.", pictos: ["television", "non"] },
      { texte: "Ma facture.", pictos: ["facture"] },
      { texte: "Mon téléphone.", pictos: ["portable"] },
    ],
  },
  {
    simplifie: "Votre box a un voyant rouge ?",
    pictos: ["box", "voyant_rouge"],
    ouiNon: true,
    reponses: [
      { texte: "Oui, il est rouge.", pictos: ["voyant_rouge"] },
      { texte: "Non, il est vert.", pictos: ["voyant_vert"] },
      { texte: "Il est orange.", pictos: ["voyant_orange"] },
      { texte: "Il est éteint.", pictos: ["eteindre"] },
      { texte: "Depuis hier.", pictos: ["hier"] },
      { texte: "Je ne sais pas.", pictos: ["ne_sais_pas"] },
    ],
  },
];

function construirePrompt(pictos) {
  const liste = pictos.map((p) => `${p.id} (${p.mot})`).join(", ");
  return `Tu aides une personne aphasique pendant un appel avec le service client de son opérateur télécom.
Elle comprend les phrases courtes et répond en touchant des réponses toutes faites.

On te donne la dernière phrase du conseiller. Réponds UNIQUEMENT avec ce JSON :
{
  "simplifie": "la phrase du conseiller réécrite en moins de 10 mots, une seule idée, vocabulaire courant",
  "pictosPhrase": ["id", "id"],
  "ouiNon": true ou false,
  "reponses": [ { "texte": "réponse courte à la première personne", "pictos": ["id"] } ]
}

Règles :
- Entre 4 et 6 réponses, les plus probables d'abord, 8 mots maximum chacune.
- Les réponses sont des phrases complètes que la personne pourrait dire telles quelles.
- Couvre des réponses différentes (ex. oui, non, un détail, "je ne sais pas").
- Pictos : utilise UNIQUEMENT ces identifiants : ${liste}. 1 à 3 par élément. Si rien ne convient, liste vide.
- N'invente jamais d'information personnelle (numéro, adresse, date précise).
- Si le conseiller pose deux questions, simplifie et réponds à la première seulement.
- ouiNon = true si la question peut se répondre par oui ou non.`;
}

export function createAssistant({ mode = "live", pictos = [], llm = {}, profil = {}, onEvent = () => {} }) {
  const parId = Object.fromEntries(pictos.map((p) => [p.id, p]));
  const versPictos = (ids = []) => ids.map((id) => parId[id]).filter(Boolean);
  const emit = (type, data = {}) => onEvent({ type, ...data });

  const historique = []; // derniers échanges, pour que l'IA garde le contexte
  let actif = false;
  let enTrainDeParler = false;
  let etapeScenario = 0;
  let reco = null;
  let bufferFinal = "";
  let timerPhrase = null;

  // ---------- Synthèse vocale ----------
  function parler(texte) {
    return new Promise((resolve) => {
      enTrainDeParler = true;
      if (reco) reco.abort(); // le micro ne doit pas s'entendre lui-même
      emit("parle", { texte });
      const u = new SpeechSynthesisUtterance(texte);
      u.lang = "fr-FR";
      u.rate = 0.95;
      const voixFr = speechSynthesis.getVoices().find((v) => v.lang.startsWith("fr"));
      if (voixFr) u.voice = voixFr;
      u.onend = u.onerror = () => {
        enTrainDeParler = false;
        emit("fin-parole");
        resolve();
        if (actif) ecouter();
      };
      speechSynthesis.speak(u);
    });
  }

  // ---------- Reconnaissance vocale ----------
  function ecouter() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return emit("erreur", { message: "Reconnaissance vocale indisponible : utilisez Chrome." });
    if (enTrainDeParler) return;
    reco = new SR();
    reco.lang = "fr-FR";
    reco.continuous = true;
    reco.interimResults = true;
    reco.onresult = (e) => {
      const res = e.results[e.results.length - 1];
      const texte = res[0].transcript.trim();
      emit("transcription", { texte });
      if (res.isFinal && texte) {
        // Chrome coupe les phrases aux pauses : on accumule et on attend 1,2 s après le dernier segment final
        bufferFinal = (bufferFinal + " " + texte).trim();
        clearTimeout(timerPhrase);
        timerPhrase = setTimeout(() => {
          const phrase = bufferFinal;
          bufferFinal = "";
          traiterPhrase(phrase);
        }, 1200);
      }
    };
    reco.onend = () => { if (actif && !enTrainDeParler) ecouter(); }; // Chrome coupe tout seul : on relance
    reco.onerror = (e) => { if (e.error !== "no-speech" && e.error !== "aborted") emit("erreur", { message: e.error }); };
    reco.start();
    emit("ecoute");
  }

  // ---------- Phrase du conseiller -> propositions ----------
  async function traiterPhrase(phrase) {
    emit("reflexion", { phrase });
    try {
      const r = mode === "scenario" ? depuisScenario() : await depuisLLM(phrase);
      const reponses = (r.reponses || []).slice(0, 6).map((x) => ({
        texte: x.texte === "__MES_INFOS__" ? phraseMesInfos() : x.texte,
        pictos: versPictos(x.pictos),
      }));
      historique.push({ role: "user", content: phrase });
      emit("propositions", {
        phrase,
        simplifie: r.simplifie || phrase,
        pictosPhrase: versPictos(r.pictosPhrase || r.pictos),
        ouiNon: !!r.ouiNon,
        reponses,
      });
    } catch (err) {
            emit("erreur", { message: `Les propositions n'ont pas pu être préparées (${err.message}). Utilisez les boutons du bas.` });
      console.error(err);
    }
  }

  function depuisScenario() {
    const etape = SCENARIO[Math.min(etapeScenario, SCENARIO.length - 1)];
    etapeScenario++;
    return etape;
  }

  async function depuisLLM(phrase) {
    const ctrl = new AbortController();
    const minuteur = setTimeout(() => ctrl.abort(), 8000);
    const resp = await fetch(llm.endpoint, {
      method: "POST",
      signal: ctrl.signal,
      headers: { "Content-Type": "application/json", ...llm.headers },
      body: JSON.stringify({
        model: llm.model,
        temperature: 0.2,
        ...(llm.jsonMode === false ? { reasoning_effort: "none" } : { response_format: { type: "json_object" } }),
        messages: [
          { role: "system", content: construirePrompt(pictos) },
          ...historique.slice(-6),
          { role: "user", content: phrase },
        ],
      }),
    });
    clearTimeout(minuteur);
        if (!resp.ok) throw new Error(`LLM ${resp.status} : ${(await resp.text()).slice(0, 300)}`);
    const data = await resp.json();
    const brut = data.choices[0].message.content;
    // Certains modèles entourent le JSON de ```json ... ``` : on garde ce qui est entre la première { et la dernière }.
    return JSON.parse(brut.slice(brut.indexOf("{"), brut.lastIndexOf("}") + 1));
  }

  function phraseMesInfos() {
    return `Je m'appelle ${profil.nom || "[nom]"}. Mon numéro client est ${profil.numeroClient || "[numéro]"}.`;
  }

  // ---------- Actions de l'interface ----------
  function choisir(texte) {
    historique.push({ role: "assistant", content: `La personne a répondu : ${texte}` });
    return parler(texte);
  }

  return {
    async demarrer() {
      actif = true;
      etapeScenario = 0;
      historique.length = 0;
      bufferFinal = "";
      clearTimeout(timerPhrase);
      await parler(ANNONCE); // relance l'écoute à la fin
    },
    arreter() {
      actif = false;
      clearTimeout(timerPhrase);
      bufferFinal = "";
      speechSynthesis.cancel();
      if (reco) reco.abort();
    },
    choisir,
    mesInfos: () => choisir(phraseMesInfos()),
    autreChose: () => choisir(PHRASES_FIXES.autreChose),
    repetez: () => choisir(PHRASES_FIXES.repetez),
    attendez: () => choisir(PHRASES_FIXES.attendez),
    // Pour tester sans micro : assistant.simuler("Est-ce que le voyant de votre box est rouge ?")
    simuler: (phrase) => traiterPhrase(phrase),
  };
}
