import { NextResponse } from "next/server";
import { getCurrentUser, readDb, writeDb } from "@/lib/db";
import { syncFacebookAndInstagramFromToken } from "@/lib/meta-graph";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  if (!code) {
    return NextResponse.redirect(
      new URL("/dashboard?oauth_error=cancelled", req.url)
    );
  }

  const db = await readDb();
  const appId = db.settings.metaAppId || process.env.META_APP_ID;
  const appSecret = db.settings.metaAppSecret || process.env.META_APP_SECRET;
  const origin = db.settings.publicBaseUrl?.trim() || url.origin;
  const redirectUri = `${origin.replace(/\/$/, "")}/api/oauth/meta/callback`;

  if (!appId || !appSecret) {
    return NextResponse.redirect(
      new URL("/dashboard?oauth_error=missing_secret", req.url)
    );
  }

  try {
    const tokenRes = await fetch(
      `https://graph.facebook.com/v21.0/oauth/access_token?client_id=${encodeURIComponent(
        appId
      )}&redirect_uri=${encodeURIComponent(
        redirectUri
      )}&client_secret=${encodeURIComponent(appSecret)}&code=${encodeURIComponent(
        code
      )}`
    );
    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      throw new Error(tokenData.error?.message || "OAuth exchange failed");
    }

    let finalToken = String(tokenData.access_token);

    // Upgrade to 60-day long-lived user token
    const llRes = await fetch(
      `https://graph.facebook.com/v21.0/oauth/access_token?grant_type=fb_exchange_token&client_id=${encodeURIComponent(
        appId
      )}&client_secret=${encodeURIComponent(
        appSecret
      )}&fb_exchange_token=${encodeURIComponent(finalToken)}`
    ).catch(() => null);
    if (llRes && llRes.ok) {
      const llData = await llRes.json();
      if (llData.access_token) finalToken = String(llData.access_token);
    }

    const defaultBotId =
      db.bots.find((b) => b.userId === user.id)?.id || null;

    await syncFacebookAndInstagramFromToken({
      userId: user.id,
      accessToken: finalToken,
      linkedBotId: defaultBotId,
      db,
    });

    await writeDb(db);
    return NextResponse.redirect(
      new URL("/dashboard?oauth_success=meta", req.url)
    );
  } catch (err) {
    console.error("Meta OAuth callback error:", err);
    return NextResponse.redirect(
      new URL("/dashboard?oauth_error=exchange_failed", req.url)
    );
  }
}
