import { NextRequest, NextResponse } from "next/server";
import type { CoachType } from "@/types/home";
import { createOperatorCoach } from "@/services/operator.service";

const COACH_TYPES: CoachType[] = [
  "LIMOUSINE_22",
  "SLEEPER_36",
  "SEATER_45",
];

function isCoachType(value: unknown): value is CoachType {
  return (
    typeof value === "string" &&
    COACH_TYPES.some((coachType) => coachType === value)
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
      { error: "Thiếu thông tin xe." },
      { status: 400 }
    );
  }

  const record = body as Record<string, unknown>;
  const licensePlate =
    typeof record.licensePlate === "string" ? record.licensePlate.trim() : "";
  if (
    licensePlate.length < 5 ||
    licensePlate.length > 20 ||
    !isCoachType(record.coachType)
  ) {
    return NextResponse.json(
      { error: "Vui lòng nhập biển số và loại xe hợp lệ." },
      { status: 400 }
    );
  }

  const result = await createOperatorCoach({
    licensePlate,
    coachType: record.coachType,
  });
  if (result.status === "error") {
    return NextResponse.json(
      { error: result.message },
      { status: result.httpStatus }
    );
  }

  return NextResponse.json({ coachId: result.coachId });
}
