# QA_REPORT.md — Gestionnaire de tâches

## 1. Présentation du projet

- **Thème choisi** : Gestionnaire de tâches.
- **Objectif** : proposer une application simple permettant de créer, modifier, terminer
  et filtrer des tâches, avec une détection automatique des tâches en retard, tout en
  démontrant une démarche qualité complète (TDD, tests à plusieurs niveaux, CI/CD).
- **Stack utilisée** : Node.js + Express (backend/API), HTML/CSS/JS simple (frontend),
  Vitest + Supertest (tests unitaires et d'intégration), Playwright (test E2E),
  GitHub Actions (CI/CD).
- **Fonctionnalités principales** : création/modification de tâche, validation du titre
  et de la priorité, marquage "terminée", filtrage par statut, détection et comptage des
  tâches en retard.

## 2. Fonctionnalités développées

- Création d'une tâche (`title`, `description`, `priority`, `dueDate`).
- Validation : titre obligatoire (non vide, non composé uniquement d'espaces),
  priorité restreinte à `low` / `medium` / `high`.
- Modification d'une tâche existante (titre, priorité, description, échéance).
- Marquage d'une tâche comme terminée.
- Liste des tâches avec filtre par statut (`completed` / `pending`) et par priorité.
- Détection d'une tâche "en retard" (échéance dépassée et non terminée).
- Comptage global des tâches en retard (`GET /api/tasks/stats/late-count`).
- Interface web minimale consommant l'API (formulaire de création, liste, bouton
  "Marquer terminée", compteur de tâches en retard).

Le périmètre a été volontairement limité à ces fonctionnalités pour rester conforme à la
consigne : un petit périmètre terminé, testé et documenté plutôt qu'un projet incomplet.

## 3. Règles métier principales

- Une tâche sans titre (chaîne vide ou uniquement des espaces) est invalide.
- Une priorité doit appartenir à la liste autorisée `["low", "medium", "high"]`.
- Une date d'échéance passée rend la tâche "en retard", **sauf si elle est terminée**.
- Une tâche terminée n'est jamais considérée comme en retard, même si sa date
  d'échéance est dépassée (aucune "résurrection" du retard après complétion).
- Toute action sur une tâche inexistante (mise à jour, complétion, lecture) renvoie une
  erreur `NotFoundError` (→ HTTP 404).

## 4. Démarche TDD

La logique métier (`src/domain/taskService.js`) a été conçue en écrivant les tests avant
le code, fichier par fichier de logique. Le fichier `tests/unit/taskService.test.js` a
d'abord été entièrement écrit à partir des comportements attendus, puis exécuté (échec
car le module n'existait pas), puis l'implémentation a été ajoutée pour faire passer
l'ensemble des tests. Les cycles ci-dessous détaillent la progression logique suivie.

### Cycle 1 — Création et validation du titre

- **Comportement attendu** : une tâche doit pouvoir être créée avec un titre valide ;
  une tâche sans titre (ou avec un titre vide/espaces) doit être refusée.
- **Test écrit** : `TaskService - creation (cycle 1)` dans
  `tests/unit/taskService.test.js` (3 tests : cas nominal, titre vide, titre uniquement
  composé d'espaces).
- **Résultat initial** : échec — `Error: Failed to load url ../../src/domain/taskService.js`
  (le module `TaskService` n'existait pas encore).
- **Code ajouté** : classe `TaskService` avec `createTask()` et la méthode privée
  `_validateTitle()` levant une `ValidationError` si le titre est vide/blanc.
- **Résultat final** : succès (voir `test-execution-proof.txt`, suite complète 12/12).

### Cycle 2 — Validation de la priorité

- **Comportement attendu** : une priorité doit appartenir à `low`/`medium`/`high` ;
  toute autre valeur doit être refusée.
- **Test écrit** : `TaskService - priority (cycle 2)` (cas nominal `priority: "high"`,
  cas d'erreur `priority: "urgent-max"`).
- **Résultat initial** : échec (même cause que ci-dessus, module absent lors de la
  première exécution du fichier de test complet).
- **Code ajouté** : méthode privée `_validatePriority()` comparée à la constante
  `ALLOWED_PRIORITIES = ["low", "medium", "high"]`, appelée dans `createTask()` et
  `updateTask()`.
- **Résultat final** : succès.

### Cycle 3 — Détection des tâches en retard

- **Comportement attendu** : une tâche avec une échéance passée et non terminée est "en
  retard" ; une tâche future ne l'est pas ; une tâche terminée ne l'est jamais, même en
  retard ; le nombre total de tâches en retard doit être calculable.
- **Test écrit** : `TaskService - retard (cycle 3)` (4 tests : échéance passée, échéance
  future, tâche terminée en retard, comptage global).
- **Résultat initial** : échec (méthodes `isLate()` et `countLateTasks()` inexistantes).
- **Code ajouté** : `isLate(task, now)` comparant `dueDate` à `now` et retournant `false`
  si `task.completed` est vrai ; `countLateTasks(now)` qui filtre l'ensemble des tâches
  via `isLate()`.
- **Résultat final** : succès.

### Cycle 4 — Mise à jour et filtrage (cycle bonus)

- **Comportement attendu** : une tâche existante peut être mise à jour ; une mise à jour
  sur un identifiant inconnu doit lever une erreur explicite ; les tâches doivent
  pouvoir être filtrées par statut.
- **Test écrit** : `TaskService - update & filter` (mise à jour valide, `NotFoundError`
  sur id inconnu, filtre `status=completed` / `status=pending`).
- **Résultat initial** : échec (`updateTask()` et `listTasks()` inexistants).
- **Code ajouté** : `updateTask()` avec revalidation du titre/priorité si fournis,
  `NotFoundError` via le helper privé `_getOrThrow()`, `listTasks({status, priority})`
  filtrant la `Map` interne.
- **Résultat final** : succès.

L'historique Git complet n'est pas fourni (non exigé), mais la démarche est reproductible :
exécuter `npm run test:unit` sur une version du dépôt sans `src/domain/taskService.js`
reproduit l'échec initial décrit ci-dessus.

## 5. Risques qualité identifiés

- **Mauvaise validation des données** : un titre composé uniquement d'espaces ou une
  priorité mal orthographiée pourrait être acceptée si la validation n'était pas
  centralisée dans le service métier plutôt que dans les routes.
- **Erreur de calcul de date** : la comparaison `dueDate` vs `now` est sensible au format
  de date (ISO vs `YYYY-MM-DD`) ; un mauvais parsing pourrait classer une tâche future
  comme en retard.
- **État incohérent** : une tâche terminée puis rouverte (non implémenté ici) pourrait
  redevenir "en retard" de façon inattendue si la règle métier n'était pas explicite.
- **Route API acceptant des données invalides** : sans le middleware `errorHandler`
  centralisé, une route pourrait renvoyer 500 au lieu de 400 pour une entrée invalide,
  masquant l'origine réelle de l'erreur côté client.
- **Sélecteurs E2E fragiles** : un sélecteur basé sur le texte affiché ou une classe CSS
  changeante casserait le test à la moindre modification visuelle ; risque mitigé par
  l'usage systématique d'attributs `data-testid`.
- **Stockage en mémoire** : les données sont perdues au redémarrage du serveur (choix
  assumé pour un mini-projet, documenté comme limite ci-dessous).

## 6. Stratégie de tests

- **Tests unitaires** (`tests/unit/taskService.test.js`) : ciblent exclusivement la
  logique métier (`TaskService`), sans dépendance HTTP. Ils vérifient les règles de
  validation, la détection du retard et le filtrage — c'est le niveau le moins coûteux
  pour couvrir un grand nombre de cas limites et d'erreur.
- **Tests d'intégration** (`tests/integration/tasks.api.test.js`) : vérifient que les
  routes Express, la validation métier et les codes de statut HTTP fonctionnent
  ensemble (création → 201, titre manquant → 400, id inconnu → 404, filtrage via
  query string, agrégat de comptage). Ils utilisent Supertest sur l'application Express
  réelle (`createApp()`), sans lancer de serveur HTTP séparé.
- **Test E2E** (`e2e/task-creation.spec.js`, Playwright) : simule un parcours
  utilisateur réel dans un navigateur — création d'une tâche via le formulaire,
  vérification qu'elle apparaît dans la liste, marquage "terminée" avec mise à jour
  visuelle, et tentative de création invalide sans effet sur la liste affichée.
- **Ce qui est couvert** : validation métier (titre, priorité), détection du retard,
  CRUD partiel (création, mise à jour, complétion), filtrage, codes HTTP, parcours
  utilisateur de bout en bout pour la création et la complétion.
- **Ce qui n'est pas couvert** : suppression de tâche (non implémentée), persistance
  réelle (base de données), authentification/autorisation (hors périmètre du sujet),
  accessibilité (non testée), performance/charge.

## 7. Tests unitaires réalisés

12 tests dans `tests/unit/taskService.test.js`, couvrant :

- cas nominal (création valide, priorité valide, mise à jour valide, comptage) ;
- cas limite (titre composé uniquement d'espaces, échéance future) ;
- cas d'erreur (titre vide, priorité invalide, id inconnu sur mise à jour).

## 8. Tests d'intégration réalisés

6 tests dans `tests/integration/tasks.api.test.js`, couvrant :

- cas nominal (`POST /api/tasks` → 201, `GET /api/tasks` liste les tâches créées,
  filtre `status=completed`, agrégat `late-count`) ;
- cas d'erreur (`POST` sans titre → 400 avec message d'erreur, `GET` sur id inconnu
  → 404 avec message d'erreur).

Chaque test vérifie à la fois le statut HTTP et la forme du corps de réponse JSON.

## 9. Test E2E réalisé

Outil : **Playwright** (`e2e/task-creation.spec.js`, 3 scénarios) :

1. Un utilisateur remplit le formulaire (titre + priorité), soumet, et voit la tâche
   apparaître dans la liste avec la bonne priorité affichée.
2. Un utilisateur clique sur "Marquer terminée" et voit le libellé barré (classe
   `completed`) et le bouton désactivé.
3. Une tentative de création avec un titre invalide (espaces uniquement), envoyée
   directement à l'API comme le ferait le client après une validation contournée, ne
   fait apparaître aucune tâche supplémentaire dans la liste.

Le test utilise exclusivement des sélecteurs robustes via `data-testid` (jamais de
sélecteur basé sur une classe CSS ou un texte fragile), et `playwright.config.js` démarre
automatiquement le serveur Express avant les tests (`webServer`).

## 10. Pipeline CI/CD

- **Emplacement** : `.github/workflows/ci.yml`.
- **Déclenchement** : à chaque `push` sur `main` et à chaque `pull_request` ciblant
  `main`.
- **Commandes exécutées** : `npm ci` (installation reproductible), `npm run test:unit`,
  `npm run test:integration`, `npx playwright install --with-deps chromium`,
  `npm run e2e`.
- **Tests lancés** : l'intégralité des tests unitaires, d'intégration et E2E du dépôt.
- **En cas d'échec** : le job s'arrête à la première commande en échec (comportement par
  défaut de GitHub Actions), le workflow est marqué rouge, et le rapport Playwright est
  tout de même téléversé comme artefact (`if: always()`) pour investigation.
- **Limites actuelles** : un seul job (pas de matrice de versions Node), pas de
  déploiement (CD au sens strict absent, seul le "CI" est couvert), pas de cache
  navigateur Playwright entre les runs (téléchargement à chaque exécution).

## 11. Utilisation de l'IA générative

- **Outil utilisé** : Claude (Anthropic), via l'assistant Claude Code, en session
  interactive avec l'étudiant.
- **Prompts utilisés** : lecture du sujet PDF fourni par l'étudiant, puis instructions
  de haut niveau ("construire le mini-projet en respectant le sujet", choix du thème et
  de la stack validés explicitement par l'étudiant via question posée en amont).
- **Ce qui a été conservé** : la structure du projet (séparation domain/routes/app),
  l'ensemble des tests unitaires, d'intégration et E2E générés, la pipeline CI, ainsi que
  la rédaction de ce rapport.
- **Ce qui a été modifié** : la configuration Vitest a dû être ajustée après une première
  exécution (le dossier `e2e/` était initialement scanné par Vitest en plus de
  Playwright, provoquant un conflit — correction via `vitest.config.js` avec
  `exclude: ["e2e/**"]`).
- **Ce qui a été refusé/évité** : reprendre un thème identique au TP e-commerce (exclu
  par la consigne), ajouter des fonctionnalités hors périmètre (authentification,
  suppression, persistance en base) qui auraient complexifié le projet sans bénéfice
  pour l'évaluation demandée.
- **Limites observées** : l'IA ne peut pas se substituer à l'exécution réelle des tests
  ni garantir leur pertinence sans vérification humaine ; chaque suite de tests a donc
  été effectivement exécutée (voir `test-execution-proof.txt`) plutôt que supposée
  fonctionnelle.
- L'étudiant reste responsable du code et des tests rendus.

## 12. Limites actuelles

- Stockage strictement en mémoire (`Map`) : aucune persistance entre redémarrages, pas
  adapté à un usage multi-instance.
- Pas de suppression de tâche (fonctionnalité non demandée par le sujet mais absente).
- Pas d'authentification : toutes les tâches sont partagées, sans notion d'utilisateur.
- Le test E2E "titre invalide" contourne volontairement l'attribut HTML `required` du
  formulaire pour vérifier le comportement serveur ; un test complémentaire sur la
  validation HTML native pourrait être ajouté.
- Pas de couverture de code mesurée (pas d'outil de coverage configuré).

## 13. Améliorations possibles

- Ajouter la suppression de tâche avec ses propres tests (unitaire + intégration).
- Introduire une persistance réelle (SQLite ou fichier JSON) avec un test d'intégration
  dédié incluant un reset de données entre chaque test.
- Ajouter un rapport de couverture de tests (`vitest --coverage`) et l'exposer dans la CI.
- Ajouter un deuxième test E2E couvrant le filtrage par statut dans l'interface.
- Ajouter une étape de build/lint dans la pipeline CI/CD.
