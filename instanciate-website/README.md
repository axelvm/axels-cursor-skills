# instanciate-website

Instancie un projet Next.js sur GitHub et Vercel, avec la même architecture que Labo-galerie, une base Neon Postgres et un Blob store.

- Skill : `skills/instanciate-website/`
- Commande : `/instanciate-website`
- Le site est créé dans `~/dev/<slug>`, jamais dans ce dépôt de skills.

Après `./scripts/install.sh` à la racine du dépôt, la skill est aussi disponible via `~/.cursor/skills/instanciate-website`.

La skill pose **une question à la fois** via `AskQuestion` (boutons), en français, puis attend le clic. Dès que le nom est connu, un sous-agent crée le squelette et le dépôt GitHub pendant les questions suivantes. Stripe, Better Auth (au-delà du bouton Google), le mailing et le SMS attendent la quatrième réponse, avant Vercel, Neon et Blob.

Il reste ensuite au développeur à créer les variables d’environnement encore absentes (base de données, Google, et celles des outils choisis).

## Questions

Toutes les questions passent par des boutons `AskQuestion` (l’option « Autre » sert au texte libre). Ne pas inventer à la place du développeur. Dépôt **privé** et dossier `~/dev/<slug>` si rien d’autre n’est dit. Slug : minuscules, chiffres, tirets.

### 1. Nom

Sert au dépôt GitHub, au projet Vercel et au dossier local.

> Quel est le nom du projet (dépôt GitHub et projet Vercel) ? Le dépôt sera privé, dans `~/dev/<slug>`, sauf si tu indiques public, une organisation GitHub, ou un autre dossier vide.

À répondre : le nom. En option dans la même réponse : public, organisation, chemin d’un dossier vide.

Dès la réponse, le sous-agent peut créer le dossier, le squelette Next.js, le commit et le dépôt GitHub. La page d’accueil métier attend la description.

### 2. Description

Sert aux textes réels de la page d’accueil (titre, meta description, hero, deux ou trois sections). Pas de lorem, pas de prix, témoignages ou mentions légales inventés.

> Décris le site en quelques phrases : à qui il s’adresse, ce qu’il fait, et ce que la page d’accueil doit dire. Dans quelle langue ?

À répondre : le propos du site et la langue. Le sous-agent écrit `app/page.tsx` pendant la question suivante.

### 3. Style

Sert aux tokens CSS (`--background`, `--foreground`, `--accent`) et aux fontes.

> Quel style pour la page : des couleurs précises, une ambiance, ou des URLs de sites dont tu veux le rythme (pas une copie) ?

À répondre : une des trois formes.

- Couleurs données : ces valeurs, en variables.
- Ambiance : une palette et une paire de fontes, annoncées dans le compte-rendu.
- URLs : ouvrir chaque page, retenir rythme, contraste, typographie. Ne pas copier le markup, le logo, ni les textes.

Le sous-agent applique `styles/globals.css` pendant la question suivante. Pas de thème Labo-galerie par défaut.

### 4. Outils externes

Sert à choisir les SDK et les MCP **avant** de les installer et **avant** Vercel, Neon et Blob. Le socle (Next.js, better-auth avec Google conditionnel, Neon, Blob) est déjà prévu. Cette question ajoute ou précise le reste.

> Quels outils externes brancher (plusieurs possibles, ou aucun) ? Stripe ; Better Auth au-delà du bouton Google ; une API de mailing (nomme le fournisseur) ; une API de SMS (nomme le fournisseur).

À répondre : zéro, un ou plusieurs. Pour le mail et le SMS, le fournisseur est obligatoire (Resend, Twilio, etc.). Sans fournisseur, la skill redemande.

| Choix | Suite |
| --- | --- |
| Stripe | Skills `stripe-implementation-planner` et `stripe-best-practices`, MCP `plugin-stripe-stripe`, mode test. Pas de paiement réel. |
| Better Auth | Skill `auth`. Pas de MCP Better Auth. Étend `lib/auth.ts`. Neon Auth seulement si c’est demandé sous ce nom. |
| Mailing / SMS | MCP du fournisseur nommé, s’il existe. Sinon SDK officiel et variables vides. Le plugin Gmail ne remplace pas une API transactionnelle. |
| Aucun | Squelette inchangé : Google si les variables sont là, pas d’e-mail / mot de passe, pas de Resend. |

Le sous-agent du dépôt ne fait pas cette étape. L’agent principal l’attend, puis appelle les MCP.
