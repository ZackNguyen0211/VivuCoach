// src/services/admin.service.ts
/* eslint-disable @typescript-eslint/no-explicit-any */

import {
  AdminOperatorRow,
  AdminPartnerApplication,
  AdminPayoutRow,
} from "@/types/portal";
import {
  createServerSupabaseAuthClient,
  createServerSupabaseClient,
} from "@/lib/supabase/server";

export type AdminDashboardMetricsResult =
  | { status: "success"; operators: AdminOperatorRow[] }
  | { status: "error"; message: string };

export type AdminPartnerApplicationsResult =
  | { status: "success"; applications: AdminPartnerApplication[] }
  | { status: "error"; message: string };

type AdminDashboardRpcRow = {
  operator_id: string;
  operator_code: string | null;
  operator_name: string;
  hotline: string | null;
  operator_status: AdminOperatorRow["status"];
  routes_count: number | string;
  active_coaches_count: number | string;
  monthly_tickets: number | string;
  monthly_gmv: number | string;
  monthly_bookings: number | string;
  confirmed_bookings: number | string;
};

type AdminUpcomingTripsRpcRow = {
  operator_id: string;
  upcoming_trips_count: number | string;
};

type AdminPartnerApplicationRpcRow = Omit<AdminPartnerApplication, "id"> & {
  application_id: string;
};

function isNumericValue(value: unknown): value is number | string {
  return (
    (typeof value === "number" && Number.isFinite(value)) ||
    (typeof value === "string" &&
      value.trim() !== "" &&
      Number.isFinite(Number(value)))
  );
}

function isAdminDashboardRpcRow(value: unknown): value is AdminDashboardRpcRow {
  if (typeof value !== "object" || value === null) return false;

  const row = value as Record<string, unknown>;
  return (
    typeof row.operator_id === "string" &&
    (row.operator_code === null || typeof row.operator_code === "string") &&
    typeof row.operator_name === "string" &&
    (row.hotline === null || typeof row.hotline === "string") &&
    (row.operator_status === "ACTIVE" ||
      row.operator_status === "INACTIVE" ||
      row.operator_status === "PENDING_APPROVAL" ||
      row.operator_status === "SUSPENDED") &&
    isNumericValue(row.routes_count) &&
    isNumericValue(row.active_coaches_count) &&
    isNumericValue(row.monthly_tickets) &&
    isNumericValue(row.monthly_gmv) &&
    isNumericValue(row.monthly_bookings) &&
    isNumericValue(row.confirmed_bookings)
  );
}

function isAdminUpcomingTripsRpcRow(
  value: unknown
): value is AdminUpcomingTripsRpcRow {
  if (typeof value !== "object" || value === null) return false;

  const row = value as Record<string, unknown>;
  return (
    typeof row.operator_id === "string" &&
    isNumericValue(row.upcoming_trips_count) &&
    Number.isSafeInteger(Number(row.upcoming_trips_count)) &&
    Number(row.upcoming_trips_count) >= 0
  );
}

function isAdminPartnerApplicationRpcRow(
  value: unknown
): value is AdminPartnerApplicationRpcRow {
  if (typeof value !== "object" || value === null) return false;

  const row = value as Record<string, unknown>;
  return (
    typeof row.application_id === "string" &&
    (row.user_id === null || typeof row.user_id === "string") &&
    typeof row.brand_name === "string" &&
    typeof row.phone === "string" &&
    typeof row.email === "string" &&
    (row.fleet_size === "1-5" ||
      row.fleet_size === "6-15" ||
      row.fleet_size === "gt15") &&
    typeof row.created_at === "string"
  );
}

