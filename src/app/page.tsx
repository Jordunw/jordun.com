import { cookies } from "next/headers";
import { content } from "@/content";
import ThemeRoot from "@/themes/ThemeRoot";
import { THEME_COOKIE, resolveTheme } from "@/themes/themes";

// The theme comes from a cookie, read here on the server, so the first paint is already the visitor's theme.
// A choice kept in localStorage could only be read in the browser, after the default theme had shown.
// Reading the cookie makes this page render per request rather than once at build.
export default async function Home() {
  const theme = resolveTheme((await cookies()).get(THEME_COOKIE)?.value);
  return <ThemeRoot theme={theme} content={content} />;
}
