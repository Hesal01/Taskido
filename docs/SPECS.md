# DOCUMENT FONDATEUR
## Taskido — Générateur d'Exercices Scolaires avec IA

**Version 1.0 — Janvier 2026**

---

# 1. Vision & Problématique

## 1.1 Le problème identifié

Les parents et enseignants du primaire en Belgique rencontrent une difficulté récurrente : **trouver des exercices variés, adaptés au niveau de l'enfant, et motivants.**

- Les ressources en ligne sont souvent génériques et ennuyeuses
- Peu de solutions sont alignées sur le programme belge
- Les fiches imprimables existantes sont de mauvaise qualité visuelle
- Manque de personnalisation (thème, prénom de l'enfant)
- Les corrigés sont souvent absents ou incorrects

## 1.2 La solution proposée

**Taskido** est une application web qui **génère des exercices scolaires personnalisés grâce à l'IA**, avec des fiches jolies et imprimables, incluant toujours un corrigé vérifié.

## 1.3 Proposition de valeur unique (USP)

| USP | Description |
|-----|-------------|
| **Thématisation des exercices** | L'enfant choisit un univers (dinosaures, espace, pirates...) et tous les énoncés s'adaptent |
| **Personnalisation au prénom** | "Lucas a 5 pommes..." capte l'attention de l'enfant |
| **Focus Belgique** | Aligné sur le programme de la Fédération Wallonie-Bruxelles |
| **Double format** | PDF imprimable de qualité ET version web/mobile interactive |
| **Corrigé inclus et vérifié** | Fiche de réponses systématique |

---

# 2. Cible & Marché

## 2.1 Cibles principales

| Segment | Profil | Besoin principal | Comportement d'achat |
|---------|--------|------------------|----------------------|
| **Parents (B2C)** | Parents d'enfants en primaire (P1-P6) | Faire réviser leur enfant de manière ludique | Décision rapide, émotionnelle, sensible au prix |
| **Enseignants (B2B)** | Instituteurs primaire | Gagner du temps sur la création d'exercices | Décision rationnelle, budget limité |
| **Écoles de devoirs** | Structures d'accompagnement scolaire | Ressources variées pour groupes hétérogènes | Licence annuelle, décision collective |
| **Écoles (B2B)** | Établissements scolaires | Outil commun pour tous les enseignants | Cycle de vente long, plusieurs décideurs |

## 2.2 Périmètre géographique

- **Lancement** : Belgique francophone (Fédération Wallonie-Bruxelles)
- **Extension possible** : France, Suisse romande, Québec
- **Langue** : Français

## 2.3 Taille du marché

En Belgique francophone : environ **300 000 élèves en primaire**, ~1 800 écoles primaires, et autant de familles potentiellement intéressées par du soutien scolaire.

---

# 3. Analyse Concurrentielle

## 3.1 Principaux concurrents

| Concurrent | Forces | Faiblesses | Prix |
|------------|--------|------------|------|
| **EduquIA** (France) | IA Mistral, freemium, multi-outils | Limité à 3/jour gratuit, pas adapté Belgique | 9,99€/mois |
| **Khan Academy** | 100% gratuit, suivi progression, vidéos | Interface peu ludique, erreurs IA calcul | Gratuit |
| **Wiloki** | Gamification poussée, IA adaptative | Payant, pas de fiches imprimables | 25€/an - 10€/mois |
| **Mathia** | Validé scientifiquement, mode dyslexie | Maths uniquement, France seulement | Gratuit écoles publiques FR |
| **iTooch** | Contenu complet, gratuit | iOS uniquement | 3-5€/matière |
| **Sites PDF gratuits** | Gratuit, SEO fort, prêt à imprimer | Pas personnalisable, pas d'IA | Gratuit |

## 3.2 Opportunités identifiées (retours utilisateurs)

1. **Manque de personnalisation fun** — Les exercices existants sont génériques et ennuyeux
2. **Fiches PDF de mauvaise qualité** — Design moche, pas adapté à l'impression
3. **Pas adapté au programme belge** — Tout est calé sur la France
4. **Erreurs de l'IA** — Même les gros acteurs font des erreurs de calcul
5. **Trop d'écrans** — Les parents veulent du papier pour les devoirs
6. **Corrigés incorrects ou absents** — Frustration majeure
7. **Freemium trop restrictif** — 3 fiches/semaine insuffisant pour tester

## 3.3 Avantages concurrentiels de Taskido

- Seule solution avec thématisation complète des exercices
- Focus unique sur le programme belge
- Fiches visuellement soignées, prêtes à imprimer
- Validation des exercices générés (fiabilité)
- Format hybride : imprimable + interactif

---

# 4. Fonctionnalités Produit

## 4.1 MVP (Minimum Viable Product)

*Objectif : valider l'intérêt du marché le plus rapidement possible*

| Fonctionnalité | Description |
|----------------|-------------|
| Choix du niveau | P1, P2, P3, P4, P5, P6 (système belge) |
| Choix de la matière | Mathématiques, Français |
| Choix du type d'exercice | Calculs, problèmes, géométrie / Conjugaison, orthographe, compréhension |
| Thème de la fiche | Liste prédéfinie : animaux, espace, sport, pirates, dinosaures, etc. |
| Prénom de l'enfant | Intégré dans tous les énoncés |
| Génération PDF | Fiche propre, colorée, imprimable + corrigé séparé |

## 4.2 Version 1.1 (Mois 1-2)

| Fonctionnalité | Description |
|----------------|-------------|
| Mode passion personnalisée | L'utilisateur entre un centre d'intérêt libre ("tracteurs", "licornes") |
| Choix du format | QCM, exercices à trous, réponse libre |
| Niveau de difficulté | Facile, Moyen, Difficile + mode progressif |
| Style visuel | Coloré & fun vs Sobre & épuré |
| Version web interactive | Faire les exercices en ligne (pas que PDF) |
| Timer suggéré | "Cette fiche devrait prendre ~15 minutes" |

## 4.3 Versions futures

| Fonctionnalité | Description | Priorité |
|----------------|-------------|----------|
| Mode révision erreurs | Régénérer une fiche ciblant les compétences échouées | Haute |
| Fiche mixte | Calcul + français + problème sur une seule page | Haute |
| Gamification | Badges, points, système de série (3 justes = bravo) | Moyenne |
| Mode parent vs enfant | Deux fiches identiques, on compare les scores | Moyenne |
| Défi du jour | Une énigme quotidienne partageable | Moyenne |
| Communauté de partage | Les profs partagent leurs "recettes" d'exercices | Moyenne |
| Tableau de bord enseignant | Suivi de progression des élèves | Basse |
| Mode dyslexie | Police adaptée (OpenDyslexic) | Basse |
| Coloriage intégré | Zone à colorier si tout juste (P1-P2) | Basse |

---

# 5. Modèle Économique

## 5.1 Modèle : Freemium + Licences

Un modèle hybride combinant **freemium pour les particuliers** et **licences annuelles pour les structures**.

### Offre Gratuite

- 5 fiches par mois
- Thèmes de base (animaux, sport, espace)
- Watermark discret "Généré par Taskido" (pub gratuite)

### Grille tarifaire

| Cible | Formule | Prix | Inclus |
|-------|---------|------|--------|
| Parents occasionnels | Freemium | Gratuit | 5 fiches/mois, thèmes de base |
| Parents engagés | Premium mensuel | 7€/mois | Illimité, tous thèmes, sans watermark |
| Parents engagés | Premium annuel | 60€/an (5€/mois) | Idem + early access nouveautés |
| Enseignants | Abo annuel éducation | 40€/an | Tarif réduit, prescripteur |
| Écoles de devoirs | Licence structure | 150-300€/an | Multi-utilisateurs, tableau de bord |
| Écoles | Licence établissement | 200-500€/an | Tous les enseignants, co-branding possible |

## 5.2 Projections Année 1 (hypothèse prudente)

| Source de revenus | Volume estimé | Prix unitaire | Revenu annuel |
|-------------------|---------------|---------------|---------------|
| Parents premium | 100 abonnés | 60€/an | 6 000€ |
| Enseignants | 50 abonnés | 40€/an | 2 000€ |
| Écoles/structures | 5 licences | 300€/an | 1 500€ |
| **TOTAL** | | | **~10 000€** |

*Note : Ce n'est pas un salaire, mais valide le modèle. Année 2 avec SEO et bouche-à-oreille → x3 à x5 réaliste.*

---

# 6. Plan Marketing

## 6.1 Phase 1 — Lancement (Mois 1-2)

- **Landing page + liste d'attente** — Pitch clair, visuels de fiches, collecte d'emails. Objectif : 200-500 inscrits
- **Groupes Facebook belges** — "Parents d'élèves Bruxelles", "Instits primaire Belgique". Approche naturelle, pas de spam
- **Bêta-testeurs** — 5-10 enseignants pour feedback et ambassadeurs

## 6.2 Phase 2 — Traction (Mois 3-6)

- **SEO de contenu** — Blog : "Exercices de calcul P3 à imprimer", "Tables de multiplication"... Trafic organique gratuit
- **Réseaux sociaux** — TikTok/Instagram : vidéos "je génère une fiche en 30 secondes sur les dinosaures". Très partageable
- **Micro-influenceurs** — Comptes de parents/profs belges. Échange : accès premium contre post honnête
- **Parrainage** — "Parraine un ami → 1 mois gratuit pour vous deux"

## 6.3 Phase 3 — Scale (Mois 6+)

- **Démarchage écoles** — Email aux directions, démo gratuite, 1 mois de test offert
- **Presse locale** — "Une startup belge réinvente les devoirs grâce à l'IA"
- **Salons éducation** — Salon Éducation Charleroi, BETT Londres

## 6.4 Budget marketing initial

| Poste | Coût estimé |
|-------|-------------|
| Landing page | 0€ (fait maison) |
| Nom de domaine + hébergement | ~50€/an |
| Pubs Facebook test | 100-200€ |
| Outils email (Mailchimp) | Gratuit au début |
| **TOTAL** | **< 300€** |

---

# 7. Architecture Technique

## 7.1 Stack technologique

| Composant | Technologie | Justification |
|-----------|-------------|---------------|
| **Frontend** | Angular 17+ | Choix du développeur, framework robuste |
| **Backend / BaaS** | Firebase | Auth, Firestore, Functions, Hosting — tout-en-un |
| **Base de données** | Firestore | NoSQL, temps réel, scaling automatique |
| **Authentification** | Firebase Auth | Google, email/password, facile à implémenter |
| **Hébergement** | Firebase Hosting | CDN global, SSL automatique, déploiement simple |
| **Functions** | Cloud Functions | Logique serveur (appels API Claude, génération PDF) |
| **IA / LLM** | Claude (Anthropic) | Qualité de génération, API fiable |
| **Génération PDF** | jsPDF + html2canvas | Compatible Angular, rendu HTML → PDF |
| **Illustrations** | Banque d'images prédéfinie | Fiabilité, pas de coût IA image pour le MVP |
| **Paiements** | Stripe | Standard industrie, intégration Firebase |

## 7.2 Architecture simplifiée

```
┌─────────────────────────────────────────────────────────────┐
│                        FRONTEND                              │
│                   Angular 17+ (SPA)                          │
│         Hébergé sur Firebase Hosting                         │
└─────────────────────┬───────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────┐
│                     FIREBASE                                 │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐         │
│  │  Firestore  │  │    Auth     │  │  Storage    │         │
│  │  (données)  │  │ (connexion) │  │  (images)   │         │
│  └─────────────┘  └─────────────┘  └─────────────┘         │
│                                                              │
│  ┌─────────────────────────────────────────────┐            │
│  │           Cloud Functions                    │            │
│  │  • Appel API Claude (génération exercices)  │            │
│  │  • Génération PDF (si côté serveur)         │            │
│  │  • Webhooks Stripe                          │            │
│  └─────────────────────────────────────────────┘            │
└─────────────────────────────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────┐
│                   SERVICES EXTERNES                          │
│  ┌─────────────┐  ┌─────────────┐                           │
│  │   Claude    │  │   Stripe    │                           │
│  │    API      │  │ (paiements) │                           │
│  └─────────────┘  └─────────────┘                           │
└─────────────────────────────────────────────────────────────┘
```

## 7.3 Structure Firestore

```
users/
  {userId}/
    - email
    - displayName
    - plan: "free" | "premium" | "education" | "school"
    - ficheCount: number (compteur mensuel)
    - createdAt
    - stripeCustomerId

    children/
      {childId}/
        - name
        - level: "P1" | "P2" | ... | "P6"
        - themes: ["dinosaures", "espace"]

fiches/
  {ficheId}/
    - userId
    - childName
    - level
    - subject: "maths" | "francais"
    - exerciseType
    - theme
    - content: {} (exercices générés)
    - answers: {} (corrigé)
    - createdAt
    - pdfUrl (optionnel)

themes/
  {themeId}/
    - name
    - images: [] (URLs des illustrations)
    - keywords: [] (pour les prompts)
```

## 7.4 Génération PDF avec Angular

**Option recommandée : jsPDF + html2canvas**

```typescript
// Service de génération PDF
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

async generatePDF(element: HTMLElement, filename: string): Promise<void> {
  const canvas = await html2canvas(element, { scale: 2 });
  const imgData = canvas.toDataURL('image/png');

  const pdf = new jsPDF('p', 'mm', 'a4');
  const imgProps = pdf.getImageProperties(imgData);
  const pdfWidth = pdf.internal.pageSize.getWidth();
  const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;

  pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
  pdf.save(filename);
}
```

**Alternative : pdfmake** (plus de contrôle, moins dépendant du DOM)

## 7.5 Intégration Claude API

```typescript
// Cloud Function pour générer les exercices
import Anthropic from '@anthropic-ai/sdk';

export const generateExercises = functions.https.onCall(async (data, context) => {
  const { level, subject, exerciseType, theme, childName } = data;

  const anthropic = new Anthropic({
    apiKey: process.env.CLAUDE_API_KEY,
  });

  const prompt = buildPrompt(level, subject, exerciseType, theme, childName);

  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 2000,
    messages: [{ role: "user", content: prompt }]
  });

  return parseExercises(response.content);
});
```

## 7.6 Coûts d'infrastructure estimés

| Service | Coût estimé / mois | Notes |
|---------|-------------------|-------|
| Firebase (Spark → Blaze) | 0-25€ | Gratuit jusqu'à certains quotas |
| Claude API | 10-50€ | ~0.003$/1K tokens input, ~0.015$/1K output |
| Domaine | ~1€ | ~12€/an |
| **TOTAL MVP** | **~15-75€/mois** | Selon usage |

---

# 8. Roadmap de Développement

## 8.1 Sprint 0 — Setup (2-3 jours)

- [ ] Créer projet Angular (`ng new taskido`)
- [ ] Configurer Firebase (projet, Auth, Firestore, Hosting)
- [ ] Setup AngularFire
- [ ] Créer compte Anthropic + clé API
- [ ] Configurer environnements (dev/prod)
- [ ] Déployer "Hello World" sur Firebase Hosting

## 8.2 Sprint 1 — Auth & Structure (3-4 jours)

- [ ] Page d'inscription / connexion (Firebase Auth)
- [ ] Routing de base (home, dashboard, generator)
- [ ] Service utilisateur (profil, plan, compteur fiches)
- [ ] Guards pour routes protégées
- [ ] Layout principal (header, navigation)

## 8.3 Sprint 2 — Générateur MVP (5-7 jours)

- [ ] Formulaire de génération (niveau, matière, type, thème, prénom)
- [ ] Cloud Function pour appeler Claude
- [ ] Prompt engineering pour exercices de qualité
- [ ] Affichage des exercices générés
- [ ] Stockage en Firestore

## 8.4 Sprint 3 — PDF & Polish (3-4 jours)

- [ ] Composant de rendu "fiche" (design soigné)
- [ ] Génération PDF (jsPDF + html2canvas)
- [ ] Fiche de corrigé séparée
- [ ] Banque d'images par thème
- [ ] Historique des fiches générées

## 8.5 Sprint 4 — Freemium & Paiement (3-4 jours)

- [ ] Compteur de fiches mensuelles (reset automatique)
- [ ] Intégration Stripe (checkout, webhooks)
- [ ] Gestion des plans (free, premium)
- [ ] Page pricing
- [ ] Watermark sur fiches gratuites

## 8.6 Sprint 5 — Landing & Launch (2-3 jours)

- [ ] Landing page publique
- [ ] SEO de base (meta, sitemap)
- [ ] Analytics (Firebase Analytics ou Plausible)
- [ ] Tests finaux
- [ ] Déploiement production

**Durée totale estimée : 3-4 semaines** (temps plein)

---

# 9. Métriques de Succès

## 9.1 KPIs à suivre

| Métrique | Objectif Mois 3 | Objectif Mois 6 | Objectif An 1 |
|----------|-----------------|-----------------|---------------|
| Utilisateurs inscrits | 500 | 2 000 | 5 000 |
| Utilisateurs actifs mensuels | 200 | 800 | 2 000 |
| Taux de conversion freemium → premium | 5% | 8% | 10% |
| Fiches générées / mois | 1 000 | 5 000 | 15 000 |
| NPS (satisfaction) | > 30 | > 40 | > 50 |
| Revenus mensuels récurrents | 200€ | 500€ | 800€ |

---

# 10. Checklist de Lancement

## Avant la beta

- [ ] Domaine acheté (taskido.be ou taskido.app)
- [ ] SSL configuré (automatique avec Firebase)
- [ ] Mentions légales & politique de confidentialité
- [ ] RGPD : consentement cookies, suppression compte
- [ ] Conditions générales d'utilisation
- [ ] Page contact / support

## Pour le lancement public

- [ ] 5-10 bêta-testeurs ont validé le produit
- [ ] Bugs critiques corrigés
- [ ] Landing page optimisée
- [ ] Comptes réseaux sociaux créés
- [ ] Premier article de blog SEO
- [ ] Email de lancement prêt

---

*Document de référence pour le développement de Taskido*

*Dernière mise à jour : Janvier 2026*
