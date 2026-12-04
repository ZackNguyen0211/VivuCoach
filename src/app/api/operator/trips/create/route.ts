import { NextRequest, NextResponse } from "next/server";
import { createOperatorTrip } from "@/services/operator.service";

const UUID_PATTERN =
  /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const LOCAL_DATE_TIME_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

function isValidLocalDateTime(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = LOCAL_DATE_TIME_PATTERN.exec(value);
  if (!match) return false;

  const [, yearText, monthText, dayText, hourText, minuteText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();

  return (
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    day <= daysInMonth &&
    hour >= 0 &&
    hour <= 23 &&
    minute >= 0 &&
    minute <= 59
  );
}

function toVietnamIsoDateTime(value: string) {
  return new Date(`${value}:00+07:00`).toISOString();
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
      { error: "Thiếu thông tin chuyến xe." },
      { status: 400 }
    );
  }

  const record = body as Record<string, unknown>;
  const { routeId, coachId, departureDateTime, arrivalDateTime, ticketPrice } =
    record;

  if (
    typeof routeId !== "string" ||
    !UUID_PATTERN.test(routeId) ||
    typeof coachId !== "string" ||
    !UUID_PATTERN.test(coachId)
  ) {
    return NextResponse.json(
      { error: "Vui lòng chọn tuyến đường và xe hợp lệ." },
      { status: 400 }
    );
  }
  if (
    !isValidLocalDateTime(departureDateTime) ||
    !isValidLocalDateTime(arrivalDateTime)
  ) {
    return NextResponse.json(
      { error: "Ngày và giờ khởi hành, đến không hợp lệ." },
      { status: 400 }
    );
  }

  const departureTime = toVietnamIsoDateTime(departureDateTime);
  const arrivalTime = toVietnamIsoDateTime(arrivalDateTime);
  if (new Date(departureTime).getTime() <= Date.now()) {
    return NextResponse.json(
      { error: "Thời gian khởi hành phải ở tương lai." },
      { status: 400 }
    );
  }
  if (new Date(arrivalTime).getTime() <= new Date(departureTime).getTime()) {
    return NextResponse.json(
      { error: "Thời gian đến phải sau thời gian khởi hành." },
      { status: 400 }
    );
  }
  if (
    typeof ticketPrice !== "number" ||
    !Number.isSafeInteger(ticketPrice) ||
    ticketPrice <= 0 ||
    ticketPrice > 9_999_999_999
  ) {
    return NextResponse.json(
      { error: "Giá vé phải là số nguyên dương hợp lệ." },
      { status: 400 }
    );
  }

  const result = await createOperatorTrip({
    routeId,
    coachId,
    departureTime,
    arrivalTime,
    ticketPrice,
  });
  if (result.status === "error") {
    return NextResponse.json(
      { error: result.message },
      { status: result.httpStatus }
    );
  }

  return NextResponse.json({
    tripId: result.tripId,
    tripCode: result.tripCode,
    status: "SCHEDULED",
  });
}
