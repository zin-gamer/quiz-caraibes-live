QUIZ CARAÏBES LIVE — mode automatique

10 paliers de 10 questions (100 questions), du palier 1 (facile) au palier 10
(légende). La dernière question de chaque palier est en or (points doublés).

INTERACTIONS (cadeaux TikTok, lus automatiquement) :
  1 pièce    Sabotage : le 1er du classement perd 1 point
  5 pièces   Bouclier : protège le donateur de la prochaine attaque
  10 pièces  Vol : prend 1 point au 1er
  30 pièces  Double : le prochain gain du donateur est doublé
  100 pièces Bombe : le 1er perd 3 points
  300 likes  La question suivante est en or
  3 bonnes réponses d’affilée : +1 point
PÉAGE : à la fin de chaque palier, les spectateurs doivent envoyer des cadeaux pour
débloquer le suivant : 5 pièces (paliers 1 à 3), 6 pièces (4 à 6), 7 pièces (7 à 9).
À l’écran : jauge, total et liste des donateurs. Tu peux désactiver le péage à
l’accueil, ou choisir « Passer sans payer » pendant le jeu.
Si le donateur est lui-même premier, la cible devient le 2e.
Les pièces reçues s’affichent à l’écran. Dans le jeu, le menu « Cadeau reçu à
la main ou test » permet d’essayer chaque interaction sans cadeau réel.

Le jeu lit les commentaires de ton live TikTok (A, B, C ou D), donne 3, 2, 1
points aux trois premiers à répondre juste, et gère classement, commentateur
et effets tout seul. Si la connexion échoue, il reste jouable en mode manuel.

ATTENTION : la lecture du chat utilise une bibliothèque NON officielle
(TikTok-Live-Connector). Elle peut cesser de marcher si TikTok change quelque chose.

=== Option A : sur téléphone ou ordinateur, en ligne (Render) ===
1. Crée un dépôt GitHub vide (ex. quiz-caraibes-live).
2. Dans ce dépôt : « Add file » puis « Upload files ». Envoie les 6 fichiers de
   ce dossier : index.html, server.js, lib.js, package.json, render.yaml, .gitignore.
   Puis « Commit changes ».
3. Va sur render.com, crée un compte et connecte GitHub.
4. « New » puis « Blueprint », choisis ton dépôt, puis « Apply ».
   (Render lit render.yaml et utilise l’offre gratuite.)
5. Quand c’est en ligne, ouvre l’adresse https://….onrender.com sur ton
   téléphone ou ton ordinateur.
6. Écris ton pseudo TikTok, touche « Connecter », lance ton live, puis
   « Lancer la partie ».

Notes :
- L’offre gratuite de Render s’endort après 15 minutes sans visite. Ouvre la page
  quelques minutes avant ton live pour la réveiller (le réveil peut prendre ~1 minute).
- Si TikTok bloque la connexion depuis le serveur, crée une clé sur
  eulerstream.com et ajoute-la dans Render, rubrique Environment, sous le nom EULER_KEY.
- Ne partage pas l’adresse du jeu : toute personne qui l’ouvre peut changer le
  live auquel il est connecté.

=== Option B : sur ordinateur seulement ===
1. Installe Node.js (nodejs.org, version LTS).
2. Ouvre un terminal dans ce dossier : npm install puis npm start
3. Ouvre http://localhost:3000
