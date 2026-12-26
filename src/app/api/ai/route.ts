import { NextResponse } from "next/server";
import { getCurrentUser, readDb, writeDb } from "@/lib/db";
import {
  generateBotReply,
  generateSocialMarketingPost,
} from "@/lib/ai-engine";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { action } = body as { action: string };
    const db = await readDb();

    if (action === "simulate_bot_chat") {
      const botId = String(body.botId || "");
      const message = String(body.message || "").trim();
      const bot = db.bots.find((b) => b.id === botId && b.userId === user.id);

      if (!bot) {
        return NextResponse.json({ error: "البوت غير موجود" }, { status: 404 });
      }

      const result = await generateBotReply({
        bot,
        userMessage: message,
        geminiApiKey: user.geminiApiKey,
        openaiApiKey: user.openaiApiKey,
      });

      bot.messagesHandled += 1;
      await writeDb(db);

      return NextResponse.json(result);
    }

    if (action === "generate_post_copy") {
      const topic = String(body.topic || "").trim();
      const tone = (body.tone as "sales" | "engaging" | "professional") || "sales";
      const triggerKeyword = String(body.triggerKeyword || "تفاصيل").trim();

      if (!topic) {
        return NextResponse.json(
          { error: "يرجى كتابة موضوع المنشور أولاً" },
          { status: 400 }
        );
      }

      const generated = await generateSocialMarketingPost({
        topic,
        tone,
        triggerKeyword,
        geminiApiKey: user.geminiApiKey,
      });

      return NextResponse.json(generated);
    }

    return NextResponse.json({ error: "إجراء غير مدعوم" }, { status: 400 });
  } catch (err) {
    console.error("AI route error:", err);
    return NextResponse.json({ error: "فشل تنفيذ طلب الذكاء الاصطناعي" }, { status: 500 });
  }
}
