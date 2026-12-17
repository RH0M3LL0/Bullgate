import { NextResponse, type NextRequest } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";

const AUTH_PAGES = ["/login", "/signup", "/forgot-password"]; // signed-in users are sent home
const PUBLIC_PAGES = [...AUTH_PAGES, "/", "/reset-password"]; // "/" shows the landing page to signed-out visitors // /reset-password needs the recovery session, so it stays open

/**
 * 1) Refreshes the Supabase user session cookies.
 * 2) Sends signed-out visitors to /login and signed-in users away from the auth pages.
 * 3) Gates /admin/* on the presence of the admin cookie (real validation is server-side).
 */
export async function middleware(req: NextRequest) {
  let res = NextResponse.next({ request: req });

  const sb = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => req.cookies.getAll(),
        setAll: (list: { name: string; value: string; options: CookieOptions }[]) => {
          list.forEach(({ name, value }) => req.cookies.set(name, value));
          res = NextResponse.next({ request: req });
          list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
        },
      },
    }
  );
  const { data } = await sb.auth.getUser();
  const user = data.user;
  const { pathname } = req.nextUrl;

  const redirect = (to: string) => {
    const r = NextResponse.redirect(new URL(to, req.url));
    res.cookies.getAll().forEach((c) => r.cookies.set(c)); // keep refreshed session cookies
    return r;
  };

  if (pathname.startsWith("/admin")) {
    if (!pathname.startsWith("/admin/login") && !req.cookies.get("swapx_admin")) return redirect("/admin/login");
    return res;
  }
  if (pathname.startsWith("/api") || pathname.startsWith("/auth/")) return res;

  if (!user && !PUBLIC_PAGES.includes(pathname)) return redirect("/login");
  if (user && AUTH_PAGES.includes(pathname)) return redirect("/");
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icons/|brand/|img/|manifest.webmanifest).*)"],
};
