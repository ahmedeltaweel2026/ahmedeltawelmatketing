import { NextResponse } from "next/server";
import { getCurrentUser, readDb } from "@/lib/db";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  const db = await readDb();
  const appId = db.settings.metaAppId || process.env.META_APP_ID;
  if (!appId) {
    return NextResponse.redirect(
      new URL(
        "/dashboard?oauth_error=missing_meta_app_id",
        req.url
      )
    );
  }

  const origin = db.settings.publicBaseUrl?.trim() || new URL(req.url).origin;
  const redirectUri = `${origin.replace(/\/$/, "")}/api/oauth/meta/callback`;

  const scopes = [
    "pages_show_list",
    "pages_messaging",
    "pages_manage_metadata",
    "pages_manage_posts",
    "pages_read_engagement",
    "instagram_basic",
    "instagram_manage_comments",
    "instagram_manage_messages",
    "instagram_content_publish",
  ].join(",");

  const oauthUrl = new URL("https://www.facebook.com/v21.0/dialog/oauth");
  oauthUrl.searchParams.set("client_id", appId);
  oauthUrl.searchParams.set("redirect_uri", redirectUri);
  oauthUrl.searchParams.set("scope", scopes);
  oauthUrl.searchParams.set("response_type", "code");
  oauthUrl.searchParams.set("state", user.id);

  return NextResponse.redirect(oauthUrl.toString());
}
