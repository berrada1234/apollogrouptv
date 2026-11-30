import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import { isValidReferralCode, REFERRAL_COOKIE } from "@/lib/referral";

const PROTECTED = ["/dashboard", "/admin", "/staff-verify"];
const NOINDEX = [...PROTECTED, "/sign-in", "/create-account", "/forgot-password", "/reset-password", "/verify-email"];

const matches = (path: string, prefixes: string[]) => prefixes.some((p) => path === p || path.startsWith(`${p}/`));

/**
 * Optimistic gate only: redirects visitors without a session cookie away from
 * private areas. Real authentication and role checks happen on the server in
 * every protected layout, page and action.
 */
export function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  // The homepage lives at /home/index so Next can cache its rendered HTML (see that page). Serve it at "/" only.
  if (pathname === "/") {
    const url = request.nextUrl.clone();
    url.pathname = "/home/index";
    return NextResponse.rewrite(url);
  }
  if (pathname === "/home" || pathname.startsWith("/home/")) {
    return new NextResponse("Not found", { status: 404, headers: { "X-Robots-Tag": "noindex" } });
  }

  if (matches(pathname, PROTECTED) && !getSessionCookie(request, { cookiePrefix: "agtv" })) {
    const url = new URL("/sign-in", request.url);
    // Keep the query (e.g. ?plan=elite) so a chosen pack survives the sign-in.
    url.searchParams.set("next", pathname + request.nextUrl.search);
    return NextResponse.redirect(url);
  }

  const response = NextResponse.next();

  if (matches(pathname, NOINDEX)) response.headers.set("X-Robots-Tag", "noindex, nofollow");

  // Remember a referral code for 30 days so it survives the sign-up flow.
  const ref = searchParams.get("ref")?.toUpperCase();
  if (pathname === "/create-account" && ref && isValidReferralCode(ref)) {
    response.cookies.set(REFERRAL_COOKIE, ref, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 30,
      path: "/",
    });
  }

  return response;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|icon.png|apple-icon.png|brand/|opengraph-image|robots.txt|sitemap.xml).*)"],
};
