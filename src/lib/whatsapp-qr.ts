import path from "path";
import os from "os";
import fs from "fs";
import pino from "pino";
import QRCode from "qrcode";
import {
  makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  type WASocket,
} from "@whiskeysockets/baileys";
import { readDb, writeDb } from "@/lib/db";
import { generateBotReply } from "@/lib/ai-engine";

export interface QrSessionState {
  channelId: string;
  userId: string;
  status: "starting" | "qr_ready" | "connected" | "disconnected" | "error";
  qrDataUrl: string | null;
  connectedPhone: string | null;
  connectedName: string | null;
  lastError: string | null;
  sock: WASocket | null;
}

declare global {
  // eslint-disable-next-line no-var
  var __nexusWaSessions: Map<string, QrSessionState> | undefined;
}

function getSessionsMap(): Map<string, QrSessionState> {
  if (!globalThis.__nexusWaSessions) {
    globalThis.__nexusWaSessions = new Map<string, QrSessionState>();
  }
  return globalThis.__nexusWaSessions;
}

function getSessionAuthDir(channelId: string): string {
  const isServerless = Boolean(
    process.env.VERCEL ||
      process.env.NETLIFY ||
      process.env.AWS_LAMBDA_FUNCTION_NAME
  );
  const baseDir = isServerless
    ? path.join(os.tmpdir(), "nexus-marketing-data")
    : path.join(process.cwd(), "data");
  return path.join(baseDir, "wa-sessions", channelId);
}

function jidToDisplayPhone(jid?: string | null): string {
  if (!jid) return "";
  const raw = jid.split("@")[0].split(":")[0].replace(/[^\d]/g, "");
  return raw ? `+${raw}` : jid;
}

function phoneToJid(phoneOrJid: string): string {
  if (phoneOrJid.includes("@s.whatsapp.net") || phoneOrJid.includes("@lid")) {
    return phoneOrJid;
  }
  let digits = phoneOrJid.replace(/[^\d]/g, "");
  // Convenience for Egyptian local numbers starting with 01...
  if (digits.length === 11 && digits.startsWith("01")) {
    digits = `2${digits}`;
  }
  return `${digits}@s.whatsapp.net`;
}

export function getQrSessionStatus(channelId: string) {
  const s = getSessionsMap().get(channelId);
  if (!s) {
    return {
      status: "disconnected" as const,
      qrDataUrl: null,
      connectedPhone: null,
      connectedName: null,
      lastError: null,
    };
  }
  return {
    status: s.status,
    qrDataUrl: s.qrDataUrl,
    connectedPhone: s.connectedPhone,
    connectedName: s.connectedName,
    lastError: s.lastError,
  };
}

