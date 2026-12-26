import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { generateBotReply } from "@/lib/ai-engine";
import { sendRealMetaWhatsAppMessage } from "@/lib/meta-graph";

const GRAPH_BASE = "https://graph.facebook.com/v21.0";

// 1. Meta Webhook Verification (WhatsApp Cloud API + Facebook Pages + Instagram)
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  if (mode !== "subscribe" || !token || !challenge) {
    return new Response("Missing webhook verification params", { status: 400 });
  }

  const db = await readDb();
  const masterVerify =
    db.settings.metaWebhookVerifyToken ||
    process.env.META_WEBHOOK_VERIFY_TOKEN ||
    "nexus_webhook_verify_2027";

  const matchesChannelToken = db.whatsappChannels.some(
    (c) => c.verifyToken === token
  );

  if (token === masterVerify || matchesChannelToken) {
    return new Response(challenge, {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  }

  return new Response("Invalid verify_token", { status: 403 });
}

// 2. Real-time Incoming Events from Meta (WhatsApp Cloud, Messenger, IG DM, FB/IG Comments)
export async function POST(req: Request) {
  try {
    const payload = await req.json();
    const db = await readDb();
    let mutated = false;
    const nowStr = new Date().toTimeString().slice(0, 5);

    // A) WHATSAPP BUSINESS CLOUD API EVENTS
    if (payload.object === "whatsapp_business_account" && Array.isArray(payload.entry)) {
      for (const entry of payload.entry) {
        const changes = Array.isArray(entry.changes) ? entry.changes : [];
        for (const chg of changes) {
          const val = chg.value;
          const phoneId = String(val?.metadata?.phone_number_id || "");
          const messages = Array.isArray(val?.messages) ? val.messages : [];
          if (!phoneId || messages.length === 0) continue;

          const channel = db.whatsappChannels.find(
            (c) => c.phoneNumberId === phoneId && c.mode === "live_meta"
          );
          if (!channel) continue;
          const owner = db.users.find((u) => u.id === channel.userId);
          if (!owner) continue;

          const contacts = Array.isArray(val?.contacts) ? val.contacts : [];

          for (const m of messages) {
            const fromPhone = `+${String(m.from || "").replace(/[^\d]/g, "")}`;
            const text = String(m.text?.body || m.button?.text || "").trim();
            if (!text) continue;

            const profileName =
              contacts[0]?.profile?.name || fromPhone;

            let conv = db.conversations.find(
              (c) =>
                c.userId === owner.id &&
                c.platform === "whatsapp" &&
                c.externalPeerId === fromPhone &&
                c.channelAccountId === channel.id
            );

            if (!conv) {
              conv = {
                id: `conv_wacloud_${Date.now()}`,
                userId: owner.id,
                platform: "whatsapp",
                channelName: channel.name,
                channelAccountId: channel.id,
                externalPeerId: fromPhone,
                contactName: profileName,
                contactHandle: fromPhone,
                botAutoReply: Boolean(channel.linkedBotId),
                linkedBotId: channel.linkedBotId,
                unreadCount: 1,
                tags: ["WhatsApp Cloud API"],
                lastMessageAt: "الآن",
                messages: [],
              };
              db.conversations.unshift(conv);
            } else {
              conv.unreadCount += 1;
              conv.lastMessageAt = "الآن";
            }

            conv.messages.push({
              id: `m_wa_${Date.now()}`,
              sender: "contact",
              text,
              timestamp: nowStr,
            });
            mutated = true;

            if (conv.botAutoReply && channel.accessToken) {
              const bot =
                db.bots.find(
                  (b) =>
                    b.id === (conv?.linkedBotId || channel.linkedBotId) &&
                    b.status === "active"
                ) ||
                db.bots.find(
                  (b) => b.userId === owner.id && b.status === "active"
                );

              if (bot) {
                const aiRes = await generateBotReply({
                  bot,
                  userMessage: text,
                  geminiApiKey: owner.geminiApiKey,
                  openaiApiKey: owner.openaiApiKey,
                });
                await sendRealMetaWhatsAppMessage({
                  phoneNumberId: channel.phoneNumberId,
                  accessToken: channel.accessToken,
                  toPhone: fromPhone,
                  text: aiRes.reply,
                }).catch(() => {});

                conv.messages.push({
                  id: `m_wabot_${Date.now()}`,
                  sender: "bot",
                  text: aiRes.reply,
                  timestamp: nowStr,
                  providerMeta: `Meta Cloud • ${aiRes.providerUsed}`,
                });
                bot.messagesHandled += 1;
                channel.messagesSent += 1;
              }
            }
          }
        }
      }
    }

    // B) FACEBOOK PAGE & INSTAGRAM MESSAGING / COMMENTS
    if (
      (payload.object === "page" || payload.object === "instagram") &&
      Array.isArray(payload.entry)
    ) {
      const platform = payload.object === "instagram" ? "instagram" : "facebook";

      for (const entry of payload.entry) {
        const targetExtId = String(entry.id || "");
        const account = db.socialAccounts.find(
          (a) =>
            a.externalId === targetExtId &&
            a.mode === "live_meta" &&
            a.accessToken
        );
        if (!account) continue;
        const owner = db.users.find((u) => u.id === account.userId);
        if (!owner) continue;

        // Direct Messages (Messenger / IG DM)
        const messaging = Array.isArray(entry.messaging) ? entry.messaging : [];
        for (const evt of messaging) {
          const senderId = String(evt.sender?.id || "");
          const msgText = String(evt.message?.text || "").trim();
          if (!senderId || senderId === targetExtId || !msgText || evt.message?.is_echo) {
            continue;
          }

          let conv = db.conversations.find(
            (c) =>
              c.userId === owner.id &&
              c.platform === platform &&
              c.externalPeerId === senderId &&
              c.channelAccountId === account.id
          );

          if (!conv) {
            conv = {
              id: `conv_meta_${Date.now()}`,
              userId: owner.id,
              platform,
              channelName: account.name,
              channelAccountId: account.id,
              externalPeerId: senderId,
              contactName: `${platform === "instagram" ? "عميل إنستجرام" : "عميل ماسنجر"} #${senderId.slice(-4)}`,
              contactHandle: senderId,
              botAutoReply: true,
              linkedBotId: account.linkedBotId,
              unreadCount: 1,
              tags: [`Live ${platform.toUpperCase()}`],
              lastMessageAt: "الآن",
              messages: [],
            };
            db.conversations.unshift(conv);
          } else {
            conv.unreadCount += 1;
            conv.lastMessageAt = "الآن";
          }

          conv.messages.push({
            id: `m_dm_${Date.now()}`,
            sender: "contact",
            text: msgText,
            timestamp: nowStr,
          });
          mutated = true;

          if (conv.botAutoReply) {
            const bot =
              db.bots.find(
                (b) =>
                  b.id === (conv?.linkedBotId || account.linkedBotId) &&
                  b.status === "active"
              ) ||
              db.bots.find(
                (b) => b.userId === owner.id && b.status === "active"
              );

            if (bot) {
              const aiRes = await generateBotReply({
                bot,
                userMessage: msgText,
                geminiApiKey: owner.geminiApiKey,
                openaiApiKey: owner.openaiApiKey,
              });

              const sendPageId =
                platform === "instagram" && account.parentPageId
                  ? account.parentPageId
                  : "me";

              await fetch(`${GRAPH_BASE}/${sendPageId}/messages`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  recipient: { id: senderId },
                  message: { text: aiRes.reply },
                  access_token: account.accessToken,
                }),
              }).catch(() => {});

              conv.messages.push({
                id: `m_dmbot_${Date.now()}`,
                sender: "bot",
                text: aiRes.reply,
                timestamp: nowStr,
                providerMeta: `Live ${platform} • ${aiRes.providerUsed}`,
              });
              bot.messagesHandled += 1;
            }
          }
        }
      }
    }

    if (mutated) {
      await writeDb(db);
    }
    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("Meta webhook error:", err);
    return NextResponse.json({ received: true });
  }
}
