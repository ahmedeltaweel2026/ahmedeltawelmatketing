import type {
  DatabaseSchema,
  SocialAccount,
  WhatsAppTemplate,
} from "@/types/platform";
import { generateBotReply } from "@/lib/ai-engine";

const GRAPH_BASE = "https://graph.facebook.com/v21.0";

/* ================= 1. WHATSAPP META CLOUD API ================= */
export async function verifyRealMetaWhatsApp(params: {
  phoneNumberId: string;
  accessToken: string;
}) {
  const url = `${GRAPH_BASE}/${encodeURIComponent(
    params.phoneNumberId
  )}?fields=display_phone_number,verified_name,quality_rating,messaging_limit_tier`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${params.accessToken}` },
  });
  const data = await res.json();
  if (!res.ok || data.error) {
    throw new Error(
      data.error?.message || "تعذر التحقق من Phone Number ID أو Access Token لدى Meta."
    );
  }
  return {
    displayPhoneNumber: String(data.display_phone_number || ""),
    verifiedName: String(data.verified_name || "WhatsApp Cloud API"),
    qualityRating:
      data.quality_rating === "YELLOW" ? ("YELLOW" as const) : ("GREEN" as const),
    dailyLimit: String(data.messaging_limit_tier || "TIER_1K"),
  };
}

export async function syncRealMetaTemplates(params: {
  userId: string;
  wabaId: string;
  accessToken: string;
  db: DatabaseSchema;
}): Promise<number> {
  const url = `${GRAPH_BASE}/${encodeURIComponent(
    params.wabaId
  )}/message_templates?limit=30`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${params.accessToken}` },
  });
  const data = await res.json();
  if (!res.ok || data.error) {
    throw new Error(
      data.error?.message || "تعذر جلب القوالب من حساب WABA ID."
    );
  }

  let imported = 0;
  const list = Array.isArray(data.data) ? data.data : [];
  for (const item of list) {
    const slug = String(item.name || "");
    if (!slug) continue;
    if (
      params.db.whatsappTemplates.some(
        (t) => t.userId === params.userId && t.name === slug
      )
    ) {
      continue;
    }

    const comps = Array.isArray(item.components) ? item.components : [];
    const headerComp = comps.find((c: { type?: string }) => c.type === "HEADER");
    const bodyComp = comps.find((c: { type?: string }) => c.type === "BODY");
    const footerComp = comps.find((c: { type?: string }) => c.type === "FOOTER");
    const btnComp = comps.find((c: { type?: string }) => c.type === "BUTTONS");
    const firstBtn = btnComp?.buttons?.[0];

    const tpl: WhatsAppTemplate = {
      id: `tpl_meta_${Date.now()}_${imported}`,
      userId: params.userId,
      name: slug,
      category:
        item.category === "UTILITY" || item.category === "AUTHENTICATION"
          ? item.category
          : "MARKETING",
      language: String(item.language || "ar"),
      headerText: String(headerComp?.text || ""),
      bodyText: String(bodyComp?.text || ""),
      footerText: String(footerComp?.text || ""),
      buttonText: String(firstBtn?.text || ""),
      buttonUrl: String(firstBtn?.url || ""),
      status: item.status === "APPROVED" ? "APPROVED" : "PENDING",
    };
    params.db.whatsappTemplates.unshift(tpl);
    imported += 1;
  }
  return imported;
}