export async function startOrGetQrSession(params: {
  channelId: string;
  userId: string;
  forceNew?: boolean;
}) {
  const { channelId, userId, forceNew } = params;
  const sessions = getSessionsMap();
  const existing = sessions.get(channelId);

  if (existing && !forceNew && (existing.status === "connected" || existing.status === "qr_ready" || existing.status === "starting")) {
    return getQrSessionStatus(channelId);
  }

  if (existing?.sock) {
    try {
      existing.sock.end(undefined);
    } catch {
      // ignore
    }
  }

  const authDir = getSessionAuthDir(channelId);
  if (forceNew && fs.existsSync(authDir)) {
    fs.rmSync(authDir, { recursive: true, force: true });
  }
  fs.mkdirSync(authDir, { recursive: true });

  const sessionState: QrSessionState = {
    channelId,
    userId,
    status: "starting",
    qrDataUrl: null,
    connectedPhone: null,
    connectedName: null,
    lastError: null,
    sock: null,
  };
  sessions.set(channelId, sessionState);

  try {
    const { state, saveCreds } = await useMultiFileAuthState(authDir);
    let version: [number, number, number] = [2, 3000, 1017531287];
    try {
      const latest = await fetchLatestBaileysVersion();
      if (latest?.version) version = latest.version;
    } catch {
      // fallback version
    }

    const sock = makeWASocket({
      version,
      auth: state,
      printQRInTerminal: false,
      logger: pino({ level: "silent" }),
      browser: ["NexusTasks AI CRM", "Chrome", "122.0.0"],
      syncFullHistory: false,
      markOnlineOnConnect: false,
    });

    sessionState.sock = sock;
    sock.ev.on("creds.update", saveCreds);

    sock.ev.on("connection.update", async (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        try {
          sessionState.qrDataUrl = await QRCode.toDataURL(qr, {
            margin: 1,
            width: 280,
          });
          sessionState.status = "qr_ready";
        } catch (err) {
          sessionState.lastError = String(err);
        }
      }

      if (connection === "open") {
        const realPhone = jidToDisplayPhone(sock.user?.id);
        sessionState.status = "connected";
        sessionState.qrDataUrl = null;
        sessionState.connectedPhone = realPhone;
        sessionState.connectedName = sock.user?.name || "WhatsApp Linked";

        // Persist channel connected state in DB
        const db = await readDb();
        const ch = db.whatsappChannels.find((c) => c.id === channelId);
        if (ch) {
          ch.status = "connected";
          if (realPhone) ch.phoneNumber = realPhone;
          await writeDb(db);
        }
      }

      if (connection === "close") {
        const statusCode = (
          lastDisconnect?.error as { output?: { statusCode?: number } } | undefined
        )?.output?.statusCode;
        const shouldReconnect = statusCode !== DisconnectReason.loggedOut;

        if (shouldReconnect) {
          setTimeout(() => {
            startOrGetQrSession({ channelId, userId }).catch(() => {});
          }, 2500);
        } else {
          sessionState.status = "disconnected";
          sessionState.qrDataUrl = null;
          if (fs.existsSync(authDir)) {
            fs.rmSync(authDir, { recursive: true, force: true });
          }
          const db = await readDb();
          const ch = db.whatsappChannels.find((c) => c.id === channelId);
          if (ch) {
            ch.status = "disconnected";
            await writeDb(db);
          }
        }
      }
    });

    // Real Incoming WhatsApp Messages -> Unified Inbox + AI RAG Auto-Reply!
    sock.ev.on("messages.upsert", async ({ messages, type }) => {
      if (type !== "notify") return;

      for (const msg of messages) {
        if (!msg.message || msg.key.fromMe) continue;
        const remoteJid = msg.key.remoteJid;
        if (
          !remoteJid ||
          remoteJid.endsWith("@g.us") ||
          remoteJid === "status@broadcast"
        ) {
          continue;
        }

        const text =
          msg.message.conversation ||
          msg.message.extendedTextMessage?.text ||
          msg.message.imageMessage?.caption ||
          msg.message.videoMessage?.caption ||
          "";

        if (!text.trim()) continue;

        const db = await readDb();
        const channel = db.whatsappChannels.find((c) => c.id === channelId);
        if (!channel) continue;
        const owner = db.users.find((u) => u.id === channel.userId);
        if (!owner) continue;

        const senderPhone = jidToDisplayPhone(remoteJid);
        const senderName = msg.pushName || senderPhone;
        const nowStr = new Date().toTimeString().slice(0, 5);

        let conv = db.conversations.find(
          (c) =>
            c.userId === owner.id &&
            c.externalPeerId === remoteJid &&
            c.channelAccountId === channel.id
        );

        if (!conv) {
          conv = {
            id: `conv_wa_${Date.now()}`,
            userId: owner.id,
            platform: "whatsapp",
            channelName: channel.name,
            channelAccountId: channel.id,
            externalPeerId: remoteJid,
            contactName: senderName,
            contactHandle: senderPhone,
            botAutoReply: Boolean(channel.linkedBotId),
            linkedBotId: channel.linkedBotId,
            unreadCount: 1,
            tags: ["واتساب مباشر QR"],
            lastMessageAt: "الآن",
            messages: [],
          };
          db.conversations.unshift(conv);

          if (!db.leads.some((l) => l.userId === owner.id && l.phoneOrHandle === senderPhone)) {
            db.leads.unshift({
              id: `ld_wa_${Date.now()}`,
              userId: owner.id,
              name: senderName,
              phoneOrHandle: senderPhone,
              source: channel.name,
              platform: "whatsapp",
              notes: `رسالة واردة: ${text.slice(0, 80)}`,
              createdAt: new Date().toISOString(),
            });
          }
        } else {
          conv.unreadCount += 1;
          conv.lastMessageAt = "الآن";
        }

        conv.messages.push({
          id: `m_in_${Date.now()}`,
          sender: "contact",
          text,
          timestamp: nowStr,
        });

        // Auto-reply using linked Global AI Bot!
        if (conv.botAutoReply) {
          const bot =
            db.bots.find((b) => b.id === (conv?.linkedBotId || channel.linkedBotId) && b.status === "active") ||
            db.bots.find((b) => b.userId === owner.id && b.status === "active");

          if (bot) {
            try {
              const aiRes = await generateBotReply({
                bot,
                userMessage: text,
                geminiApiKey: owner.geminiApiKey,
                openaiApiKey: owner.openaiApiKey,
              });
              await sock.sendMessage(remoteJid, { text: aiRes.reply });
              conv.messages.push({
                id: `m_bot_${Date.now()}`,
                sender: "bot",
                text: aiRes.reply,
                timestamp: nowStr,
                providerMeta: `Live WA • ${aiRes.providerUsed}`,
              });
              bot.messagesHandled += 1;
              channel.messagesSent += 1;
            } catch (err) {
              console.error("Failed sending auto WA QR reply:", err);
            }
          }
        }

        await writeDb(db);
      }
    });
  } catch (err) {
    sessionState.status = "error";
    sessionState.lastError = err instanceof Error ? err.message : String(err);
  }

  return getQrSessionStatus(channelId);
}

