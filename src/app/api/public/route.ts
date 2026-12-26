import { NextResponse } from "next/server";
import { readDb, getCurrentUser } from "@/lib/db";

export async function GET() {
  const db = await readDb();
  const user = await getCurrentUser();
  return NextResponse.json({
    settings: db.settings,
    currentUser: user
      ? {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          plan: user.plan,
          points: user.points,
        }
      : null,
  });
}
