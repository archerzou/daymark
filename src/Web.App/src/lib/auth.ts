import type { Session, Tokens } from "../types";

const SESSION_KEY = "daymark.session";

interface JwtPayload {
  sub?: string;
  email?: string;
  given_name?: string;
  family_name?: string;
}

function decodeToken(token: string): JwtPayload {
  try {
    const encoded = token.split(".")[1];
    const normalized = encoded.replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(
      atob(normalized)
        .split("")
        .map((character) => `%${character.charCodeAt(0).toString(16).padStart(2, "0")}`)
        .join(""),
    );
    return JSON.parse(json) as JwtPayload;
  } catch {
    return {};
  }
}

export function createSession(tokens: Tokens, profile?: { firstName?: string; lastName?: string }): Session {
  const claims = decodeToken(tokens.accessToken);
  const firstName = claims.given_name ?? profile?.firstName;
  const lastName = claims.family_name ?? profile?.lastName;
  if (!claims.sub || !firstName || !lastName) {
    throw new Error("The API returned an invalid access token.");
  }

  return {
    ...tokens,
    userId: claims.sub,
    email: claims.email ?? "you@example.com",
    firstName,
    lastName,
  };
}

export function loadSession(): Session | null {
  try {
    const value = localStorage.getItem(SESSION_KEY);
    if (!value) return null;
    const session = JSON.parse(value) as Session;
    return session.firstName && session.lastName ? session : null;
  } catch {
    return null;
  }
}

export function saveSession(session: Session): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearSession(): void {
  localStorage.removeItem(SESSION_KEY);
}