export async function sendRealMetaWhatsAppMessage(params: {
  phoneNumberId: string;
  accessToken: string;
  toPhone: string;
  text?: string;
  templateName?: string;
  templateLanguage?: string;
}) {
  let cleanTo = params.toPhone.replace(/[^\d]/g, "");
  if (cleanTo.length === 11 && cleanTo.startsWith("01")) {
    cleanTo = `2${cleanTo}`;
  }

  const payload = params.templateName
    ? {
        messaging_product: "whatsapp",
        to: cleanTo,
        type: "template",
        template: {
          name: params.templateName,
          language: { code: params.templateLanguage || "ar" },
        },
      }
    : {
        messaging_product: "whatsapp",
        to: cleanTo,
        type: "text",
        text: { body: params.text || "مرحباً بك!" },
      };

  const res = await fetch(
    `${GRAPH_BASE}/${encodeURIComponent(params.phoneNumberId)}/messages`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${params.accessToken}`,
      },
      body: JSON.stringify(payload),
    }
  );
  const data = await res.json();
  if (!res.ok || data.error) {
    throw new Error(data.error?.message || "فشل إرسال رسالة WhatsApp Cloud API");
  }
  return data;
}

/* ================= 2. FACEBOOK PAGES & INSTAGRAM BUSINESS SYNC ================= */
interface GraphPageNode {
  id: string;
  name: string;
  access_token?: string;
  fan_count?: number;
  instagram_business_account?: {
    id: string;
    username?: string;
    name?: string;
    followers_count?: number;
  };
}

export async function syncFacebookAndInstagramFromToken(params: {
  userId: string;
  accessToken: string;
  linkedBotId: string | null;
  db: DatabaseSchema;
}): Promise<{ pagesImported: number; instagramImported: number }> {
  const token = params.accessToken.trim();
  const listUrl = `${GRAPH_BASE}/me/accounts?fields=id,name,access_token,fan_count,instagram_business_account{id,username,name,followers_count}&limit=50&access_token=${encodeURIComponent(
    token
  )}`;

  const res = await fetch(listUrl);
  const data = await res.json();

  let pages: GraphPageNode[] = [];

  if (res.ok && Array.isArray(data.data) && data.data.length > 0) {
    pages = data.data as GraphPageNode[];
  } else {
    // Fallback: user may have pasted a direct Page Access Token instead of a User Token
    const meRes = await fetch(
      `${GRAPH_BASE}/me?fields=id,name,fan_count,instagram_business_account{id,username,name,followers_count}&access_token=${encodeURIComponent(
        token
      )}`
    );
    const meData = await meRes.json();
    if (!meRes.ok || meData.error || !meData.id) {
      throw new Error(
        data.error?.message ||
          meData.error?.message ||
          "الـ Access Token غير صالح أو لا يحتوي على صلاحية الوصول للصفحات (pages_show_list)."
      );
    }
    pages = [{ ...(meData as GraphPageNode), access_token: token }];
  }

  let pagesImported = 0;
  let instagramImported = 0;

  for (const p of pages) {
    const pageToken = p.access_token || token;

    // Subscribe page to app webhooks best-effort
    fetch(`${GRAPH_BASE}/${p.id}/subscribed_apps`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        subscribed_fields: ["feed", "messages"],
        access_token: pageToken,
      }),
    }).catch(() => {});

    const existingFb = params.db.socialAccounts.find(
      (a) =>
        a.userId === params.userId &&
        a.platform === "facebook" &&
        a.externalId === p.id
    );

    if (existingFb) {
      existingFb.accessToken = pageToken;
      existingFb.name = p.name;
      existingFb.followersCount = p.fan_count ?? existingFb.followersCount;
      existingFb.mode = "live_meta";
      existingFb.connected = true;
    } else {
      params.db.socialAccounts.unshift({
        id: `soc_fb_${p.id}`,
        userId: params.userId,
        platform: "facebook",
        mode: "live_meta",
        externalId: p.id,
        accessToken: pageToken,
        name: p.name,
        handle: `fb.com/${p.id}`,
        followersCount: p.fan_count ?? 0,
        linkedBotId: params.linkedBotId,
        connected: true,
        engagement7d: "Live Meta API",
      });
    }
    pagesImported += 1;

    if (p.instagram_business_account?.id) {
      const ig = p.instagram_business_account;
      const existingIg = params.db.socialAccounts.find(
        (a) =>
          a.userId === params.userId &&
          a.platform === "instagram" &&
          a.externalId === ig.id
      );

      if (existingIg) {
        existingIg.accessToken = pageToken;
        existingIg.parentPageId = p.id;
        existingIg.followersCount = ig.followers_count ?? existingIg.followersCount;
        existingIg.mode = "live_meta";
        existingIg.connected = true;
      } else {
        params.db.socialAccounts.unshift({
          id: `soc_ig_${ig.id}`,
          userId: params.userId,
          platform: "instagram",
          mode: "live_meta",
          externalId: ig.id,
          parentPageId: p.id,
          accessToken: pageToken,
          name: ig.name || ig.username || `Instagram (${p.name})`,
          handle: ig.username ? `@${ig.username}` : `ig:${ig.id}`,
          followersCount: ig.followers_count ?? 0,
          linkedBotId: params.linkedBotId,
          connected: true,
          engagement7d: "Live IG Graph",
        });
      }
      instagramImported += 1;
    }
  }

  return { pagesImported, instagramImported };
}

/* ================= 3. REAL SOCIAL POST PUBLISHING ================= */
export async function publishToRealAccount(params: {
  account: SocialAccount;
  text: string;
  imageUrl?: string;
  telegramChatId?: string;
}): Promise<string> {
  const { account, text, imageUrl } = params;

  if (account.platform === "facebook" && account.mode === "live_meta" && account.externalId && account.accessToken) {
    const endpoint = imageUrl
      ? `${GRAPH_BASE}/${account.externalId}/photos`
      : `${GRAPH_BASE}/${account.externalId}/feed`;
    const payload = imageUrl
      ? { url: imageUrl, caption: text, access_token: account.accessToken }
      : { message: text, access_token: account.accessToken };

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || data.error) {
      throw new Error(data.error?.message || "فشل النشر الفعلي على صفحة فيسبوك");
    }
    return String(data.post_id || data.id);
  }

  if (account.platform === "instagram" && account.mode === "live_meta" && account.externalId && account.accessToken) {
    if (!imageUrl) {
      throw new Error("النشر الفعلي على إنستجرام يتطلب إدخال رابط صورة مباشر (HTTPS Image URL).");
    }
    const containerRes = await fetch(
      `${GRAPH_BASE}/${account.externalId}/media`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image_url: imageUrl,
          caption: text,
          access_token: account.accessToken,
        }),
      }
    );
    const containerData = await containerRes.json();
    if (!containerRes.ok || containerData.error || !containerData.id) {
      throw new Error(
        containerData.error?.message || "فشل تجهيز منشور إنستجرام على Graph API"
      );
    }

    const pubRes = await fetch(
      `${GRAPH_BASE}/${account.externalId}/media_publish`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          creation_id: containerData.id,
          access_token: account.accessToken,
        }),
      }
    );
    const pubData = await pubRes.json();
    if (!pubRes.ok || pubData.error) {
      throw new Error(pubData.error?.message || "فشل اعتماد نشر منشور إنستجرام");
    }
    return String(pubData.id);
  }

  if (account.platform === "telegram" && account.mode === "live_telegram" && account.accessToken && params.telegramChatId) {
    const endpoint = imageUrl
      ? `https://api.telegram.org/bot${account.accessToken}/sendPhoto`
      : `https://api.telegram.org/bot${account.accessToken}/sendMessage`;
    const payload = imageUrl
      ? { chat_id: params.telegramChatId, photo: imageUrl, caption: text }
      : { chat_id: params.telegramChatId, text };

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      throw new Error(data.description || "فشل النشر على قناة/محادثة تيليجرام");
    }
    return String(data.result?.message_id || "tg_sent");
  }

  throw new Error("الحساب في وضع المحاكاة وليس مربوطاً بـ Token حي.");
}

