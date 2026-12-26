import { NextResponse } from "next/server";
import { getCurrentUser, readDb, writeDb } from "@/lib/db";
import {
  startOrGetQrSession,
  getQrSessionStatus,
  disconnectQrSession,
  checkNumbersOnRealWhatsApp,
} from "@/lib/whatsapp-qr";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const channelId = searchParams.get("channelId") || "";
  if (!channelId) {
    return NextResponse.json({ error: "معرف القناة مطلوب" }, { status: 400 });
  }

  return NextResponse.json(getQrSessionStatus(channelId));
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { action } = body as { action: string };
    const db = await readDb();

    if (action === "start_qr") {
      let channelId = String(body.channelId || "");
      let channel = db.whatsappChannels.find(
        (c) => c.id === channelId && c.userId === user.id
      );

      if (!channel) {
        const myChannels = db.whatsappChannels.filter((c) => c.userId === user.id);
        if (myChannels.length >= user.maxChannels) {
          return NextResponse.json(
            {
              error: `وصلت للحد الأقصى للقنوات في باقتك (${user.maxChannels}).`,
            },
            { status: 400 }
          );
        }
        channelId = `wa_qr_${Date.now()}`;
        channel = {
          id: channelId,
          userId: user.id,
          name: String(body.name || "واتساب مباشر (QR Linked)").trim(),
          phoneNumber: "بانتظار مسح QR...",
          phoneNumberId: "",
          wabaId: "",
          accessToken: "",
          verifyToken: "",
          mode: "qr_baileys",
          qrSessionId: channelId,
          status: "qr_pending",
          linkedBotId:
            body.linkedBotId ||
            db.bots.find((b) => b.userId === user.id)?.id ||
            null,
          qualityRating: "GREEN",
          dailyLimit: "مباشر من الهاتف",
          messagesSent: 0,
        };
        db.whatsappChannels.unshift(channel);
        await writeDb(db);
      }

      const state = await startOrGetQrSession({
        channelId: channel.id,
        userId: user.id,
        forceNew: Boolean(body.forceNew),
      });

      return NextResponse.json({
        channelId: channel.id,
        ...state,
      });
    }

    if (action === "disconnect_qr") {
      const channelId = String(body.channelId || "");
      await disconnectQrSession(channelId);
      const ch = db.whatsappChannels.find(
        (c) => c.id === channelId && c.userId === user.id
      );
      if (ch) {
        ch.status = "disconnected";
        await writeDb(db);
      }
      return NextResponse.json({ ok: true });
    }

    if (action === "check_real_numbers") {
      const channelId = String(body.channelId || "");
      const numbers = Array.isArray(body.numbers)
        ? (body.numbers as string[])
        : [];
      const results = await checkNumbersOnRealWhatsApp(channelId, numbers);
      return NextResponse.json({ results });
    }

    return NextResponse.json({ error: "إجراء غير معروف" }, { status: 400 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "خطأ في خدمة واتساب QR";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
