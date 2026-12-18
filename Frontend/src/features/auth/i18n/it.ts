/** ⚠ Machine-drafted Italian — needs native-speaker review before release. */
/** Italian copy reviewed against en-US source (AI localization review 2026-12-04, sources: docs/i18n/glossary-it.md); human native sign-off pending. */
import type { AuthText } from "./en-US";

const text: AuthText = {
    login: {
        title: "Accedi a {app}",
        /** Art-panel headline + tagline shown on the prerender/hydration pass. The rotating, theme-matched pool lives in `./headlines/` and is loaded lazily after hydration (`useLoginArtPair`). Equals pair [0] of the pool. */
        welcome: { headline: "Cattura la brezza.", tagline: "Il tuo spazio di lavoro, calmo e pronto quando lo sei tu" },
        username: { label: "Nome utente", placeholder: "Nome utente o ID utente", required: "Il nome utente è obbligatorio" },
        password: { label: "Password", placeholder: "Password", required: "La password è obbligatoria" },
        rateLimit: { title: "Troppi tentativi di accesso", body: "Attendi {time} prima di riprovare." },
        integrityTitle: "Rilevato un problema con l'account",
        submit: { idle: "Accedi", busy: "Accesso in corso…", lockedOut: "Accesso bloccato: {time}" },
    },
    logout: { signingOut: "Disconnessione in corso…" },
    hook: {
        passwordChangeRequired: "Cambia la password prima di continuare.",
        loginSuccess: "Ti diamo il benvenuto!",
        loginFailed: "Non è stato possibile accedere. Riprova.",
        logoutSuccess: "Disconnessione completata",
    },
    changePassword: {
        title: "Cambia la password",
        temporarySubtitle: "Hai effettuato l'accesso con la password temporanea che ti abbiamo inviato per e-mail. Imposta una password personale per continuare{expirySuffix}.",
        temporaryExpirySuffix: ", tenendo presente che quella temporanea smetterà di funzionare il {expiresAt}",
        defaultSubtitle: "Stai usando una password predefinita temporanea. Imposta una password sicura per proteggere il tuo account.",
        standardSubtitle: "Crea una nuova password. Deve soddisfare tutti i requisiti indicati qui sotto.",
        currentPassword: "Password attuale",
        temporaryPasswordPlaceholder: "La tua password temporanea",
        currentPasswordPlaceholder: "Password attuale",
        newPassword: "Nuova password",
        newPasswordPlaceholder: "Scegli una password sicura",
        confirmNewPassword: "Conferma la nuova password",
        confirmPasswordPlaceholder: "Ripeti la nuova password",
        submit: "Cambia password",
        submitting: "Modifica della password in corso…",
        validation: {
            currentRequired: "La password attuale è obbligatoria.",
            newRequired: "La nuova password è obbligatoria.",
            confirmRequired: "Conferma la nuova password.",
            mismatch: "Le password non coincidono.",
            requirements: "Assicurati che la nuova password soddisfi tutti i requisiti.",
            mustDiffer: "La nuova password deve essere diversa da quella attuale.",
        },
        updated: "La password è stata aggiornata.",
        updateFailed: "Non è stato possibile cambiare la password.",
    },
};

export default text;
