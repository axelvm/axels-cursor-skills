# Outils externes

À lire seulement après la réponse sur les outils, et seulement une fois le
sous-agent du squelette terminé. Ne pas installer un outil non choisi.
« Aucun » : ne rien ajouter, passer au build puis à Vercel.

Ne pas afficher de secret. Ne pas envoyer de vrai e-mail, SMS ou paiement
pendant le scaffold.

## Stripe

1. Lis la skill `stripe-implementation-planner`, puis `stripe-best-practices`.
2. Découvre le namespace MCP `plugin-stripe-stripe` (`GetDynamicTools`) et
   appelle ses outils avec le schéma lu. S’il demande une auth, `mcp_auth`,
   puis relis le namespace.
3. Utilise le MCP et la CLI Stripe pour le mode test / sandbox (produit,
   clé publiable). Pas de charge réelle.
4. Pose le client serveur dans `lib/stripe.ts`. Les prix et les pages de
   paiement ne citent que ce que le développeur a décrit.
5. Ajoute à `.env.example` les noms exigés par la skill (`STRIPE_SECRET_KEY`,
   `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET` s’il y a un
   webhook). Valeurs vides. Ne les crée pas dans Vercel : elles restent dans
   le compte-rendu.

## Better Auth

Pas de MCP Better Auth. Lis la skill `auth` (section Better Auth) et étends
`lib/auth.ts` selon les fournisseurs demandés.

Le squelette a déjà better-auth et le bouton Google, actif seulement si
`GOOGLE_CLIENT_ID` et `GOOGLE_CLIENT_SECRET` sont là. Sans cette coche, laisse
ce socle : pas d’e-mail / mot de passe.

Neon Auth (`plugin-neon-postgres-neon`) seulement si le développeur a dit
« Neon Auth ». Ne le substitue pas à better-auth.

## API de mailing ou de SMS

Le développeur nomme le fournisseur (Resend, Twilio, …). S’il ne le nomme pas,
redemande avant d’installer.

1. `GetDynamicTools` avec un motif sur le nom du fournisseur.
2. Namespace prêt : lis son schéma, authentifie-le si besoin, et utilise-le
   pour la config qu’il expose (domaine, clé de test). Pas d’envoi à un
   destinataire réel.
3. Aucun namespace : SDK officiel, variables vides dans `.env.example`, et
   une fonction dans `services/` (`sendTransactionalEmail`,
   `sendTransactionalSms`) qui échoue clairement si la clé manque.

Le plugin Gmail n’est pas une API transactionnelle. Ne pas le brancher à la
place d’un fournisseur de mailing.
