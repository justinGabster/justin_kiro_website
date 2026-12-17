export const ADMIN_ACTIVITY_COOKIE = "portfolio_admin_last_activity";
export const ADMIN_INACTIVITY_SECONDS = 30 * 60;

export const adminActivityCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  // The timestamp itself determines inactivity. A long cookie lifetime lets the
  // proxy distinguish an expired admin session from its first request.
  maxAge: 60 * 60 * 24 * 365,
};

export function isAdminActivityExpired(
  value: string | undefined,
  now = Date.now(),
): boolean {
  if (!value) {
    return false;
  }

  const lastActivity = Number(value);

  return (
    !Number.isFinite(lastActivity) ||
    lastActivity <= 0 ||
    now - lastActivity > ADMIN_INACTIVITY_SECONDS * 1000
  );
}
