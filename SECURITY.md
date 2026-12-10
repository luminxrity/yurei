# YUREI — configuration de sécurité

## Variables d'environnement à définir en production

- `JWT_SECRET` : secret aléatoire d'au moins 32 octets. Ne jamais le committer.
- `CORS_ORIGINS` : liste séparée par des virgules des origines exactes du frontend, sans chemin ni slash final. Exemple : `https://boutique.example,https://www.boutique.example`.
- `MONGO_URL` et `DB_NAME` : connexion MongoDB et base de données.
- `STRIPE_SECRET_KEY` : clé secrète Stripe.
- `STRIPE_WEBHOOK_SECRET` : secret de signature du webhook Stripe.
- `ADMIN_EMAIL` et `ADMIN_PASSWORD` : identifiants initiaux du compte administrateur.

En développement local, l'API autorise par défaut `http://localhost:3000` et `http://127.0.0.1:3000`. En production, configure impérativement `CORS_ORIGINS` avec le ou les domaines réels du frontend ; ne réactive pas une règle générique.

## Authentification

- Les nouveaux mots de passe doivent contenir au moins 10 caractères et tenir dans la limite de 72 octets UTF-8 imposée par bcrypt.
- Les jetons JWT utilisent HS256 et le serveur refuse de démarrer si `JWT_SECRET` fait moins de 32 octets.
- Les cookies de session sont `HttpOnly`, `Secure` et `SameSite=None` pour permettre le fonctionnement cross-origin avec les origines CORS explicitement autorisées.
- Les tentatives de connexion sont limitées par identifiant IP/email.

## Paiements

- Conserver la clé Stripe secrète uniquement côté backend.
- Configurer le webhook Stripe avec `STRIPE_WEBHOOK_SECRET`.
- Ne jamais considérer une redirection de retour du navigateur comme une preuve de paiement : le backend vérifie l'état de la session Stripe et traite les événements signés.

## Déploiement

Après avoir configuré les variables ci-dessus, lancer les tests backend et le build frontend avant de déployer. Les comptes existants conservent leurs mots de passe ; la nouvelle règle de longueur s'applique aux inscriptions.
