import { NextRequest, NextResponse } from "next/server";
import { createOperatorRoute } from "@/services/operator.service";

const UUID_PATTERN =
  /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function isText(value: unknown, maxLength: number): value is string {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    value.trim().length <= maxLength
  );
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Yêu cầu không phải JSON hợp lệ." },
      { status: 400 }
    );
  }

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return NextResponse.json(
      { error: "Thiếu thông tin tuyến đường." },
      { status: 400 }
    );
  }

  const record = body as Record<string, unknown>;
  if (
    typeof record.departureLocationId !== "string" ||
    !UUID_PATTERN.test(record.departureLocationId) ||
    typeof record.destinationLocationId !== "string" ||
    !UUID_PATTERN.test(record.destinationLocationId) ||
    !isText(record.departureStationName, 120) ||
    !isText(record.departureAddress, 250) ||
    !isText(record.destinationStationName, 120) ||
    !isText(record.destinationAddress, 250) ||
    typeof record.estimatedDurationMinutes !== "number" ||
    !Number.isSafeInteger(record.estimatedDurationMinutes) ||
    record.estimatedDurationMinutes <= 0 ||
    typeof record.basePrice !== "number" ||
    !Number.isSafeInteger(record.basePrice) ||
    record.basePrice <= 0
  ) {
    return NextResponse.json(
      { error: "Vui lòng nhập đầy đủ thông tin tuyến đường hợp lệ." },
      { status: 400 }
    );
  }

  const result = await createOperatorRoute({
    departureLocationId: record.departureLocationId,
    destinationLocationId: record.destinationLocationId,
    departureStationName: record.departureStationName,
    departureAddress: record.departureAddress,
    destinationStationName: record.destinationStationName,
    destinationAddress: record.destinationAddress,
    estimatedDurationMinutes: record.estimatedDurationMinutes,
    basePrice: record.basePrice,
  });
  if (result.status === "error") {
    return NextResponse.json(
      { error: result.message },
      { status: result.httpStatus }
    );
  }

  return NextResponse.json({ routeId: result.routeId });
}
