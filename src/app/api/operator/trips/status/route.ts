import { NextRequest, NextResponse } from "next/server";
import type { OperatorTripStatus } from "@/types/portal";
import { updateOperatorTripStatus } from "@/services/operator.service";

const TRIP_STATUSES: OperatorTripStatus[] = [
  "SCHEDULED",
  "BOARDING",
  "ON_ROUTE",
  "COMPLETED",
  "CANCELLED",
];
const UUID_PATTERN =
  /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function isOperatorTripStatus(value: unknown): value is OperatorTripStatus {
  return (
    typeof value === "string" &&
    TRIP_STATUSES.some((status) => status === value)
  );
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Yêu cầu không phải JSON hợp lệ." }, { status: 400 });
  }

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return NextResponse.json({ error: "Thiếu thông tin chuyến xe." }, { status: 400 });
  }

  const record = body as Record<string, unknown>;
  const tripId = record.tripId;
  const nextStatus = record.status;
  if (typeof tripId !== "string" || !UUID_PATTERN.test(tripId)) {
    return NextResponse.json({ error: "Mã chuyến xe không hợp lệ." }, { status: 400 });
  }
  if (!isOperatorTripStatus(nextStatus)) {
    return NextResponse.json({ error: "Trạng thái chuyến xe không hợp lệ." }, { status: 400 });
  }

  const result = await updateOperatorTripStatus(tripId, nextStatus);
  if (result.status === "error") {
    return NextResponse.json(
      { error: result.message },
      { status: result.httpStatus }
    );
  }

  return NextResponse.json({ status: result.tripStatus });
}