/* ================= 4. REAL COMMENT SENSOR POLLING & AUTO-REPLY (FB + IG) ================= */
export async function pollAndExecuteRealCommentSensors(params: {
  userId: string;
  db: DatabaseSchema;
}): Promise<{ checkedComments: number; repliesSent: number }> {
  const { userId, db } = params;
  const activeSensors = db.sensors.filter((s) => s.userId === userId && s.active);
  const liveAccounts = db.socialAccounts.filter(
    (a) => a.userId === userId && a.mode === "live_meta" && a.accessToken && a.externalId
  );

  let checkedComments = 0;
  let repliesSent = 0;

  for (const acc of liveAccounts) {
    const matchingSensors = activeSensors.filter(
      (s) =>
        s.platform === acc.platform &&
        (!s.targetAccountId || s.targetAccountId === acc.id)
    );
    if (matchingSensors.length === 0) continue;

    if (acc.platform === "facebook") {
      const feedUrl = `${GRAPH_BASE}/${acc.externalId}/published_posts?fields=id,message,comments.limit(15){id,message,from,created_time}&limit=5&access_token=${encodeURIComponent(
        acc.accessToken!
      )}`;
      const res = await fetch(feedUrl);
      const data = await res.json();
      if (!res.ok || !Array.isArray(data.data)) continue;

      for (const post of data.data) {
        const comments = Array.isArray(post.comments?.data) ? post.comments.data : [];
        for (const c of comments) {
          checkedComments += 1;
          const commentId = String(c.id || "");
          const commentMsg = String(c.message || "").trim();
          const authorId = String(c.from?.id || "");
          const authorName = String(c.from?.name || "عميل فيسبوك");

          // Skip page's own replies!
          if (!commentId || !commentMsg || authorId === acc.externalId) continue;

          for (const sensor of matchingSensors) {
            if (!sensor.processedCommentIds) sensor.processedCommentIds = [];
            if (sensor.processedCommentIds.includes(commentId)) continue;

            const matched =
              sensor.matchAllComments ||
              sensor.keywords.some((kw) =>
                commentMsg.toLowerCase().includes(kw.toLowerCase())
              );
            if (!matched) continue;

            sensor.processedCommentIds.push(commentId);

            const publicText =
              sensor.publicReplies[
                sensor.triggeredCount % Math.max(1, sensor.publicReplies.length)
              ] || "تم الرد على الخاص 📩";
            const dmText = sensor.privateDmReply.replace(/\{\{name\}\}/g, authorName);

            // 1. Real Public Comment Reply on Facebook
            await fetch(`${GRAPH_BASE}/${commentId}/comments`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                message: publicText,
                access_token: acc.accessToken,
              }),
            }).catch(() => {});

            // 2. Real Meta Private Reply (Auto-DM to commenter!)
            await fetch(`${GRAPH_BASE}/${acc.externalId}/messages`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                recipient: { comment_id: commentId },
                message: { text: dmText },
                access_token: acc.accessToken,
              }),
            }).catch(() => {});

            sensor.triggeredCount += 1;
            repliesSent += 1;

            if (sensor.autoSaveLead) {
              sensor.leadsCaptured += 1;
              db.leads.unshift({
                id: `ld_fb_${Date.now()}_${repliesSent}`,
                userId,
                name: authorName,
                phoneOrHandle: authorId ? `fb.com/${authorId}` : authorName,
                source: `${sensor.name} (Live FB)`,
                platform: "facebook",
                notes: `تعليق حقيقي: "${commentMsg}"`,
                createdAt: new Date().toISOString(),
              });
            }

            sensor.recentLogs.unshift({
              id: `slog_${Date.now()}_${repliesSent}`,
              commenterName: authorName,
              commentText: commentMsg,
              publicReplySent: publicText,
              privateDmSent: dmText,
              leadSaved: sensor.autoSaveLead,
              isLiveGraphAction: true,
              timestamp: "مباشر الآن (Graph API)",
            });
          }
        }
      }
    }

    if (acc.platform === "instagram") {
      const mediaUrl = `${GRAPH_BASE}/${acc.externalId}/media?fields=id,caption,comments.limit(15){id,text,username,timestamp}&limit=5&access_token=${encodeURIComponent(
        acc.accessToken!
      )}`;
      const res = await fetch(mediaUrl);
      const data = await res.json();
      if (!res.ok || !Array.isArray(data.data)) continue;

      const igUsernameClean = acc.handle.replace(/^@/, "").toLowerCase();

      for (const media of data.data) {
        const comments = Array.isArray(media.comments?.data) ? media.comments.data : [];
        for (const c of comments) {
          checkedComments += 1;
          const commentId = String(c.id || "");
          const commentMsg = String(c.text || "").trim();
          const username = String(c.username || "عميل إنستجرام");

          if (!commentId || !commentMsg || username.toLowerCase() === igUsernameClean) {
            continue;
          }

          for (const sensor of matchingSensors) {
            if (!sensor.processedCommentIds) sensor.processedCommentIds = [];
            if (sensor.processedCommentIds.includes(commentId)) continue;

            const matched =
              sensor.matchAllComments ||
              sensor.keywords.some((kw) =>
                commentMsg.toLowerCase().includes(kw.toLowerCase())
              );
            if (!matched) continue;

            sensor.processedCommentIds.push(commentId);

            const publicText =
              sensor.publicReplies[
                sensor.triggeredCount % Math.max(1, sensor.publicReplies.length)
              ] || "تم الإرسال في الـ DM 📩";
            const dmText = sensor.privateDmReply.replace(/\{\{name\}\}/g, username);

            // 1. Real Public IG Comment Reply
            await fetch(`${GRAPH_BASE}/${commentId}/replies`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                message: publicText,
                access_token: acc.accessToken,
              }),
            }).catch(() => {});

            // 2. Real IG Private Reply via linked FB Page
            if (acc.parentPageId) {
              await fetch(`${GRAPH_BASE}/${acc.parentPageId}/messages`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  recipient: { comment_id: commentId },
                  message: { text: dmText },
                  access_token: acc.accessToken,
                }),
              }).catch(() => {});
            }

            sensor.triggeredCount += 1;
            repliesSent += 1;

            if (sensor.autoSaveLead) {
              sensor.leadsCaptured += 1;
              db.leads.unshift({
                id: `ld_ig_${Date.now()}_${repliesSent}`,
                userId,
                name: `@${username}`,
                phoneOrHandle: `@${username}`,
                source: `${sensor.name} (Live IG)`,
                platform: "instagram",
                notes: `تعليق حقيقي: "${commentMsg}"`,
                createdAt: new Date().toISOString(),
              });
            }

            sensor.recentLogs.unshift({
              id: `slog_ig_${Date.now()}_${repliesSent}`,
              commenterName: `@${username}`,
              commentText: commentMsg,
              publicReplySent: publicText,
              privateDmSent: dmText,
              leadSaved: sensor.autoSaveLead,
              isLiveGraphAction: true,
              timestamp: "مباشر الآن (IG Graph)",
            });
          }
        }
      }
    }
  }

  return { checkedComments, repliesSent };
}