export async function getAdminDashboardMetrics(): Promise<AdminDashboardMetricsResult> {
  const supabase = await createServerSupabaseAuthClient();
  if (!supabase) {
    return {
      status: "error",
      message: "Dịch vụ Supabase hiện chưa được cấu hình.",
    };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return {
      status: "error",
      message: "Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.",
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from("users")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError) {
    console.error("Admin dashboard access lookup failed:", profileError.message);
    return {
      status: "error",
      message: "Không thể xác minh quyền quản trị.",
    };
  }
  if (profile?.role !== "ADMIN") {
    return {
      status: "error",
      message: "Tài khoản hiện tại chưa được cấp quyền quản trị.",
    };
  }

  const [metricsResult, tripsResult] = await Promise.all([
    supabase.rpc("get_admin_dashboard_metrics"),
    supabase.rpc("get_admin_dashboard_upcoming_trips"),
  ]);
  if (metricsResult.error) {
    console.error(
      "Admin dashboard metrics unavailable:",
      metricsResult.error.message
    );
    return {
      status: "error",
      message: "Không thể tải dữ liệu tổng quan sàn. Hãy kiểm tra migration dashboard trên Supabase.",
    };
  }

  if (tripsResult.error) {
    console.error(
      "Admin dashboard upcoming trips unavailable:",
      tripsResult.error.message
    );
    return {
      status: "error",
      message: "Chưa triển khai thống kê chuyến sắp chạy trên Supabase. Hãy áp dụng hàm get_admin_dashboard_upcoming_trips trong migration 003.",
    };
  }

  const data = metricsResult.data;
  const tripsData = tripsResult.data;
  if (!Array.isArray(data) || !data.every(isAdminDashboardRpcRow)) {
    console.error("Admin dashboard metrics returned an unexpected data shape.");
    return {
      status: "error",
      message: "Dữ liệu dashboard chưa được cập nhật. Hãy áp dụng RPC mới trong migration 003 trên Supabase.",
    };
  }
  if (
    !Array.isArray(tripsData) ||
    !tripsData.every(isAdminUpcomingTripsRpcRow)
  ) {
    console.error(
      "Admin dashboard upcoming trips returned an unexpected data shape."
    );
    return {
      status: "error",
      message: "Dữ liệu số chuyến sắp chạy không đúng định dạng. Hãy kiểm tra RPC trong migration 003 trên Supabase.",
    };
  }

  const rows = data;
  const upcomingTripsByOperator = new Map(
    tripsData.map((row) => [
      row.operator_id,
      Number(row.upcoming_trips_count),
    ])
  );
  if (
    upcomingTripsByOperator.size !== tripsData.length ||
    upcomingTripsByOperator.size !== rows.length ||
    rows.some((row) => !upcomingTripsByOperator.has(row.operator_id))
  ) {
    console.error(
      "Admin dashboard metrics and upcoming trips returned different operators."
    );
    return {
      status: "error",
      message: "Danh sách nhà xe giữa các thống kê dashboard không khớp. Hãy kiểm tra dữ liệu và RPC trên Supabase.",
    };
  }

  const operators: AdminOperatorRow[] = [];
  for (const row of rows) {
    const upcomingTripsCount = upcomingTripsByOperator.get(row.operator_id);
    if (upcomingTripsCount === undefined) {
      console.error(
        "Admin dashboard upcoming trips omitted an operator:",
        row.operator_id
      );
      return {
        status: "error",
        message: "Thiếu số chuyến sắp chạy của một nhà xe. Hãy kiểm tra RPC trên Supabase.",
      };
    }

    operators.push({
      id: row.operator_id,
      code: row.operator_code ?? "",
      name: row.operator_name,
      hotline: row.hotline ?? "",
      routes_count: Number(row.routes_count),
      active_coaches_count: Number(row.active_coaches_count),
      upcoming_trips_count: upcomingTripsCount,
      confirmed_tickets: Number(row.monthly_tickets),
      gmv_vnd: Number(row.monthly_gmv),
      total_bookings: Number(row.monthly_bookings),
      confirmed_bookings: Number(row.confirmed_bookings),
      status: row.operator_status,
    });
  }
  return {
    status: "success",
    operators,
  };
}

export async function getAdminPendingPartnerApplications(): Promise<AdminPartnerApplicationsResult> {
  const supabase = await createServerSupabaseAuthClient();
  if (!supabase) {
    return {
      status: "error",
      message: "Dịch vụ Supabase hiện chưa được cấu hình.",
    };
  }

  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    return {
      status: "error",
      message: "Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.",
    };
  }

  const { data, error } = await supabase.rpc(
    "get_admin_pending_partner_applications"
  );
  if (error) {
    console.error("Admin partner applications unavailable:", error.message);
    return {
      status: "error",
      message:
        "Không thể tải hồ sơ đối tác đang chờ. Hãy áp dụng migration xét duyệt hồ sơ trên Supabase.",
    };
  }

  if (
    !Array.isArray(data) ||
    !data.every(isAdminPartnerApplicationRpcRow)
  ) {
    console.error(
      "Admin partner applications returned an unexpected data shape."
    );
    return {
      status: "error",
      message: "Dữ liệu hồ sơ đối tác không đúng định dạng.",
    };
  }

  return {
    status: "success",
    applications: data.map((application) => ({
      id: application.application_id,
      user_id: application.user_id,
      brand_name: application.brand_name,
      phone: application.phone,
      email: application.email,
      fleet_size: application.fleet_size,
      created_at: application.created_at,
    })),
  };
}

