/** ⚠ Machine-drafted Spanish — needs native-speaker review before release. */
/** Spanish copy reviewed against en-US source (AI localization review 2026-12-04, sources: docs/i18n/glossary-es.md); human native sign-off pending. */
import type { AuthText } from "./en-US";

const es: AuthText = {
    login: {
        title: "Inicia sesión en {app}",
        /** Art-panel headline + tagline shown on the prerender/hydration pass. The rotating, theme-matched pool lives in `./headlines/` and is loaded lazily after hydration (`useLoginArtPair`). Equals pair [0] of the pool. */
        welcome: { headline: "Atrapa la brisa.", tagline: "Tu espacio de trabajo, en calma y listo cuando tú lo estés" },
        username: { label: "Nombre de usuario", placeholder: "Nombre de usuario o ID de usuario", required: "El nombre de usuario es obligatorio" },
        password: { label: "Contraseña", placeholder: "Contraseña", required: "La contraseña es obligatoria" },
        rateLimit: { title: "Demasiados intentos de inicio de sesión", body: "Espera {time} antes de volver a intentarlo." },
        integrityTitle: "Se detectó un problema con la cuenta",
        submit: { idle: "Iniciar sesión", busy: "Iniciando sesión…", lockedOut: "Bloqueada — {time}" },
    },
    logout: { signingOut: "Cerrando sesión…" },
    hook: {
        passwordChangeRequired: "Cambia tu contraseña antes de continuar.",
        loginSuccess: "¡Te damos la bienvenida!",
        loginFailed: "No pudimos iniciar tu sesión. Inténtalo de nuevo.",
        logoutSuccess: "Sesión cerrada",
    },
    changePassword: {
        title: "Cambia tu contraseña",
        temporarySubtitle: "Iniciaste sesión con la contraseña temporal que te enviamos por correo. Crea tu propia contraseña para continuar{expirySuffix}.",
        temporaryExpirySuffix: " — la contraseña temporal dejará de funcionar el {expiresAt}",
        defaultSubtitle: "Estás usando una contraseña temporal predeterminada. Crea una contraseña segura para proteger tu cuenta.",
        standardSubtitle: "Crea una contraseña nueva. Debe cumplir todos los requisitos que se muestran abajo.",
        currentPassword: "Contraseña actual",
        temporaryPasswordPlaceholder: "Tu contraseña temporal",
        currentPasswordPlaceholder: "Contraseña actual",
        newPassword: "Contraseña nueva",
        newPasswordPlaceholder: "Elige una contraseña segura",
        confirmNewPassword: "Confirmar contraseña nueva",
        confirmPasswordPlaceholder: "Repite la contraseña nueva",
        submit: "Cambiar contraseña",
        submitting: "Cambiando contraseña…",
        validation: {
            currentRequired: "La contraseña actual es obligatoria.",
            newRequired: "La contraseña nueva es obligatoria.",
            confirmRequired: "Confirma tu contraseña nueva.",
            mismatch: "Las contraseñas no coinciden.",
            requirements: "Asegúrate de que tu contraseña nueva cumpla todos los requisitos.",
            mustDiffer: "La contraseña nueva debe ser distinta de la actual.",
        },
        updated: "Tu contraseña se actualizó.",
        updateFailed: "No se pudo cambiar la contraseña.",
    },
};

export default es;
