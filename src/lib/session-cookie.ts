export function sessionCookieOptions(isProd: boolean, maxAge: number) {
  return {
    path: "/",
    maxAge,
    sameSite: "lax" as const,
    secure: isProd,
    httpOnly: true,
  };
}
