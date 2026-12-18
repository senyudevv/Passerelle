# Passerelle : contexte du projet

## Le projet
Hackathon Innovate for Inclusion (Improove, Microsoft et EY), thème 2 « Every voice heard ».
Assistant de communication qui s'insère dans un appel entre une personne aphasique et le service client de son opérateur télécom.

Boucle : le conseiller parle → transcription → le LLM simplifie la phrase et propose 4 à 6 réponses complètes avec pictos → la personne touche une réponse → synthèse vocale vers le conseiller.

Persona : Martine, 58 ans, aphasique après un AVC, hémiplégie droite (une seule main), comprend les phrases courtes.

Équipe de 4 : designer, dev interface, contenu et pitch, dev IA (moi). Une journée pour le prototype et le pitch.

## Règles de conception (non négociables)
- Rien n'est prononcé sans un appui de la personne.
- Le LLM ne choisit des pictos que dans `pictos.json` (liste fermée), il n'en invente jamais.
- Réponses complètes et prêtes à dire : pas de reformulation par l'IA après le choix.
- Zone fixe identique sur tous les écrans d'appel : Oui, Non, Attendez, Répétez, Pas compris, Autre chose, Mes informations.
- « Autre chose » demande au conseiller de poser des questions fermées (secours niveau 2).
- Données : rien n'est conservé, profil stocké localement, jamais de mot de passe ni de RIB.

## Fichiers
- `assistant.js` : module IA sans dépendance. Reconnaissance vocale et synthèse vocale de Chrome (Web Speech API), appel au LLM au format OpenAI. L'interface ne fait qu'écouter `onEvent` et appeler `choisir(texte)`. Le contrat complet est en tête du fichier.
- `pictos.json` : liste fermée `{ id, mot, fichier }`. Les identifiants doivent correspondre aux SVG du designer.
- `test.html` : banc de test du module (mode live ou scenario, bouton « Envoyer cette phrase » pour tester sans micro, journal des événements avec le temps de réponse).
- `config.js` : contient `CLE_GEMINI`. Ne JAMAIS le committer (il est dans `.gitignore`).

Lancer : `python3 -m http.server 8000`, puis ouvrir `http://localhost:8000/test.html` dans Chrome.

## LLM : Gemini
- Point d'accès compatible OpenAI : `https://generativelanguage.googleapis.com/v1beta/openai/chat/completions`
- En-tête : `Authorization: Bearer <CLE_GEMINI>`, avec `jsonMode: false` (pas de `response_format` ; le JSON est extrait entre la première `{` et la dernière `}`).
- Nom du modèle à vérifier dans AI Studio (Flash ou Flash-Lite).

## État au 18/12, 12h40
- Le mode `scenario` (plan B) fonctionne.
- L'appel à Gemini échouait en `AbortError` : le délai de 8 s était dépassé, probablement à cause du mode réflexion.
- Correctif en cours : ajout de `reasoning_effort: "none"` pour Gemini (ou `"low"` si le modèle refuse) et délai passé à 15 s pour le test.

## Prochaines tâches
1. Obtenir des réponses Gemini en moins de 3 s (désactiver la réflexion, passer en Flash-Lite si besoin), puis remettre le délai à 8 s.
2. Tester le micro : Chrome coupe les phrases à chaque pause ; ajouter si besoin un délai d'environ 1,2 s après le dernier résultat final avant d'envoyer au LLM.
3. Ajuster le prompt sur les phrases du script de démo.
4. Réécrire `SCENARIO` dans `assistant.js` pour qu'il suive exactement le script de démo.
5. Aider le dev interface à brancher le module sur les écrans du designer (04 comprendre et répondre, 05 réponse prononcée, 06 oui/non, 08 page conseiller).
