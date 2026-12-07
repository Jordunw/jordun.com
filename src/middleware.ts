import { NextResponse, type NextRequest } from "next/server";
import { THEME_COOKIE, THEME_COOKIE_MAX_AGE, THEMES } from "@/themes/themes";

// A link can pick the theme: jordun.com/?theme=penguin saves it in the cookie, as the theme picker does, and goes on
// to the plain home page (anything else in the link is dropped). An unknown theme saves nothing.
export function middleware(req: NextRequest) {
  const theme = req.nextUrl.searchParams.get("theme");
  const res = NextResponse.redirect(new URL("/", req.url));
  if (theme && Object.hasOwn(THEMES, theme)) {
    res.cookies.set(THEME_COOKIE, theme, { path: "/", maxAge: THEME_COOKIE_MAX_AGE, sameSite: "lax" });
  }
  return res;
}

// only the home page with a theme in its link; everything else never reaches the middleware
export const config = {
  matcher: [{ source: "/", has: [{ type: "query", key: "theme" }] }],
};