/* ================= 5. REAL TELEGRAM BOT CONNECTION & LIVE POLLING ================= */
export async function connectRealTelegramBot(params: {
  userId: string;
  botToken: string;
  linkedBotId: string | null;
  db: DatabaseSchema;
}) {
  const token = params.botToken.trim();
  const res = await fetch(`https://api.telegram.org/bot${token}/getMe`);
  const data = await res.json();
  if (!res.ok || !data.ok || !data.result) {
    throw new Error(data.description || "توكن بوت تيليجرام غير صحيح.");
  }

  // Clear webhook so local getUpdates polling works right away on localhost!
  await fetch(`https://api.telegram.org/bot${token}/deleteWebhook`).catch(() => {});

  const tgBot = data.result;
  const botIdStr = String(tgBot.id);
  const existing = params.db.socialAccounts.find(
    (a) =>
      a.userId === params.userId &&
      a.platform === "telegram" &&
      a.externalId === botIdStr
  );

  if (existing) {
    existing.accessToken = token;
    existing.name = tgBot.first_name || "Telegram Bot";
    existing.handle = `@${tgBot.username}`;
    existing.linkedBotId = params.linkedBotId;
    existing.mode = "live_telegram";
    existing.connected = true;
  } else {
    params.db.socialAccounts.unshift({
      id: `soc_tg_${botIdStr}`,
      userId: params.userId,
      platform: "telegram",
      mode: "live_telegram",
      externalId: botIdStr,
      accessToken: token,
      lastUpdateOffset: 0,
      name: tgBot.first_name || "Telegram Bot",
      handle: `@${tgBot.username}`,
      followersCount: 0,
      linkedBotId: params.linkedBotId,
      connected: true,
      engagement7d: "Live Telegram API",
    });
  }

  return {
    username: `@${tgBot.username}`,
    name: tgBot.first_name,
  };
}

