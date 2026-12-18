/** ⚠ Machine-drafted French — needs native-speaker review before release. */
/** French copy reviewed against en-US source (AI localization review 2026-12-04, sources: docs/i18n/glossary-fr.md); human native sign-off pending. */
import type { AuthText } from "./en-US";

const fr: AuthText = {
    login: {
        title: "Connectez-vous à {app}",
        /** Art-panel headline + tagline shown on the prerender/hydration pass. The rotating, theme-matched pool lives in `./headlines/` and is loaded lazily after hydration (`useLoginArtPair`). Equals pair [0] of the pool. */
        welcome: { headline: "Attrapez la brise.", tagline: "Votre espace de travail, calme et prêt quand vous l'êtes" },
        username: { label: "Nom d’utilisateur", placeholder: "Nom d’utilisateur ou identifiant", required: "Le nom d’utilisateur est obligatoire" },
        password: { label: "Mot de passe", placeholder: "Mot de passe", required: "Le mot de passe est obligatoire" },
        rateLimit: { title: "Trop de tentatives de connexion", body: "Veuillez patienter {time} avant de réessayer." },
        integrityTitle: "Problème de compte détecté",
        submit: { idle: "Se connecter", busy: "Connexion…", lockedOut: "Accès verrouillé — {time}" },
    },
    logout: { signingOut: "Déconnexion…" },
    hook: {
        passwordChangeRequired: "Veuillez modifier votre mot de passe avant de continuer.",
        loginSuccess: "Bienvenue !",
        loginFailed: "Impossible de vous connecter. Veuillez réessayer.",
        logoutSuccess: "Déconnexion effectuée",
    },
    changePassword: {
        title: "Modifier votre mot de passe",
        temporarySubtitle: "Vous vous êtes connecté avec le mot de passe temporaire que nous vous avons envoyé par e-mail. Définissez votre propre mot de passe pour continuer{expirySuffix}.",
        temporaryExpirySuffix: " — le mot de passe temporaire cessera de fonctionner le {expiresAt}",
        defaultSubtitle: "Vous utilisez un mot de passe temporaire par défaut. Veuillez définir un mot de passe sécurisé pour protéger votre compte.",
        standardSubtitle: "Veuillez créer un nouveau mot de passe. Il doit respecter toutes les exigences ci-dessous.",
        currentPassword: "Mot de passe actuel",
        temporaryPasswordPlaceholder: "Votre mot de passe temporaire",
        currentPasswordPlaceholder: "Mot de passe actuel",
        newPassword: "Nouveau mot de passe",
        newPasswordPlaceholder: "Choisissez un mot de passe robuste",
        confirmNewPassword: "Confirmer le nouveau mot de passe",
        confirmPasswordPlaceholder: "Ressaisissez le nouveau mot de passe",
        submit: "Modifier le mot de passe",
        submitting: "Modification du mot de passe…",
        validation: {
            currentRequired: "Le mot de passe actuel est obligatoire.",
            newRequired: "Le nouveau mot de passe est obligatoire.",
            confirmRequired: "Veuillez confirmer votre nouveau mot de passe.",
            mismatch: "Les mots de passe ne correspondent pas.",
            requirements: "Veuillez vérifier que votre nouveau mot de passe respecte toutes les exigences.",
            mustDiffer: "Le nouveau mot de passe doit être différent du mot de passe actuel.",
        },
        updated: "Votre mot de passe a été mis à jour.",
        updateFailed: "Échec de la modification du mot de passe.",
    },
};

export default fr;
