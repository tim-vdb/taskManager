# Gestionnaire de tâches — mini-projet QA & TDD

Mini-projet individuel réalisé dans le cadre de l'évaluation "Qualité logicielle & tests"
(TDD, tests unitaires, tests d'intégration, test E2E, CI/CD, rapport QA).

Thème choisi : **Gestionnaire de tâches**.

## Stack

- Backend : Node.js + Express
- Tests unitaires / intégration : Vitest + Supertest
- Test E2E : Playwright
- CI/CD : GitHub Actions
- Frontend : HTML/CSS/JS simple (aucun framework), servi statiquement par Express

## Fonctionnalités

- Créer une tâche (titre, description, priorité, date d'échéance)
- Refuser une tâche sans titre ou avec une priorité invalide
- Modifier une tâche existante
- Marquer une tâche comme terminée
- Lister / filtrer les tâches par statut (terminée / en attente) et par priorité
- Détecter automatiquement les tâches "en retard" (date d'échéance dépassée et non terminées)
- Compter le nombre de tâches en retard

## Règles métier principales

- Une tâche sans titre (ou avec un titre vide/espaces) est invalide.
- Une priorité doit appartenir à `low`, `medium`, `high`.
- Une tâche dont la date d'échéance est dans le passé est "en retard", sauf si elle est terminée.
- Une tâche terminée n'est jamais comptée comme en retard, même si sa date est dépassée.

## Structure du projet

```
src/
  domain/
    taskService.js     logique métier (testée indépendamment de l'API)
    errors.js           erreurs métier (ValidationError, NotFoundError)
  routes/
    tasks.js            routes Express + gestion des erreurs HTTP
  app.js                 assemblage de l'application Express (utilisé par les tests)
  server.js              point d'entrée qui démarre le serveur HTTP
public/
  index.html, app.js, styles.css   frontend simple consommant l'API
tests/
  unit/                  tests unitaires (Vitest) sur taskService
  integration/           tests d'intégration (Supertest) sur l'API
e2e/
  task-creation.spec.js  test end-to-end (Playwright)
.github/workflows/ci.yml pipeline CI/CD
QA_REPORT.md             rapport qualité (démarche TDD, stratégie de tests, risques...)
test-execution-proof.txt preuve d'exécution des tests (capture terminal)
```

## Installation

```bash
npm install
```

## Lancer l'application

```bash
npm run dev
```

L'application est accessible sur http://localhost:3000.

## Lancer les tests

```bash
# Tous les tests unitaires + intégration
npm test

# Seulement les tests unitaires
npm run test:unit

# Seulement les tests d'intégration
npm run test:integration

# Test E2E (installe le navigateur si besoin, puis lance Playwright)
npm run e2e:install
npm run e2e
```

Le test E2E démarre automatiquement le serveur (voir `playwright.config.js`), aucune
étape manuelle n'est requise avant `npm run e2e`.

## CI/CD

La pipeline GitHub Actions (`.github/workflows/ci.yml`) se déclenche sur chaque push et
pull request vers `main` : installation des dépendances, tests unitaires, tests
d'intégration, puis test E2E Playwright. Voir `QA_REPORT.md` pour le détail.

## Rapport QA

Voir [QA_REPORT.md](./QA_REPORT.md) pour la stratégie de tests, la démarche TDD documentée
(3+ cycles), les risques qualité identifiés et l'utilisation de l'IA générative.
