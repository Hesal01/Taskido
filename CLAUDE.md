# Taskido - Guide de développement

Générateur d'exercices scolaires personnalisés avec IA pour le primaire belge.

## Documentation complète

Voir `docs/SPECS.md` pour le document fondateur complet (vision, marché, roadmap business).

## Stack technique

- **Frontend**: Angular 17+ (standalone components)
- **Backend**: Firebase (Auth, Firestore, Cloud Functions, Hosting)
- **IA**: Claude API (Anthropic)
- **PDF**: jsPDF + html2canvas
- **Paiements**: Stripe

## Structure du projet

```
src/
├── app/
│   ├── core/           # Services singleton (auth, user, api)
│   ├── shared/         # Components/pipes/directives réutilisables
│   ├── features/
│   │   ├── auth/       # Login, register
│   │   ├── dashboard/  # Accueil utilisateur
│   │   ├── generator/  # Formulaire de génération
│   │   ├── fiche/      # Affichage et PDF
│   │   └── pricing/    # Plans et paiement
│   └── app.routes.ts
├── environments/
functions/              # Cloud Functions Firebase
```

## Structure Firestore

```
users/{userId}
  - email, displayName, plan, ficheCount, createdAt, stripeCustomerId
  - children/{childId}: name, level, themes[]

fiches/{ficheId}
  - userId, childName, level, subject, exerciseType, theme
  - content, answers, createdAt, pdfUrl

themes/{themeId}
  - name, images[], keywords[]
```

## Niveaux scolaires (système belge)

P1, P2, P3, P4, P5, P6 (équivalent CP-CM2 en France)

## Matières MVP

- **Maths**: calculs, problèmes, géométrie
- **Français**: conjugaison, orthographe, compréhension

## Plans utilisateur

- `free`: 5 fiches/mois, thèmes de base, watermark
- `premium`: illimité, tous thèmes, sans watermark
- `education`: tarif enseignant
- `school`: licence établissement

## Conventions Angular

- Standalone components uniquement
- Signals pour la réactivité
- Injection avec `inject()`
- Routes lazy-loaded
- Préfixe `task-` pour les sélecteurs de composants

## Cloud Functions

Les appels à Claude API doivent passer par Cloud Functions (sécurité clé API).

```typescript
// Exemple d'appel
const result = await this.functions.httpsCallable('generateExercises')({
  level: 'P3',
  subject: 'maths',
  exerciseType: 'calculs',
  theme: 'dinosaures',
  childName: 'Lucas'
});
```

## Commandes utiles

```bash
ng serve                    # Dev server
ng build                    # Build prod
firebase deploy             # Deploy tout
firebase deploy --only hosting
firebase deploy --only functions
```
