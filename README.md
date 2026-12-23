# 🎬 Morel Movies

## 👉 [**Jouer maintenant : morel-movies.vercel.app**](https://morel-movies.vercel.app)

Un blind test cinéma à jouer entre amis, sur téléphone ou sur ordinateur.

## Comment on joue

1. On ouvre le site et on entre **son pseudo** et le **code d'accès** commun.
2. On choisit un jeu :
   - **Questions** : on choisit une catégorie (ou toutes), puis 10 questions tirées au hasard. Le chrono s'adapte à la longueur de la réponse : **20 secondes** pour une réponse courte (jusqu'à 20 caractères), puis **1 seconde de plus tous les 2 caractères**, jusqu'à **45 secondes** maximum.
   - **Extraits sonores** : un extrait de musique ou de dialogue, **10 secondes** pour trouver le film. *(en construction)*
3. Bonne réponse = **100 points**, plus un **bonus de vitesse** pouvant aller jusqu'à 100 points. Mauvaise réponse ou temps écoulé : 0.
4. **Duel** : à la fin d'une partie, touche « Défier quelqu'un sur ces questions » et envoie le lien obtenu. Ton adversaire joue exactement les mêmes questions (une seule tentative), puis chacun voit le comparatif question par question dans « Mes duels ». Le même lien peut défier plusieurs personnes.
5. Le **classement** garde le meilleur score de chaque joueur, catégorie par catégorie.

Pas besoin d'écrire la réponse parfaitement : les majuscules, les accents, les articles (« le », « la »…) et les petites fautes de frappe sont tolérés.

## Ajouter ou modifier des questions

Tout se trouve dans le fichier `data/questions.json`. Chaque question contient :
- `question` : le texte affiché ;
- `answer` : la réponse montrée au joueur ;
- `accept` : les réponses acceptées (variantes, titre original…) ;
- `keywords` *(facultatif)* : les mots-clés suffisants pour valider une réponse longue ;
- `time` *(facultatif)* : pour forcer un temps précis (en secondes) au lieu du calcul automatique ;
- `active` *(facultatif)* : mettre `false` pour retirer une question du quiz sans l'effacer ;
- `min` *(facultatif)* : pour les questions « citez-en au moins 3 », le nombre de bonnes réponses exigées.

Il y a aujourd'hui **900 questions**, 150 par catégorie : Mel Brooks, Spielberg & Lucas, Films US, Films français, Belmondo et Louis de Funès.

Une fois le fichier modifié sur GitHub, le site se met à jour tout seul en une minute environ.

## Mise en ligne (une seule fois)

1. Sur [vercel.com](https://vercel.com), se connecter avec GitHub et importer ce repo.
2. Dans *Settings → Environment Variables*, ajouter :
   - `ACCESS_CODE` : le code à donner aux joueurs ;
   - `SESSION_SECRET` : une longue suite de caractères au hasard.
3. Pour le classement : dans l'onglet *Storage*, créer une base **Neon (Postgres)** et la relier au projet. La variable `DATABASE_URL` est ajoutée automatiquement.
4. Relancer un déploiement (*Deployments → Redeploy*). C'est en ligne !
