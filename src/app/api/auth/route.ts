import { NextResponse } from "next/server";
import crypto from "crypto";
import {
  readDb,
  writeDb,
  SESSION_COOKIE,
  addDurationToDate,
  ensureStarterDataForUser,
} from "@/lib/db";
import type { User } from "@/types/platform";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action } = body as { action: string };
    const db = readDb();

    if (action === "logout") {
      const res = NextResponse.json({ ok: true });
      res.cookies.delete(SESSION_COOKIE);
      return res;
    }

    if (action === "login") {
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");

      const user = db.users.find(
        (u) => u.email.toLowerCase() === email && u.password === password
      );
      if (!user) {
        return NextResponse.json(
          { error: "بيانات البريد الإلكتروني أو كلمة المرور غير صحيحة." },
          { status: 401 }
        );
      }

      ensureStarterDataForUser(user.id, db);
      const token = crypto.randomBytes(24).toString("hex");
      db.sessions[token] = user.id;
      writeDb(db);

      const res = NextResponse.json({ ok: true, role: user.role });
      res.cookies.set(SESSION_COOKIE, token, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
      });
      return res;
    }

    if (action === "register") {
      const name = String(body.name || "").trim();
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      const businessName = String(body.businessName || name).trim();
      const phone = String(body.phone || "").trim();
      const couponCode = String(body.couponCode || "").trim().toUpperCase();

      if (!name || !email || !password || !couponCode) {
        return NextResponse.json(
          { error: "يرجى إدخال جميع الحقول وكود الكوبون للتفعيل." },
          { status: 400 }
        );
      }

      if (db.users.some((u) => u.email.toLowerCase() === email)) {
        return NextResponse.json(
          { error: "هذا البريد الإلكتروني مسجل بالفعل." },
          { status: 400 }
        );
      }

      const coupon = db.coupons.find(
        (c) => c.code.toUpperCase() === couponCode && c.active
      );
      if (!coupon || coupon.usedCount >= coupon.maxUses) {
        return NextResponse.json(
          {
            error:
              "كود الكوبون غير صالح أو منتهي الاستخدام. تواصل مع المبيعات عبر واتساب للحصول على كود تفعيل.",
          },
          { status: 400 }
        );
      }

      coupon.usedCount += 1;
      const planCfg = db.settings.plans[coupon.plan];
      const newUser: User = {
        id: `usr_${Date.now()}`,
        name,
        email,
        password,
        role: "user",
        businessName: businessName || `${name} للتسويق`,
        phone,
        plan: coupon.plan,
        expiresAt: addDurationToDate(null, coupon.duration),
        points:
          coupon.bonusPoints > 0
            ? coupon.bonusPoints
            : planCfg.points[coupon.duration],
        maxBots: planCfg.maxBots,
        maxChannels: planCfg.maxChannels,
        maxSensors: planCfg.maxSensors,
        geminiApiKey: "",
        openaiApiKey: "",
        createdAt: new Date().toISOString(),
      };

      db.users.push(newUser);
      ensureStarterDataForUser(newUser.id, db);

      const token = crypto.randomBytes(24).toString("hex");
      db.sessions[token] = newUser.id;
      writeDb(db);

      const res = NextResponse.json({ ok: true, role: newUser.role });
      res.cookies.set(SESSION_COOKIE, token, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
      });
      return res;
    }

    return NextResponse.json({ error: "عملية غير معروفة" }, { status: 400 });
  } catch (err) {
    console.error("Auth error:", err);
    return NextResponse.json({ error: "حدث خطأ في الخادم" }, { status: 500 });
  }
}
