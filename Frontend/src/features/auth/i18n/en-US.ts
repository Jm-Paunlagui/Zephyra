/** Sign-in and sign-out UI text, source locale. Values are byte-identical to the former JSX literals. */
const text = {
    login: {
        title: "Sign in to {app}",
        /** Art-panel headline + tagline shown on the prerender/hydration pass. The rotating, theme-matched pool lives in `./headlines/` and is loaded lazily after hydration (`useLoginArtPair`). Equals pair [0] of the pool. */
        welcome: { headline: "Catch the breeze.", tagline: "Your workspace, calm and ready when you are" },
        username: { label: "Username", placeholder: "Username or user ID", required: "Username is required" },
        password: { label: "Password", placeholder: "Password", required: "Password is required" },
        rateLimit: { title: "Too many sign-in attempts", body: "Please wait {time} before trying again." },
        integrityTitle: "Account Issue Detected",
        submit: { idle: "Sign In", busy: "Signing In…", lockedOut: "Locked out — {time}" },
    },
    logout: { signingOut: "Signing out…" },
    hook: {
        passwordChangeRequired: "Please change your password before continuing.",
        loginSuccess: "Welcome!",
        loginFailed: "We couldn't sign you in. Please try again.",
        logoutSuccess: "Signed out",
    },
    changePassword: {
        title: "Change Your Password",
        temporarySubtitle: "You signed in with the temporary password we emailed you. Set your own password to continue{expirySuffix}.",
        temporaryExpirySuffix: " — the temporary one stops working on {expiresAt}",
        defaultSubtitle: "You are using a temporary default password. Please set a secure password to protect your account.",
        standardSubtitle: "Please create a new password. It must meet all the requirements shown below.",
        currentPassword: "Current Password",
        temporaryPasswordPlaceholder: "Your temporary password",
        currentPasswordPlaceholder: "Current password",
        newPassword: "New Password",
        newPasswordPlaceholder: "Choose a strong password",
        confirmNewPassword: "Confirm New Password",
        confirmPasswordPlaceholder: "Repeat new password",
        submit: "Change Password",
        submitting: "Changing Password…",
        validation: {
            currentRequired: "Current password is required.",
            newRequired: "New password is required.",
            confirmRequired: "Please confirm your new password.",
            mismatch: "Passwords do not match.",
            requirements: "Please ensure your new password meets all requirements.",
            mustDiffer: "New password must be different from your current password.",
        },
        updated: "Your password has been updated.",
        updateFailed: "Failed to change password.",
    },
};

export type AuthText = typeof text;
/** Localized fallback feedback emitted by the authentication hook. */
export type AuthHookText = typeof text.hook;
export default text;
