# Knowledge Learning

Plateforme e-learning / e-commerce de la société fictive **Knowledge** : les clients achètent un cursus complet ou une leçon, suivent les leçons en ligne, les valident et obtiennent une **certification Knowledge Learning** par thème.

| Partie | Technologies |
|---|---|
| Back-end (API REST) | Node.js 18+, Express 5, Sequelize (ORM), MySQL 8 |
| Front-end | Vue.js 3, Vue Router, Vite |
| Paiement | Stripe Checkout en **mode test** (sandbox) |
| Sécurité | bcrypt, JWT en cookie httpOnly, middleware CSRF `csrf-csrf`, helmet, rate limiting |
| Tests | Jest + Supertest (79 tests) |
| Documentation | JSDoc (`docs/code`) |

---

## 1. Prérequis

- **Node.js 18 ou plus** (`node -v`) et npm
- **MySQL 8** (ou MariaDB 10.6+) — *facultatif pour un essai rapide : voir le mode démo*
- Un compte **Stripe** gratuit pour les clés de test — *facultatif : sans clé, un simulateur de paiement est utilisé*
- Git

## 2. Installation

```bash
git clone https://github.com/<votre-compte>/knowledge-learning.git
cd knowledge-learning
npm run install:all          # installe backend/ et frontend/
cp backend/.env.example backend/.env
```

### Base de données MySQL (compte dédié)

L'application ne se connecte **jamais avec root** : elle utilise un compte `kl_app` qui n'a des droits que sur la base `knowledge_learning`.

```bash
# 1. Créer la base et le compte dédié (modifiez d'abord le mot de passe dans le fichier)
mysql -u root -p < database/create-database-and-user.sql

# 2. Reporter ce mot de passe dans backend/.env (DB_PASSWORD), puis :
cd backend
npm run db:sync      # crée les 10 tables (ou importez database/schema.sql)
npm run db:seed      # rôles, compte admin, client de démo, catalogue de la version bêta
```

### Paiement Stripe (mode test)

1. Créez un compte sur <https://dashboard.stripe.com> et restez en **mode test**.
2. Copiez la clé secrète `sk_test_...` dans `STRIPE_SECRET_KEY`.
3. Au paiement, utilisez la carte de test **4242 4242 4242 4242**, une date future et n'importe quel CVC.

*(Facultatif)* webhook en local : `stripe listen --forward-to localhost:3000/api/webhooks/stripe`, puis copiez le `whsec_...` dans `STRIPE_WEBHOOK_SECRET`.

### E-mails d'activation

- Sans configuration SMTP, le lien d'activation est **affiché dans la console du serveur**.
- Pour recevoir de vrais e-mails de test : créez une boîte gratuite sur [Mailtrap](https://mailtrap.io) ou [Ethereal](https://ethereal.email) et remplissez `SMTP_*` dans `.env`.

## 3. Lancement

### Développement (2 terminaux)

```bash
cd backend && npm run dev       # API sur http://localhost:3000
cd frontend && npm run dev      # site sur http://localhost:5173 (proxy /api vers l'API)
```

### Production (un seul serveur)

```bash
npm run build                    # construit le front dans frontend/dist
# dans backend/.env : NODE_ENV=production, APP_URL=https://votre-domaine, secrets longs et aléatoires
npm start                        # Express sert l'API ET le site
```

### Mode démo sans MySQL

```bash
npm run demo     # SQLite local + simulateur de paiement, site sur http://localhost:3000
```

Dans ce cas, mettez `APP_URL=http://localhost:3000` dans `backend/.env`.

### Comptes disponibles après le seed

| Rôle | E-mail | Mot de passe |
|---|---|---|
| Administrateur | `admin@knowledge-learning.test` | `Admin!2026secure` |
| Client (activé) | `client@knowledge-learning.test` | `Client!2026secure` |

## 4. Tests et documentation

```bash
cd backend
npm test                 # 79 tests unitaires et d'intégration (SQLite en mémoire, aucune config requise)
npx jest --coverage      # avec le taux de couverture
npm run docs             # régénère la documentation JSDoc dans docs/code
```

## 5. Organisation du projet (architecture MVC 3-tiers)

```
backend/src/
├── config/          configuration (.env) et connexion Sequelize
├── models/          MODÈLE : définition des 10 tables
├── repositories/    ACCÈS AUX DONNÉES (DAO) : seules classes qui interrogent la base
├── services/        LOGIQUE MÉTIER : inscription, achat, validation, certification...
│   └── payment/     Stripe (mode test) et simulateur, même interface
├── controllers/     CONTRÔLEURS : lisent la requête HTTP, appellent un service, répondent
├── routes/          URL + middlewares de sécurité
├── middlewares/     authentification, rôles, CSRF, erreurs
├── validators/      règles des mots de passe et des champs
├── database/        seed (catalogue) et synchronisation
├── container.js     injection de dépendances (assemble toutes les couches)
└── app.js / server.js
backend/tests/       tests unitaires (validators, repositories, services) et intégration (API)
frontend/src/        VUE : pages Vue.js (catalogue, cursus, leçon, paiement, certifications, back-office)
database/            scripts SQL (compte dédié, schéma physique)
docs/                modèle physique de données (PNG/PDF) et documentation du code
```

## 6. Principales routes de l'API

| Méthode | URL | Accès | Rôle |
|---|---|---|---|
| GET | `/api/csrf-token` | public | jeton CSRF à envoyer dans `X-CSRF-Token` |
| POST | `/api/auth/register` | public | créer un compte (rôle client, inactif) |
| POST | `/api/auth/activate` | public | activer le compte avec le jeton reçu par e-mail |
| POST | `/api/auth/login` / `logout` | public | connexion / déconnexion |
| GET | `/api/themes` | public | catalogue complet |
| GET | `/api/courses/:id` | public | un cursus et ses leçons |
| GET | `/api/lessons/:id` | acheteur | contenu d'une leçon |
| POST | `/api/orders/checkout` | client activé | démarre un achat (`{type: "course"\|"lesson", id}`) |
| POST | `/api/orders/confirm` | client | vérifie le paiement et débloque les leçons |
| POST | `/api/lessons/:id/validate` | acheteur | valide une leçon (+ cursus / certification) |
| GET | `/api/me/certifications` | client | certifications et cursus validés |
| GET/PATCH/DELETE | `/api/admin/...` | admin | utilisateurs, contenus, achats |

## 7. Licence

Projet pédagogique — code commenté en anglais, documentation en français.
