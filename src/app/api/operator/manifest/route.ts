import { NextRequest, NextResponse } from "next/server";
import { getOperatorBookingConfirmations } from "@/services/operator.service";

export async function GET(request: NextRequest) {
  const tripId = request.nextUrl.searchParams.get("tripId") || undefined;
  const result = await getOperatorBookingConfirmations(tripId);

  if (result.status === "error") {
    return NextResponse.json(
      { error: result.message },
      { status: result.httpStatus }
    );
  }

  return NextResponse.json({ bookings: result.bookings });
}
