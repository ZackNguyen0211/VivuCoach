import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";

function getLocalRedirect(redirect: string | null, origin: string) {
  if (!redirect || !redirect.startsWith("/") || redirect.startsWith("//")) {
    return null;
  }

  const redirectUrl = new URL(redirect, origin);
  if (redirectUrl.origin !== origin) return null;

  return `${redirectUrl.pathname}${redirectUrl.search}${redirectUrl.hash}`;
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const destination = getLocalRedirect(
    request.nextUrl.searchParams.get("redirect"),
    request.nextUrl.origin
  );
  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("authError", "callback");
  if (destination) loginUrl.searchParams.set("redirect", destination);
  const errorRedirectUrl =
    destination === "/partner/register"
      ? new URL("/partner/register?authError=callback", request.url)
      : loginUrl;

  const authError = request.nextUrl.searchParams.has("error");
  if (authError || !code) return NextResponse.redirect(errorRedirectUrl);

  const response = NextResponse.redirect(
    new URL(destination ?? "/", request.url)
  );

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) {
    response.headers.set("Location", errorRedirectUrl.toString());
    return response;
  }

  const { data: profile, error: profileError } = await supabase
    .from("users")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle();

  if (profileError || !profile) {
    response.headers.set("Location", errorRedirectUrl.toString());
    return response;
  }

  const roleDestination =
    profile.role === "ADMIN"
      ? "/admin/dashboard"
      : profile.role === "OPERATOR"
        ? "/operator/trips"
        : profile.role === "USER"
          ? destination ?? "/"
          : null;

  if (!roleDestination) {
    response.headers.set("Location", errorRedirectUrl.toString());
    return response;
  }

  response.headers.set(
    "Location",
    new URL(roleDestination, request.url).toString()
  );
  return response;
}
