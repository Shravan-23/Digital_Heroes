import { NextResponse } from "next/server";
import { getSession, updateProfile } from "@/lib/auth";

export async function PATCH(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const body = await req.json();
    const profile = await updateProfile(session.id, {
      fullName: body.fullName,
      company: body.company,
      phone: body.phone,
    });
    return NextResponse.json({ profile });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Update failed" },
      { status: 400 }
    );
  }
}
