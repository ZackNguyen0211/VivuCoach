import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseAuthClient } from "@/lib/supabase/server";

const APPLICATION_ID_PATTERN =
  /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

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
      { error: "Thiếu thông tin hồ sơ cần xét duyệt." },
      { status: 400 }
    );
  }

  const record = body as Record<string, unknown>;
  const applicationId = record.applicationId;
  const decision = record.decision;
  if (
    typeof applicationId !== "string" ||
    !APPLICATION_ID_PATTERN.test(applicationId)
  ) {
    return NextResponse.json(
      { error: "Mã hồ sơ không hợp lệ." },
      { status: 400 }
    );
  }
  if (decision !== "APPROVED" && decision !== "REJECTED") {
    return NextResponse.json(
      { error: "Quyết định xét duyệt không hợp lệ." },
      { status: 400 }
    );
  }

  const supabase = await createServerSupabaseAuthClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Dịch vụ Supabase hiện chưa được cấu hình." },
      { status: 503 }
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json(
      { error: "Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại." },
      { status: 401 }
    );
  }

  const { data: profile, error: profileError } = await supabase
    .from("users")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError) {
    console.error("Partner application reviewer lookup failed:", profileError.message);
    return NextResponse.json(
      { error: "Không thể xác minh quyền quản trị." },
      { status: 500 }
    );
  }
  if (profile?.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Bạn không có quyền xét duyệt hồ sơ nhà xe." },
      { status: 403 }
    );
  }

  const { data, error } = await supabase.rpc(
    "review_admin_partner_application",
    {
      p_application_id: applicationId,
      p_decision: decision,
    }
  );
  if (error) {
    console.error("Partner application review failed:", error.message);
    const status = error.message.includes("no longer pending") ? 409 : 400;
    return NextResponse.json(
      { error: error.message },
      { status }
    );
  }

  return NextResponse.json({
    status: decision,
    applicationId: data,
  });
}
