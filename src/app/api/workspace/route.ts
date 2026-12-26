import { NextResponse } from "next/server";
import {
  getCurrentUser,
  readDb,
  writeDb,
  applyPlanLimitsToUser,
  ensureStarterDataForUser,
} from "@/lib/db";
import { generateBotReply } from "@/lib/ai-engine";
import {
  sendRealQrWhatsAppMessage,
  disconnectQrSession,
} from "@/lib/whatsapp-qr";
import {
  verifyRealMetaWhatsApp,
  syncRealMetaTemplates,
  sendRealMetaWhatsAppMessage,
  syncFacebookAndInstagramFromToken,
  publishToRealAccount,
  pollAndExecuteRealCommentSensors,
  connectRealTelegramBot,
  pollRealTelegramBots,
} from "@/lib/meta-graph";
import type {
  BillingDuration,
  DatabaseSchema,
  PlanTier,
  PlatformChannel,
} from "@/types/platform";

function buildWorkspaceSnapshot(
  userId: string,
  db: DatabaseSchema,
  metaMessage?: string
) {
  const user = db.users.find((u) => u.id === userId)!;
  const safeUser = { ...user, password: "" };

  return {
    metaMessage,
    user: safeUser,
    settings: {
      ...db.settings,
      metaAppSecret: db.settings.metaAppSecret ? "••••••••" : "",
    },
    bots: db.bots.filter((b) => b.userId === userId),
    whatsappChannels: db.whatsappChannels
      .filter((c) => c.userId === userId)
      .map((c) => ({
        ...c,
        accessToken: c.accessToken ? "••••••••" : "",
      })),
    whatsappTemplates: db.whatsappTemplates.filter((t) => t.userId === userId),
    whatsappCampaigns: db.whatsappCampaigns.filter((c) => c.userId === userId),
    conversations: db.conversations.filter((c) => c.userId === userId),
    sensors: db.sensors.filter((s) => s.userId === userId),
    socialAccounts: db.socialAccounts
      .filter((a) => a.userId === userId)
      .map((a) => ({
        ...a,
        accessToken: a.accessToken ? "••••••••" : "",
      })),
    posts: db.posts.filter((p) => p.userId === userId),
    leads: db.leads.filter((l) => l.userId === userId),
    adminData:
      user.role === "admin"
        ? {
            users: db.users.map((u) => ({ ...u, password: "" })),
            coupons: db.coupons,
          }
        : null,
  };
}

export async function GET() {
  const current = await getCurrentUser();
  if (!current) {
    return NextResponse.json({ error: "غير مسجل الدخول" }, { status: 401 });
  }
  const db = await readDb();
  ensureStarterDataForUser(current.id, db);
  await writeDb(db);
  return NextResponse.json(buildWorkspaceSnapshot(current.id, db));
}