export async function sendRealQrWhatsAppMessage(
  channelId: string,
  toPhoneOrJid: string,
  text: string
): Promise<boolean> {
  const session = getSessionsMap().get(channelId);
  if (!session?.sock || session.status !== "connected") {
    throw new Error("جلسة واتساب QR غير متصلة حالياً. يرجى مسح الـ QR أولاً.");
  }
  const jid = phoneToJid(toPhoneOrJid);
  await session.sock.sendMessage(jid, { text });
  return true;
}

export async function checkNumbersOnRealWhatsApp(
  channelId: string,
  numbers: string[]
): Promise<{ number: string; exists: boolean; jid?: string }[]> {
  const session = getSessionsMap().get(channelId);
  if (!session?.sock || session.status !== "connected") {
    throw new Error("اربط رقم واتساب عبر QR أولاً لفحص وجود الأرقام فعلياً على خوادم واتساب.");
  }

  const results: { number: string; exists: boolean; jid?: string }[] = [];
  for (const raw of numbers.slice(0, 50)) {
    try {
      const jid = phoneToJid(raw);
      const res = await session.sock.onWhatsApp(jid);
      const first = Array.isArray(res) ? res[0] : undefined;
      results.push({
        number: raw,
        exists: Boolean(first?.exists),
        jid: first?.jid,
      });
    } catch {
      results.push({ number: raw, exists: false });
    }
  }
  return results;
}

export async function disconnectQrSession(channelId: string) {
  const sessions = getSessionsMap();
  const s = sessions.get(channelId);
  if (s?.sock) {
    try {
      await s.sock.logout();
    } catch {
      try {
        s.sock.end(undefined);
      } catch {
        // ignore
      }
    }
  }
  sessions.delete(channelId);
  const authDir = getSessionAuthDir(channelId);
  if (fs.existsSync(authDir)) {
    fs.rmSync(authDir, { recursive: true, force: true });
  }
}