export async function getAdminReconciliationPayouts(): Promise<AdminPayoutRow[]> {
  const supabase = await createServerSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("admin_payouts")
      .select("id, settlement_code, operator_id, bank_info, cycle_label, total_bookings, gross_amount, platform_fee, refund_deduction, net_payout, payment_gateway_match, status, operators(name)");
    if (error) console.error("Supabase payouts unavailable:", error.message);
    if (data) {
      return data.map((payout: any) => ({
        id: payout.id,
        settlement_code: payout.settlement_code,
        operator_name: payout.operators?.name || "Nhà xe",
        bank_info: payout.bank_info,
        cycle_label: payout.cycle_label,
        total_bookings: payout.total_bookings,
        gross_amount: Number(payout.gross_amount),
        platform_fee: Number(payout.platform_fee),
        refund_deduction: Number(payout.refund_deduction),
        net_payout: Number(payout.net_payout),
        payment_gateway_match: payout.payment_gateway_match,
        status: payout.status,
      }));
    }
  }

  return [
    {
      id: "pay-1",
      settlement_code: "STL-202611-W3-FUTA",
      operator_name: "Phương Trang (FUTA Bus Lines)",
      bank_info: "Vietcombank • 0071000889999",
      cycle_label: "11/11/2026 - 17/11/2026",
      total_bookings: 3420,
      gross_amount: 1240000000,
      platform_fee: 62000000,
      refund_deduction: 18500000,
      net_payout: 1159500000,
      payment_gateway_match: "MATCHED_100",
      status: "READY_TO_PAY",
    },
    {
      id: "pay-2",
      settlement_code: "STL-202611-W3-TBUOI",
      operator_name: "Thành Bưởi Limousine",
      bank_info: "ACB • 190888999",
      cycle_label: "11/11/2026 - 17/11/2026",
      total_bookings: 1890,
      gross_amount: 685000000,
      platform_fee: 37675000,
      refund_deduction: 9200000,
      net_payout: 638125000,
      payment_gateway_match: "MATCHED_100",
      status: "READY_TO_PAY",
    },
    {
      id: "pay-3",
      settlement_code: "STL-202611-W3-SAOVIET",
      operator_name: "Sao Việt Express",
      bank_info: "BIDV • 3141000667788",
      cycle_label: "11/11/2026 - 17/11/2026",
      total_bookings: 1120,
      gross_amount: 412000000,
      platform_fee: 20600000,
      refund_deduction: 4500000,
      net_payout: 386900000,
      payment_gateway_match: "DISCREPANCY",
      status: "HOLD",
    },
  ];
}