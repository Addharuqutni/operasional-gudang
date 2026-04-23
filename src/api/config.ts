export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL as string | undefined;

const fallbackEnv = import.meta.env.VITE_USE_MOCK_FALLBACK;

export const USE_MOCK_FALLBACK = fallbackEnv === undefined ? false : fallbackEnv === "true";
