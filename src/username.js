// Usernames double as the login name (<username>@gradevault.internal), so the
// same rule is used on sign-up, on change, and in the database function.
export const USERNAME_PATTERN = /^[a-z0-9_.]{3,30}$/;

export const normalizeUsername = (name) => (name || '').trim().toLowerCase();

// Returns an error message, or null when the (normalized) name is valid.
export const validateUsername = (name) =>
    USERNAME_PATTERN.test(normalizeUsername(name))
        ? null
        : 'Username must be 3-30 characters long and use only letters, numbers, "_" or ".".';
