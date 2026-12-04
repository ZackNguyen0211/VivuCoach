import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseAuthClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabaseAuthClient();
  if (!supabase) {
    return NextResponse.json({ error: "Authentication unavailable" }, { status: 503 });
  }

  const body = await request.json();
  const bookingCode = typeof body.bookingCode === "string" ? body.bookingCode.trim() : "";
  if (!bookingCode) {
    return NextResponse.json({ error: "Booking code is required" }, { status: 400 });
  }

  const { data, error } = await supabase.rpc("confirm_cash_booking", {
    p_booking_code: bookingCode,
  });
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 409 });
  }

  return NextResponse.json({ status: data });
}