export async function pollRealTelegramBots(params: {
  userId: string;
  db: DatabaseSchema;
}): Promise<number> {
  const { userId, db } = params;
  const owner = db.users.find((u) => u.id === userId);
  if (!owner) return 0;

  const tgAccounts = db.socialAccounts.filter(
    (a) => a.userId === userId && a.platform === "telegram" && a.mode === "live_telegram" && a.accessToken
  );

  let handled = 0;

  for (const acc of tgAccounts) {
    const offset = (acc.lastUpdateOffset || 0) + 1;
    const res = await fetch(
      `https://api.telegram.org/bot${acc.accessToken}/getUpdates?offset=${offset}&timeout=0`
    ).catch(() => null);
    if (!res || !res.ok) continue;
    const data = await res.json();
    if (!data.ok || !Array.isArray(data.result)) continue;

    for (const upd of data.result) {
      acc.lastUpdateOffset = Math.max(acc.lastUpdateOffset || 0, Number(upd.update_id));
      const msg = upd.message;
      if (!msg?.text || !msg?.chat?.id) continue;

      const chatId = String(msg.chat.id);
      const fromName =
        [msg.from?.first_name, msg.from?.last_name].filter(Boolean).join(" ") ||
        msg.from?.username ||
        "عميل تيليجرام";
      const handle = msg.from?.username ? `@${msg.from.username}` : `tg:${chatId}`;
      const nowStr = new Date().toTimeString().slice(0, 5);

      let conv = db.conversations.find(
        (c) =>
          c.userId === userId &&
          c.platform === "telegram" &&
          c.externalPeerId === chatId &&
          c.channelAccountId === acc.id
      );

      if (!conv) {
        conv = {
          id: `conv_tg_${Date.now()}_${handled}`,
          userId,
          platform: "telegram",
          channelName: acc.handle,
          channelAccountId: acc.id,
          externalPeerId: chatId,
          contactName: fromName,
          contactHandle: handle,
          botAutoReply: true,
          linkedBotId: acc.linkedBotId,
          unreadCount: 1,
          tags: ["تيليجرام مباشر"],
          lastMessageAt: "الآن",
          messages: [],
        };
        db.conversations.unshift(conv);
      } else {
        conv.unreadCount += 1;
        conv.lastMessageAt = "الآن";
      }

      conv.messages.push({
        id: `mtg_in_${Date.now()}_${handled}`,
        sender: "contact",
        text: msg.text,
        timestamp: nowStr,
      });

      if (conv.botAutoReply) {
        const bot =
          db.bots.find((b) => b.id === (conv?.linkedBotId || acc.linkedBotId) && b.status === "active") ||
          db.bots.find((b) => b.userId === userId && b.status === "active");

        if (bot) {
          const aiRes = await generateBotReply({
            bot,
            userMessage: msg.text,
            geminiApiKey: owner.geminiApiKey,
            openaiApiKey: owner.openaiApiKey,
          });

          await fetch(`https://api.telegram.org/bot${acc.accessToken}/sendMessage`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              chat_id: chatId,
              text: aiRes.reply,
            }),
          }).catch(() => {});

          conv.messages.push({
            id: `mtg_bot_${Date.now()}_${handled}`,
            sender: "bot",
            text: aiRes.reply,
            timestamp: nowStr,
            providerMeta: `Live Telegram • ${aiRes.providerUsed}`,
          });
          bot.messagesHandled += 1;
        }
      }
      handled += 1;
    }
  }

  return handled;
}