export async function POST(req: Request) {
  const current = await getCurrentUser();
  if (!current) {
    return NextResponse.json({ error: "غير مسجل الدخول" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { action } = body as { action: string };
    const db = await readDb();
    const user = db.users.find((u) => u.id === current.id)!;
    let feedbackMsg: string | undefined = undefined;

    switch (action) {
      // ================= BOTS & AI =================
      case "create_bot": {
        const userBots = db.bots.filter((b) => b.userId === user.id);
        if (userBots.length >= user.maxBots) {
          return NextResponse.json(
            {
              error: `وصلت للحد الأقصى للبوتات في باقتك (${user.maxBots} بوت). قم بترقية الباقة أو شحن كوبون.`,
            },
            { status: 400 }
          );
        }
        const platforms =
          Array.isArray(body.platforms) && body.platforms.length > 0
            ? (body.platforms as PlatformChannel[])
            : (["whatsapp", "facebook"] as PlatformChannel[]);

        db.bots.unshift({
          id: `bot_${Date.now()}`,
          userId: user.id,
          name: String(body.name || "بوت مبيعات جديد").trim(),
          description: String(body.description || "بوت ذكي متعدد القنوات").trim(),
          platforms,
          status: "active",
          operationMode: body.operationMode || "hybrid",
          aiProvider: body.aiProvider || "gemini",
          aiModel: "gemini-3.5-flash-lite",
          persona: body.persona || "sales",
          systemPrompt: String(
            body.systemPrompt ||
              "أنت مساعد مبيعات ذكي وودود. أجب من قاعدة المعرفة بدقة، وساعد العميل في إتمام طلبه."
          ).trim(),
          temperature: 0.3,
          fallbackMessage: "سأقوم بتحويلك لموظف خدمة العملاء فوراً.",
          subscribersCount: 0,
          messagesHandled: 0,
          knowledgeItems: [],
          flows: [],
          createdAt: new Date().toISOString(),
        });
        break;
      }

      case "update_bot_ai": {
        const bot = db.bots.find(
          (b) => b.id === body.botId && b.userId === user.id
        );
        if (!bot) {
          return NextResponse.json({ error: "البوت غير موجود" }, { status: 404 });
        }
        if (body.name) bot.name = String(body.name).trim();
        if (body.description !== undefined)
          bot.description = String(body.description).trim();
        if (body.operationMode) bot.operationMode = body.operationMode;
        if (body.aiProvider) bot.aiProvider = body.aiProvider;
        if (body.aiModel) bot.aiModel = String(body.aiModel);
        if (body.persona) bot.persona = body.persona;
        if (body.systemPrompt !== undefined)
          bot.systemPrompt = String(body.systemPrompt);
        if (body.temperature !== undefined)
          bot.temperature = Number(body.temperature);
        if (body.fallbackMessage !== undefined)
          bot.fallbackMessage = String(body.fallbackMessage);
        if (Array.isArray(body.platforms)) bot.platforms = body.platforms;
        break;
      }

      case "toggle_bot_status": {
        const bot = db.bots.find(
          (b) => b.id === body.botId && b.userId === user.id
        );
        if (bot) {
          bot.status = bot.status === "active" ? "paused" : "active";
        }
        break;
      }

      case "delete_bot": {
        db.bots = db.bots.filter(
          (b) => !(b.id === body.botId && b.userId === user.id)
        );
        break;
      }

      case "add_knowledge_item": {
        const bot = db.bots.find(
          (b) => b.id === body.botId && b.userId === user.id
        );
        if (!bot) {
          return NextResponse.json({ error: "البوت غير موجود" }, { status: 404 });
        }
        const tags = String(body.tags || "")
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean);
        bot.knowledgeItems.unshift({
          id: `kb_${Date.now()}`,
          title: String(body.title || "مستند معرفة").trim(),
          type: body.type || "faq",
          content: String(body.content || "").trim(),
          tags: tags.length > 0 ? tags : ["عام"],
          updatedAt: new Date().toISOString(),
        });
        break;
      }

      case "delete_knowledge_item": {
        const bot = db.bots.find(
          (b) => b.id === body.botId && b.userId === user.id
        );
        if (bot) {
          bot.knowledgeItems = bot.knowledgeItems.filter(
            (k) => k.id !== body.itemId
          );
        }
        break;
      }

      case "add_bot_flow": {
        const bot = db.bots.find(
          (b) => b.id === body.botId && b.userId === user.id
        );
        if (!bot) {
          return NextResponse.json({ error: "البوت غير موجود" }, { status: 404 });
        }
        const keywords = String(body.keywords || "تفاصيل, سعر")
          .split(",")
          .map((k) => k.trim())
          .filter(Boolean);
        const options = String(body.options || "")
          .split(",")
          .map((o) => o.trim())
          .filter(Boolean);

        bot.flows.unshift({
          id: `flw_${Date.now()}`,
          name: String(body.name || "مسار تفاعلي جديد").trim(),
          triggerType: body.triggerType || "keyword",
          keywords,
          active: true,
          executionsCount: 0,
          steps: [
            {
              id: `stp_${Date.now()}_1`,
              type: options.length > 0 ? "buttons" : "message",
              content: String(
                body.welcomeMessage || "أهلاً بك! كيف نساعدك؟"
              ).trim(),
              options: options.length > 0 ? options : undefined,
            },
            ...(body.enableAiHandover
              ? [
                  {
                    id: `stp_${Date.now()}_2`,
                    type: "ai_handover" as const,
                    content:
                      "تحويل تلقائي للذكاء الاصطناعي للإجابة التفصيلية.",
                  },
                ]
              : []),
          ],
        });
        break;
      }

      case "toggle_bot_flow": {
        const bot = db.bots.find(
          (b) => b.id === body.botId && b.userId === user.id
        );
        const flw = bot?.flows.find((f) => f.id === body.flowId);
        if (flw) flw.active = !flw.active;
        break;
      }

      case "delete_bot_flow": {
        const bot = db.bots.find(
          (b) => b.id === body.botId && b.userId === user.id
        );
        if (bot) {
          bot.flows = bot.flows.filter((f) => f.id !== body.flowId);
        }
        break;
      }

      // ================= WHATSAPP SUITE (REAL QR + REAL META CLOUD API) =================
      case "create_wa_channel": {
        const myChannels = db.whatsappChannels.filter(
          (c) => c.userId === user.id
        );
        if (myChannels.length >= user.maxChannels) {
          return NextResponse.json(
            {
              error: `وصلت للحد الأقصى للقنوات في باقتك (${user.maxChannels} قنوات).`,
            },
            { status: 400 }
          );
        }

        const mode =
          body.mode === "live_meta"
            ? ("live_meta" as const)
            : ("sandbox" as const);

        let displayPhone = String(body.phoneNumber || "+20 100 000 0000").trim();
        let displayName = String(body.name || "قناة واتساب جديدة").trim();
        let quality: "GREEN" | "YELLOW" = "GREEN";
        let limitTier = "10,000 محادثة / يوم";

        // REAL Meta Graph API verification when live_meta is selected!
        if (mode === "live_meta") {
          const phoneNumberId = String(body.phoneNumberId || "").trim();
          const accessToken = String(body.accessToken || "").trim();
          if (!phoneNumberId || !accessToken) {
            return NextResponse.json(
              {
                error:
                  "في وضع الربط الحقيقي (Meta Cloud API) يجب إدخال Phone Number ID و Access Token الصحيحين من Meta.",
              },
              { status: 400 }
            );
          }

          const verified = await verifyRealMetaWhatsApp({
            phoneNumberId,
            accessToken,
          });
          if (verified.displayPhoneNumber) {
            displayPhone = verified.displayPhoneNumber;
          }
          if (!body.name && verified.verifiedName) {
            displayName = verified.verifiedName;
          }
          quality = verified.qualityRating;
          limitTier = verified.dailyLimit;
          feedbackMsg = `تم التحقق الفعلي من رقم Meta الرسمي (${displayPhone} — ${verified.verifiedName}) وربطه بنجاح!`;
        }

        db.whatsappChannels.unshift({
          id: `wa_${Date.now()}`,
          userId: user.id,
          name: displayName,
          phoneNumber: displayPhone,
          phoneNumberId: String(body.phoneNumberId || "").trim(),
          wabaId: String(body.wabaId || "").trim(),
          accessToken: String(body.accessToken || "").trim(),
          verifyToken: String(
            body.verifyToken ||
              db.settings.metaWebhookVerifyToken ||
              "nexus_webhook_verify_2027"
          ).trim(),
          mode,
          status: "connected",
          linkedBotId: body.linkedBotId || null,
          qualityRating: quality,
          dailyLimit: limitTier,
          messagesSent: 0,
        });
        break;
      }

      case "sync_meta_templates": {
        const channel = db.whatsappChannels.find(
          (c) =>
            c.id === body.channelId &&
            c.userId === user.id &&
            c.mode === "live_meta"
        );
        if (!channel || !channel.wabaId || !channel.accessToken) {
          return NextResponse.json(
            {
              error:
                "اختر قناة مربوطة فعلياً بـ Meta Cloud API مع WABA ID لمزامنة القوالب.",
            },
            { status: 400 }
          );
        }
        const count = await syncRealMetaTemplates({
          userId: user.id,
          wabaId: channel.wabaId,
          accessToken: channel.accessToken,
          db,
        });
        feedbackMsg = `تم سحب ومزامنة ${count} قالب معتمد من حساب Meta الرسمي!`;
        break;
      }

      case "delete_wa_channel": {
        const ch = db.whatsappChannels.find(
          (c) => c.id === body.channelId && c.userId === user.id
        );
        if (ch?.mode === "qr_baileys") {
          await disconnectQrSession(ch.id).catch(() => {});
        }
        db.whatsappChannels = db.whatsappChannels.filter(
          (c) => !(c.id === body.channelId && c.userId === user.id)
        );
        break;
      }

      case "create_wa_template": {
        db.whatsappTemplates.unshift({
          id: `tpl_${Date.now()}`,
          userId: user.id,
          name: String(body.name || `offer_${Date.now()}`)
            .trim()
            .toLowerCase()
            .replace(/\s+/g, "_"),
          category: body.category || "MARKETING",
          language: body.language || "ar",
          headerText: String(body.headerText || "").trim(),
          bodyText: String(body.bodyText || "").trim(),
          footerText: String(body.footerText || "").trim(),
          buttonText: String(body.buttonText || "").trim(),
          buttonUrl: String(body.buttonUrl || "").trim(),
          status: "APPROVED",
        });
        break;
      }

      case "delete_wa_template": {
        db.whatsappTemplates = db.whatsappTemplates.filter(
          (t) => !(t.id === body.templateId && t.userId === user.id)
        );
        break;
      }

      case "launch_wa_campaign": {
        const channel = db.whatsappChannels.find(
          (c) => c.id === body.channelId && c.userId === user.id
        );
        if (!channel) {
          return NextResponse.json(
            { error: "يرجى اختيار قناة واتساب متصلة أولاً" },
            { status: 400 }
          );
        }

        const rawNumbers = String(body.recipientsRaw || "")
          .split(/[\n,;]+/)
          .map((n) => n.trim())
          .filter(Boolean);

        if (rawNumbers.length === 0) {
          return NextResponse.json(
            { error: "يرجى إدخال رقم هاتف واحد على الأقل للإرسال." },
            { status: 400 }
          );
        }

        const recipientsCount = rawNumbers.length;
        if (user.points < recipientsCount) {
          return NextResponse.json(
            {
              error: `رصيد النقاط الحالي (${user.points}) غير كافٍ (${recipientsCount} نقطة مطلوبة).`,
            },
            { status: 400 }
          );
        }

        const chosenTemplate = body.templateId
          ? db.whatsappTemplates.find((tp) => tp.id === body.templateId)
          : null;

        const messageBody =
          String(body.customMessage || "").trim() ||
          (chosenTemplate
            ? [
                chosenTemplate.headerText,
                chosenTemplate.bodyText.replace(/\{\{1\}\}/g, "عميلنا العزيز"),
                chosenTemplate.buttonUrl
                  ? `${chosenTemplate.buttonText || "الرابط"}: ${chosenTemplate.buttonUrl}`
                  : "",
              ]
                .filter(Boolean)
                .join("\n\n")
            : "مرحباً بك!");

        const isScheduled = Boolean(body.scheduledAt);
        const ratePerMin = Math.max(5, Number(body.ratePerMinute || 60));
        const delayMs = Math.min(1500, Math.round(60000 / ratePerMin));

        let liveSent = 0;
        let liveFailed = 0;
        let isLiveDelivery = false;

        if (!isScheduled && channel.mode === "qr_baileys") {
          isLiveDelivery = true;
          for (let i = 0; i < rawNumbers.length; i++) {
            try {
              await sendRealQrWhatsAppMessage(
                channel.id,
                rawNumbers[i],
                messageBody
              );
              liveSent += 1;
            } catch (err) {
              liveFailed += 1;
              if (i === 0 && rawNumbers.length === 1) {
                throw err;
              }
            }
            if (i < rawNumbers.length - 1) {
              await new Promise((r) => setTimeout(r, delayMs));
            }
          }
          feedbackMsg = `تم الإرسال الحقيقي عبر هاتفك المربوط بـ QR إلى ${liveSent} رقم بنجاح!`;
        } else if (!isScheduled && channel.mode === "live_meta") {
          isLiveDelivery = true;
          for (const toPhone of rawNumbers) {
            try {
              await sendRealMetaWhatsAppMessage({
                phoneNumberId: channel.phoneNumberId,
                accessToken: channel.accessToken,
                toPhone,
                text: chosenTemplate ? undefined : messageBody,
                templateName: chosenTemplate?.name,
                templateLanguage: chosenTemplate?.language,
              });
              liveSent += 1;
            } catch {
              liveFailed += 1;
            }
          }
          feedbackMsg = `تم الإرسال الفعلي عبر Meta Cloud API إلى ${liveSent} رقم!`;
        }

        user.points -= recipientsCount;

        const sentCount = isScheduled
          ? 0
          : isLiveDelivery
            ? liveSent + liveFailed
            : recipientsCount;
        const failedCount = isScheduled ? 0 : isLiveDelivery ? liveFailed : 0;
        const deliveredCount = Math.max(0, sentCount - failedCount);
        const readCount = isLiveDelivery
          ? deliveredCount
          : Math.floor(deliveredCount * 0.78);
        const clickedCount = isLiveDelivery
          ? 0
          : Math.floor(readCount * 0.31);

        channel.messagesSent += deliveredCount;

        db.whatsappCampaigns.unshift({
          id: `cmp_${Date.now()}`,
          userId: user.id,
          name: String(body.name || "حملة واتساب جديدة").trim(),
          channelId: channel.id,
          templateId: body.templateId || null,
          customMessage: messageBody,
          recipients: rawNumbers.slice(0, 50),
          recipientsCount,
          sentCount,
          deliveredCount,
          readCount,
          clickedCount,
          failedCount,
          ratePerMinute: ratePerMin,
          trackingUrl:
            String(body.trackingUrl || "").trim() ||
            `https://nx.link/c-${Date.now().toString().slice(-4)}`,
          status: isScheduled ? "scheduled" : "completed",
          scheduledAt: body.scheduledAt || null,
          isLiveDelivery,
          createdAt: new Date().toISOString(),
        });
        break;
      }

      // ================= LIVE INBOX (WITH REAL OUTBOUND DELIVERY!) =================
      case "send_inbox_reply": {
        const conv = db.conversations.find(
          (c) => c.id === body.conversationId && c.userId === user.id
        );
        if (!conv) {
          return NextResponse.json(
            { error: "المحادثة غير موجودة" },
            { status: 404 }
          );
        }
        const nowStr = new Date().toTimeString().slice(0, 5);
        const text = String(body.text || "").trim();

        if (body.asContactSimulation) {
          conv.messages.push({
            id: `msg_${Date.now()}_in`,
            sender: "contact",
            text,
            timestamp: nowStr,
          });
          conv.lastMessageAt = "الآن";

          if (conv.botAutoReply) {
            const bot =
              db.bots.find(
                (b) => b.id === conv.linkedBotId && b.userId === user.id
              ) || db.bots.find((b) => b.userId === user.id);
            if (bot) {
              const aiRes = await generateBotReply({
                bot,
                userMessage: text,
                geminiApiKey: user.geminiApiKey,
                openaiApiKey: user.openaiApiKey,
              });
              conv.messages.push({
                id: `msg_${Date.now()}_bot`,
                sender: "bot",
                text: aiRes.reply,
                timestamp: nowStr,
                providerMeta: `${aiRes.providerUsed} • ${aiRes.latencyMs}ms`,
              });
              bot.messagesHandled += 1;
            }
          } else {
            conv.unreadCount += 1;
          }
        } else {
          // Deliver outbound message FOR REAL if conversation is backed by a live channel!
          if (conv.externalPeerId && conv.channelAccountId) {
            if (conv.platform === "whatsapp") {
              const waCh = db.whatsappChannels.find(
                (c) => c.id === conv.channelAccountId
              );
              if (waCh?.mode === "qr_baileys") {
                await sendRealQrWhatsAppMessage(
                  waCh.id,
                  conv.externalPeerId,
                  text
                );
                feedbackMsg = "تم إرسال ردك فعلياً إلى واتساب العميل!";
              } else if (waCh?.mode === "live_meta" && waCh.accessToken) {
                await sendRealMetaWhatsAppMessage({
                  phoneNumberId: waCh.phoneNumberId,
                  accessToken: waCh.accessToken,
                  toPhone: conv.externalPeerId,
                  text,
                });
                feedbackMsg = "تم إرسال ردك فعلياً عبر WhatsApp Cloud API!";
              }
            } else if (
              conv.platform === "facebook" ||
              conv.platform === "instagram"
            ) {
              const soc = db.socialAccounts.find(
                (a) => a.id === conv.channelAccountId
              );
              if (soc?.mode === "live_meta" && soc.accessToken) {
                const sendTarget =
                  conv.platform === "instagram" && soc.parentPageId
                    ? soc.parentPageId
                    : "me";
                const gRes = await fetch(
                  `https://graph.facebook.com/v21.0/${sendTarget}/messages`,
                  {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      recipient: { id: conv.externalPeerId },
                      message: { text },
                      access_token: soc.accessToken,
                    }),
                  }
                );
                const gData = await gRes.json();
                if (!gRes.ok || gData.error) {
                  throw new Error(
                    gData.error?.message || "تعذر إرسال الرسالة عبر Meta API"
                  );
                }
                feedbackMsg = "تم إرسال الرسالة فعلياً للعميل عبر Meta!";
              }
            } else if (conv.platform === "telegram") {
              const tg = db.socialAccounts.find(
                (a) => a.id === conv.channelAccountId
              );
              if (tg?.mode === "live_telegram" && tg.accessToken) {
                await fetch(
                  `https://api.telegram.org/bot${tg.accessToken}/sendMessage`,
                  {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      chat_id: conv.externalPeerId,
                      text,
                    }),
                  }
                );
                feedbackMsg = "تم إرسال الرد فعلياً للعميل على تيليجرام!";
              }
            }
          }

          conv.messages.push({
            id: `msg_${Date.now()}`,
            sender: "agent",
            text,
            timestamp: nowStr,
          });
          conv.unreadCount = 0;
          conv.lastMessageAt = "الآن";
        }
        break;
      }

      case "toggle_inbox_bot": {
        const conv = db.conversations.find(
          (c) => c.id === body.conversationId && c.userId === user.id
        );
        if (conv) {
          conv.botAutoReply = !conv.botAutoReply;
        }
        break;
      }

      // ================= REAL FACEBOOK, INSTAGRAM & TELEGRAM CONNECTIONS =================
      case "sync_meta_pages_by_token": {
        const token = String(body.accessToken || "").trim();
        if (!token) {
          return NextResponse.json(
            { error: "يرجى لصق User Access Token أو Page Access Token من Meta." },
            { status: 400 }
          );
        }
        const linkedBotId =
          body.linkedBotId ||
          db.bots.find((b) => b.userId === user.id)?.id ||
          null;

        const stats = await syncFacebookAndInstagramFromToken({
          userId: user.id,
          accessToken: token,
          linkedBotId,
          db,
        });
        feedbackMsg = `تم الربط الفعلي بنجاح: ${stats.pagesImported} صفحة فيسبوك و ${stats.instagramImported} حساب إنستجرام الأعمال!`;
        break;
      }

      case "connect_telegram_bot": {
        const botToken = String(body.botToken || "").trim();
        if (!botToken) {
          return NextResponse.json(
            { error: "يرجى إدخال توكن البوت من @BotFather." },
            { status: 400 }
          );
        }
        const linkedBotId =
          body.linkedBotId ||
          db.bots.find((b) => b.userId === user.id)?.id ||
          null;

        const tgInfo = await connectRealTelegramBot({
          userId: user.id,
          botToken,
          linkedBotId,
          db,
        });
        feedbackMsg = `تم ربط بوت تيليجرام الحقيقي (${tgInfo.username}) بنجاح! أرسل له رسالة من هاتفك الآن لتجربة الرد الذكي.`;
        break;
      }

      case "poll_live_social_and_telegram": {
        const [commentStats, tgCount] = await Promise.all([
          pollAndExecuteRealCommentSensors({ userId: user.id, db }),
          pollRealTelegramBots({ userId: user.id, db }),
        ]);
        feedbackMsg = `تمت المزامنة الحية: فحص ${commentStats.checkedComments} تعليق (تم الرد الفعلي على ${commentStats.repliesSent}) + معالجة ${tgCount} رسالة تيليجرام.`;
        break;
      }

      case "delete_social_account": {
        db.socialAccounts = db.socialAccounts.filter(
          (a) => !(a.id === body.accountId && a.userId === user.id)
        );
        break;
      }

      case "create_sensor": {
        const mySensors = db.sensors.filter((s) => s.userId === user.id);
        if (mySensors.length >= user.maxSensors) {
          return NextResponse.json(
            {
              error: `وصلت للحد الأقصى للمستشعرات في باقتك (${user.maxSensors} مستشعر).`,
            },
            { status: 400 }
          );
        }
        const keywords = String(body.keywords || "سعر, تفاصيل, بكام")
          .split(",")
          .map((k) => k.trim())
          .filter(Boolean);
        const publicReplies = String(body.publicReplies || "")
          .split("\n")
          .map((r) => r.trim())
          .filter(Boolean);

        const targetAcc = body.targetAccountId
          ? db.socialAccounts.find(
              (a) => a.id === body.targetAccountId && a.userId === user.id
            )
          : undefined;

        db.sensors.unshift({
          id: `sns_${Date.now()}`,
          userId: user.id,
          name: String(body.name || "مستشعر تعليقات جديد").trim(),
          platform:
            targetAcc?.platform === "instagram" || body.platform === "instagram"
              ? "instagram"
              : "facebook",
          pageName:
            targetAcc?.name || String(body.pageName || "الصفحة الرئيسية").trim(),
          targetAccountId: targetAcc?.id,
          postTarget:
            body.postTarget === "specific_post" ? "specific_post" : "all_posts",
          postTitle: String(body.postTitle || "جميع منشورات الصفحة").trim(),
          keywords,
          matchAllComments: Boolean(body.matchAllComments),
          publicReplies:
            publicReplies.length > 0
              ? publicReplies
              : ["تم إرسال كافة التفاصيل في رسالة خاصة يا فندم 📩"],
          privateDmReply: String(
            body.privateDmReply ||
              "أهلاً بك {{name}} 👋! إليك تفاصيل العرض السعري، اترك رقم الواتساب لنتواصل معك فوراً."
          ).trim(),
          autoSaveLead: body.autoSaveLead !== false,
          active: true,
          triggeredCount: 0,
          leadsCaptured: 0,
          processedCommentIds: [],
          recentLogs: [],
        });
        break;
      }

      case "toggle_sensor": {
        const sensor = db.sensors.find(
          (s) => s.id === body.sensorId && s.userId === user.id
        );
        if (sensor) sensor.active = !sensor.active;
        break;
      }

      case "delete_sensor": {
        db.sensors = db.sensors.filter(
          (s) => !(s.id === body.sensorId && s.userId === user.id)
        );
        break;
      }

      case "simulate_sensor_comment": {
        const sensor = db.sensors.find(
          (s) => s.id === body.sensorId && s.userId === user.id
        );
        if (!sensor) {
          return NextResponse.json(
            { error: "المستشعر غير موجود" },
            { status: 404 }
          );
        }
        const commenterName = String(
          body.commenterName || "عميل محتمل جديد"
        ).trim();
        const commentText = String(
          body.commentText || "لو سمحت ممكن السعر والتفاصيل؟"
        ).trim();

        const matched =
          sensor.matchAllComments ||
          sensor.keywords.some((kw) =>
            commentText.toLowerCase().includes(kw.toLowerCase())
          );

        if (!matched) {
          return NextResponse.json(
            {
              error: `التعليق لم يحتوِ على أي من الكلمات المفتاحية (${sensor.keywords.join("، ")}).`,
            },
            { status: 400 }
          );
        }

        const chosenPublic =
          sensor.publicReplies[
            sensor.triggeredCount % Math.max(1, sensor.publicReplies.length)
          ] || "تم الرد على الخاص 📩";
        const personalizedDm = sensor.privateDmReply.replace(
          /\{\{name\}\}/g,
          commenterName
        );

        sensor.triggeredCount += 1;
        if (sensor.autoSaveLead) {
          sensor.leadsCaptured += 1;
          db.leads.unshift({
            id: `ld_${Date.now()}`,
            userId: user.id,
            name: commenterName,
            phoneOrHandle: `${sensor.platform}.com/${commenterName.replace(/\s+/g, ".")}`,
            source: sensor.name,
            platform: sensor.platform,
            notes: `تعليق: "${commentText}"`,
            createdAt: new Date().toISOString(),
          });
        }

        sensor.recentLogs.unshift({
          id: `slog_${Date.now()}`,
          commenterName,
          commentText,
          publicReplySent: chosenPublic,
          privateDmSent: personalizedDm,
          leadSaved: sensor.autoSaveLead,
          timestamp: "الآن",
        });

        db.conversations.unshift({
          id: `conv_${Date.now()}`,
          userId: user.id,
          platform: sensor.platform,
          channelName: sensor.pageName,
          contactName: commenterName,
          contactHandle: `@${commenterName.replace(/\s+/g, "_")}`,
          botAutoReply: true,
          linkedBotId: db.bots.find((b) => b.userId === user.id)?.id || null,
          unreadCount: 1,
          tags: ["مستشعر التعليقات", "تلقائي"],
          lastMessageAt: "الآن",
          messages: [
            {
              id: `m_${Date.now()}_1`,
              sender: "contact",
              text: `[تعليق على منشور]: ${commentText}`,
              timestamp: new Date().toTimeString().slice(0, 5),
            },
            {
              id: `m_${Date.now()}_2`,
              sender: "bot",
              text: personalizedDm,
              timestamp: new Date().toTimeString().slice(0, 5),
              providerMeta: `Comment Sensor • ${sensor.name}`,
            },
          ],
        });
        break;
      }

      case "create_post": {
        const isPublishNow = body.publishNow === true;
        const fullText = [
          String(body.content || "").trim(),
          String(body.hashtags || "").trim(),
        ]
          .filter(Boolean)
          .join("\n\n");
        const imageUrl = String(body.imageUrl || "").trim() || undefined;
        const telegramChatId = String(body.telegramChatId || "").trim() || undefined;

        const targetIds: string[] = Array.isArray(body.targetAccountIds)
          ? body.targetAccountIds
          : [];
        const targetAccounts = db.socialAccounts.filter(
          (a) => a.userId === user.id && targetIds.includes(a.id)
        );

        const externalPostIds: string[] = [];

        if (isPublishNow && targetAccounts.length > 0) {
          for (const acc of targetAccounts) {
            if (acc.mode === "live_meta" || acc.mode === "live_telegram") {
              const extId = await publishToRealAccount({
                account: acc,
                text: fullText,
                imageUrl,
                telegramChatId,
              });
              externalPostIds.push(`${acc.platform}:${extId}`);
            }
          }
          if (externalPostIds.length > 0) {
            feedbackMsg = `تم النشر الفعلي المباشر على الحسابات الحقيقية (${externalPostIds.join(" ، ")})!`;
          }
        }

        const platforms =
          targetAccounts.length > 0
            ? Array.from(
                new Set(
                  targetAccounts.map(
                    (a) => a.platform as "facebook" | "instagram" | "telegram"
                  )
                )
              )
            : Array.isArray(body.platforms) && body.platforms.length > 0
              ? body.platforms
              : ["facebook", "instagram"];

        db.posts.unshift({
          id: `pst_${Date.now()}`,
          userId: user.id,
          platforms,
          accountNames:
            targetAccounts.length > 0
              ? targetAccounts.map((a) => a.name)
              : ["الصفحة الرسمية"],
          targetAccountIds: targetIds,
          content: String(body.content || "").trim(),
          hashtags: String(body.hashtags || "").trim(),
          mediaType: imageUrl ? "image" : "none",
          mediaLabel: imageUrl || String(body.mediaLabel || "منشور نصي").trim(),
          imageUrl,
          externalPostIds,
          status: isPublishNow ? "published" : "scheduled",
          scheduledFor: isPublishNow
            ? "نُشر للتو"
            : String(body.scheduledFor || "2026-12-25 18:00"),
          likesCount: 0,
          commentsCount: 0,
          createdAt: new Date().toISOString(),
        });
        break;
      }

      case "publish_post_now": {
        const post = db.posts.find(
          (p) => p.id === body.postId && p.userId === user.id
        );
        if (post) {
          post.status = "published";
          post.scheduledFor = "نُشر للتو";
        }
        break;
      }

      case "delete_post": {
        db.posts = db.posts.filter(
          (p) => !(p.id === body.postId && p.userId === user.id)
        );
        break;
      }

      // ================= COUPON REDEMPTION & PROFILE =================
      case "redeem_coupon": {
        const code = String(body.code || "").trim().toUpperCase();
        const coupon = db.coupons.find(
          (c) => c.code.toUpperCase() === code && c.active
        );
        if (!coupon || coupon.usedCount >= coupon.maxUses) {
          return NextResponse.json(
            { error: "كود الكوبون غير صحيح أو مستنفد بالكامل." },
            { status: 400 }
          );
        }
        coupon.usedCount += 1;
        applyPlanLimitsToUser(
          user,
          coupon.plan,
          coupon.duration,
          coupon.bonusPoints,
          db
        );
        break;
      }

      case "update_profile": {
        if (body.name) user.name = String(body.name).trim();
        if (body.businessName)
          user.businessName = String(body.businessName).trim();
        if (body.phone !== undefined) user.phone = String(body.phone).trim();
        if (body.geminiApiKey !== undefined) {
          user.geminiApiKey = String(body.geminiApiKey).trim();
        }
        if (body.openaiApiKey !== undefined) {
          user.openaiApiKey = String(body.openaiApiKey).trim();
        }
        break;
      }

      // ================= SUPER ADMIN PANEL =================
      case "admin_create_coupon": {
        if (user.role !== "admin") {
          return NextResponse.json(
            { error: "صلاحيات مدير فقط" },
            { status: 403 }
          );
        }
        const plan = (body.plan as PlanTier) || "Basic";
        const duration = (body.duration as BillingDuration) || "6m";
        const rawCode =
          String(body.code || "").trim().toUpperCase() ||
          `NX-${plan.toUpperCase()}-${Math.random()
            .toString(36)
            .slice(2, 7)
            .toUpperCase()}`;

        db.coupons.unshift({
          id: `cpn_${Date.now()}`,
          code: rawCode,
          plan,
          duration,
          bonusPoints:
            Number(body.bonusPoints) ||
            db.settings.plans[plan].points[duration],
          maxUses: Math.max(1, Number(body.maxUses || 1)),
          usedCount: 0,
          active: true,
          note: String(body.note || "").trim(),
          createdAt: new Date().toISOString(),
        });
        break;
      }

      case "admin_delete_coupon": {
        if (user.role !== "admin") {
          return NextResponse.json(
            { error: "صلاحيات مدير فقط" },
            { status: 403 }
          );
        }
        db.coupons = db.coupons.filter((c) => c.id !== body.couponId);
        break;
      }

      case "admin_update_user": {
        if (user.role !== "admin") {
          return NextResponse.json(
            { error: "صلاحيات مدير فقط" },
            { status: 403 }
          );
        }
        const target = db.users.find((u) => u.id === body.targetUserId);
        if (target) {
          if (body.addPoints) {
            target.points += Number(body.addPoints);
          }
          if (body.plan) {
            const p = body.plan as PlanTier;
            const cfg = db.settings.plans[p];
            target.plan = p;
            target.maxBots = cfg.maxBots;
            target.maxChannels = cfg.maxChannels;
            target.maxSensors = cfg.maxSensors;
          }
          if (body.expiresAt) {
            target.expiresAt = String(body.expiresAt);
          }
        }
        break;
      }

      case "admin_update_settings": {
        if (user.role !== "admin") {
          return NextResponse.json(
            { error: "صلاحيات مدير فقط" },
            { status: 403 }
          );
        }
        const s = db.settings;
        if (body.brandNameAr !== undefined) s.brandNameAr = String(body.brandNameAr).trim();
        if (body.brandNameEn !== undefined) s.brandNameEn = String(body.brandNameEn).trim();
        if (body.taglineAr !== undefined) s.taglineAr = String(body.taglineAr).trim();
        if (body.taglineEn !== undefined) s.taglineEn = String(body.taglineEn).trim();
        if (body.heroTitleAr !== undefined) s.heroTitleAr = String(body.heroTitleAr).trim();
        if (body.heroTitleEn !== undefined) s.heroTitleEn = String(body.heroTitleEn).trim();
        if (body.heroSubtitleAr !== undefined) s.heroSubtitleAr = String(body.heroSubtitleAr).trim();
        if (body.heroSubtitleEn !== undefined) s.heroSubtitleEn = String(body.heroSubtitleEn).trim();
        if (body.footerTextAr !== undefined) s.footerTextAr = String(body.footerTextAr).trim();
        if (body.footerTextEn !== undefined) s.footerTextEn = String(body.footerTextEn).trim();

        if (body.salesWhatsapp !== undefined) {
          s.salesWhatsapp = String(body.salesWhatsapp).replace(/[^\d]/g, "");
        }
        if (body.supportWhatsapp !== undefined) {
          s.supportWhatsapp = String(body.supportWhatsapp).replace(/[^\d]/g, "");
        }
        if (body.contactPhone !== undefined) s.contactPhone = String(body.contactPhone).trim();
        if (body.contactEmail !== undefined) s.contactEmail = String(body.contactEmail).trim();
        if (body.youtubeUrl !== undefined) s.youtubeUrl = String(body.youtubeUrl).trim();
        if (body.facebookUrl !== undefined) s.facebookUrl = String(body.facebookUrl).trim();
        if (body.instagramUrl !== undefined) s.instagramUrl = String(body.instagramUrl).trim();
        if (body.telegramUrl !== undefined) s.telegramUrl = String(body.telegramUrl).trim();

        if (body.sectionsVisibility && typeof body.sectionsVisibility === "object") {
          s.sectionsVisibility = { ...s.sectionsVisibility, ...body.sectionsVisibility };
        }
        if (body.enabledModules && typeof body.enabledModules === "object") {
          s.enabledModules = { ...s.enabledModules, ...body.enabledModules };
        }
        if (Array.isArray(body.featureCards)) {
          s.featureCards = body.featureCards;
        }
        if (Array.isArray(body.academyCourses)) {
          s.academyCourses = body.academyCourses;
        }
        if (Array.isArray(body.faqItems)) {
          s.faqItems = body.faqItems;
        }
        if (body.currencyRates && typeof body.currencyRates === "object") {
          s.currencyRates = { ...s.currencyRates, ...body.currencyRates };
        } else if (body.egpRate) {
          s.currencyRates.EGP = Number(body.egpRate);
        }
        if (body.plans && typeof body.plans === "object") {
          s.plans = body.plans;
        }
        if (body.metaAppId !== undefined) {
          s.metaAppId = String(body.metaAppId).trim();
        }
        if (
          body.metaAppSecret !== undefined &&
          body.metaAppSecret !== "••••••••" &&
          String(body.metaAppSecret).trim() !== ""
        ) {
          s.metaAppSecret = String(body.metaAppSecret).trim();
        }
        if (body.metaWebhookVerifyToken !== undefined) {
          s.metaWebhookVerifyToken = String(body.metaWebhookVerifyToken).trim();
        }
        if (body.publicBaseUrl !== undefined) {
          s.publicBaseUrl = String(body.publicBaseUrl).trim();
        }
        feedbackMsg = "تم حفظ وتحديث إعدادات ومحتوى الموقع بالكامل فوراً!";
        break;
      }

      default:
        return NextResponse.json({ error: "إجراء غير معروف" }, { status: 400 });
    }

    await writeDb(db);
    return NextResponse.json(
      buildWorkspaceSnapshot(user.id, db, feedbackMsg)
    );
  } catch (err) {
    console.error("Workspace API error:", err);
    const msg =
      err instanceof Error ? err.message : "حدث خطأ أثناء تنفيذ العملية";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
