// src/services/operator.service.ts
/* eslint-disable @typescript-eslint/no-explicit-any */

import type {
  OperatorBookingConfirmation,
  OperatorDashboardStats,
  OperatorTripCreationCoach,
  OperatorTripCreationRoute,
  OperatorTripRow,
  OperatorTripStatus,
} from "@/types/portal";
import type { BookingStatus } from "@/types/booking";
import type { CoachType, LocationItem } from "@/types/home";
import { createServerSupabaseAuthClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { randomUUID } from "node:crypto";

export const OPERATOR_TRIPS_PAGE_SIZE = 10;

export interface OperatorScheduleTripsResult {
  trips: OperatorTripRow[];
  currentPage: number;
  pageSize: number;
  totalTrips: number;
  totalPages: number;
  error: string | null;
}

type OperatorAccessResult =
  | {
      status: "success";
      operatorId: string;
    }
  | {
      status: "error";
      message: string;
      httpStatus: 401 | 403 | 500 | 503;
    };

async function getOperatorAccess(): Promise<OperatorAccessResult> {
  const supabase = await createServerSupabaseAuthClient();
  if (!supabase) {
    return {
      status: "error",
      message: "Dịch vụ nhà xe hiện chưa khả dụng.",
      httpStatus: 503,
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
      httpStatus: 401,
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from("users")
    .select("role, operator_id")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError) {
    console.error("Operator trip access lookup failed:", profileError.message);
    return {
      status: "error",
      message: "Không thể xác minh quyền nhà xe.",
      httpStatus: 500,
    };
  }
  if (profile?.role !== "OPERATOR" || !profile.operator_id) {
    return {
      status: "error",
      message: "Tài khoản hiện tại chưa được cấp quyền nhà xe.",
      httpStatus: 403,
    };
  }

  return {
    status: "success",
    operatorId: profile.operator_id,
  };
}

export type OperatorPortalNameResult =
  | { status: "success"; name: string }
  | { status: "error"; message: string };

export async function getOperatorPortalName(): Promise<OperatorPortalNameResult> {
  const supabase = await createServerSupabaseAuthClient();
  if (!supabase) {
    return {
      status: "error",
      message: "Dịch vụ nhà xe hiện chưa khả dụng.",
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
    .select("role, operator_id")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError) {
    console.error("Operator portal profile lookup failed:", profileError.message);
    return {
      status: "error",
      message: "Không thể tải thông tin nhà xe.",
    };
  }
  if (profile?.role !== "OPERATOR" || !profile.operator_id) {
    return {
      status: "error",
      message: "Tài khoản hiện tại chưa được liên kết với nhà xe.",
    };
  }

  const { data: operator, error: operatorError } = await supabase
    .from("operators")
    .select("name")
    .eq("id", profile.operator_id)
    .maybeSingle();
  if (operatorError) {
    console.error("Operator portal name lookup failed:", operatorError.message);
    return {
      status: "error",
      message: "Không thể tải tên nhà xe.",
    };
  }
  if (!operator?.name?.trim()) {
    return {
      status: "error",
      message: "Chưa có tên nhà xe cho tài khoản hiện tại.",
    };
  }

  return { status: "success", name: operator.name.trim() };
}

export type OperatorTripCreationOptionsResult =
  | {
      status: "success";
      routes: OperatorTripCreationRoute[];
      coaches: OperatorTripCreationCoach[];
    }
  | { status: "error"; message: string };

export interface OperatorSetupOptions {
  locations: LocationItem[];
  routes: OperatorTripCreationRoute[];
  coaches: OperatorTripCreationCoach[];
}

export type OperatorSetupOptionsResult =
  | { status: "success"; options: OperatorSetupOptions }
  | { status: "error"; message: string };

export async function getOperatorSetupOptions(): Promise<OperatorSetupOptionsResult> {
  const access = await getOperatorAccess();
  if (access.status === "error") {
    return { status: "error", message: access.message };
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return {
      status: "error",
      message: "Chưa cấu hình quyền đọc dữ liệu để quản lý tuyến và xe.",
    };
  }

  const [locationResult, routeResult, coachResult] = await Promise.all([
    admin
      .from("locations")
      .select("id, province_name, station_name, address, type")
      .order("province_name")
      .order("station_name"),
    admin
      .from("routes")
      .select(
        "id, departure_province, destination_province, estimated_duration_minutes, base_price"
      )
      .eq("operator_id", access.operatorId)
      .order("departure_province"),
    admin
      .from("coaches")
      .select("id, license_plate, coach_type")
      .eq("operator_id", access.operatorId)
      .eq("status", "ACTIVE")
      .order("license_plate"),
  ]);

  if (locationResult.error) {
    console.error("Operator setup locations unavailable:", locationResult.error.message);
    return {
      status: "error",
      message: "Không thể tải danh sách bến/điểm dừng.",
    };
  }
  if (routeResult.error) {
    console.error("Operator setup routes unavailable:", routeResult.error.message);
    return {
      status: "error",
      message: "Không thể tải tuyến đường của nhà xe.",
    };
  }
  if (coachResult.error) {
    console.error("Operator setup coaches unavailable:", coachResult.error.message);
    return {
      status: "error",
      message: "Không thể tải đội xe của nhà xe.",
    };
  }

  return {
    status: "success",
    options: {
      locations: (locationResult.data ?? []) as LocationItem[],
      routes: (routeResult.data ?? []).map((route) => ({
        ...route,
        estimated_duration_minutes: Number(route.estimated_duration_minutes),
        base_price: Number(route.base_price),
      })) as OperatorTripCreationRoute[],
      coaches: (coachResult.data ?? []) as OperatorTripCreationCoach[],
    },
  };
}

export interface CreateOperatorRouteInput {
  departureLocationId: string;
  destinationLocationId: string;
  departureStationName: string;
  departureAddress: string;
  destinationStationName: string;
  destinationAddress: string;
  estimatedDurationMinutes: number;
  basePrice: number;
}

export type CreateOperatorRouteResult =
  | { status: "success"; routeId: string }
  | {
      status: "error";
      message: string;
      httpStatus: 400 | 401 | 403 | 404 | 500 | 503;
    };

export async function createOperatorRoute(
  input: CreateOperatorRouteInput
): Promise<CreateOperatorRouteResult> {
  const access = await getOperatorAccess();
  if (access.status === "error") return access;

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return {
      status: "error",
      message: "Dịch vụ lưu tuyến hiện chưa khả dụng.",
      httpStatus: 503,
    };
  }

  if (
    input.departureLocationId === input.destinationLocationId ||
    !input.departureStationName.trim() ||
    !input.departureAddress.trim() ||
    !input.destinationStationName.trim() ||
    !input.destinationAddress.trim() ||
    !Number.isSafeInteger(input.estimatedDurationMinutes) ||
    input.estimatedDurationMinutes <= 0 ||
    !Number.isSafeInteger(input.basePrice) ||
    input.basePrice <= 0 ||
    input.basePrice > 9_999_999_999
  ) {
    return {
      status: "error",
      message: "Thông tin tuyến đường chưa hợp lệ.",
      httpStatus: 400,
    };
  }

  const { data: locations, error: locationsError } = await admin
    .from("locations")
    .select("id, province_name, type")
    .in("id", [input.departureLocationId, input.destinationLocationId]);
  if (locationsError) {
    console.error("Operator route location validation failed:", locationsError.message);
    return {
      status: "error",
      message: "Không thể xác minh bến/điểm dừng đã chọn.",
      httpStatus: 500,
    };
  }

  const departureLocation = locations?.find(
    (location) => location.id === input.departureLocationId
  );
  const destinationLocation = locations?.find(
    (location) => location.id === input.destinationLocationId
  );
  if (
    !departureLocation ||
    !destinationLocation ||
    !["PICKUP", "BOTH"].includes(departureLocation.type) ||
    !["DROPOFF", "BOTH"].includes(destinationLocation.type) ||
    departureLocation.province_name === destinationLocation.province_name
  ) {
    return {
      status: "error",
      message: "Vui lòng chọn điểm đón và điểm trả hợp lệ ở hai tỉnh/thành khác nhau.",
      httpStatus: 400,
    };
  }

  const { data: route, error: routeError } = await admin
    .from("routes")
    .insert({
      operator_id: access.operatorId,
      departure_province: departureLocation.province_name,
      destination_province: destinationLocation.province_name,
      estimated_duration_minutes: input.estimatedDurationMinutes,
      base_price: input.basePrice,
    })
    .select("id")
    .single();
  if (routeError || !route) {
    console.error(
      "Operator route creation failed:",
      routeError?.message ?? "No route returned after insert."
    );
    return {
      status: "error",
      message: "Không thể lưu tuyến đường. Vui lòng thử lại sau.",
      httpStatus: 500,
    };
  }

  const { error: stopsError } = await admin.from("route_stops").insert([
    {
      route_id: route.id,
      location_id: departureLocation.id,
      stop_type: "PICKUP",
      offset_minutes: 0,
      station_name: input.departureStationName.trim(),
      address: input.departureAddress.trim(),
    },
    {
      route_id: route.id,
      location_id: destinationLocation.id,
      stop_type: "DROPOFF",
      offset_minutes: input.estimatedDurationMinutes,
      station_name: input.destinationStationName.trim(),
      address: input.destinationAddress.trim(),
    },
  ]);
  if (stopsError) {
    console.error("Operator route stops creation failed:", stopsError.message);
    const { error: cleanupError } = await admin
      .from("routes")
      .delete()
      .eq("id", route.id);
    if (cleanupError) {
      console.error("Incomplete operator route cleanup failed:", cleanupError.message);
    }
    return {
      status: "error",
      message: cleanupError
        ? "Không thể hoàn tất tạo tuyến và cũng không xóa được tuyến dở dang. Vui lòng liên hệ quản trị viên."
        : "Không thể lưu điểm đón/trả; tuyến chưa được tạo. Vui lòng thử lại.",
      httpStatus: 500,
    };
  }

  return { status: "success", routeId: route.id };
}

export interface CreateOperatorCoachInput {
  licensePlate: string;
  coachType: CoachType;
}

export type CreateOperatorCoachResult =
  | { status: "success"; coachId: string }
  | {
      status: "error";
      message: string;
      httpStatus: 400 | 401 | 403 | 404 | 500 | 503;
    };

export async function createOperatorCoach(
  input: CreateOperatorCoachInput
): Promise<CreateOperatorCoachResult> {
  const access = await getOperatorAccess();
  if (access.status === "error") return access;

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return {
      status: "error",
      message: "Dịch vụ lưu xe hiện chưa khả dụng.",
      httpStatus: 503,
    };
  }

  const licensePlate = input.licensePlate.trim().toUpperCase();
  if (
    licensePlate.length < 5 ||
    licensePlate.length > 20 ||
    !/^[A-Z0-9.\-\s]+$/.test(licensePlate) ||
    !["LIMOUSINE_22", "SLEEPER_36", "SEATER_45"].includes(input.coachType)
  ) {
    return {
      status: "error",
      message: "Biển số hoặc loại xe chưa hợp lệ.",
      httpStatus: 400,
    };
  }

  const { data: existingCoach, error: existingCoachError } = await admin
    .from("coaches")
    .select("id")
    .eq("operator_id", access.operatorId)
    .ilike("license_plate", licensePlate)
    .limit(1)
    .maybeSingle();
  if (existingCoachError) {
    console.error("Operator coach duplicate check failed:", existingCoachError.message);
    return {
      status: "error",
      message: "Không thể xác minh biển số xe.",
      httpStatus: 500,
    };
  }
  if (existingCoach) {
    return {
      status: "error",
      message: "Biển số xe này đã được thêm vào đội xe.",
      httpStatus: 400,
    };
  }

  const { data: coach, error: insertError } = await admin
    .from("coaches")
    .insert({
      operator_id: access.operatorId,
      license_plate: licensePlate,
      coach_type: input.coachType,
      status: "ACTIVE",
    })
    .select("id")
    .single();
  if (insertError || !coach) {
    console.error(
      "Operator coach creation failed:",
      insertError?.message ?? "No coach returned after insert."
    );
    return {
      status: "error",
      message: "Không thể lưu xe. Vui lòng thử lại sau.",
      httpStatus: 500,
    };
  }

  return { status: "success", coachId: coach.id };
}

export async function getOperatorTripCreationOptions(): Promise<OperatorTripCreationOptionsResult> {
  const access = await getOperatorAccess();
  if (access.status === "error") {
    return { status: "error", message: access.message };
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return {
      status: "error",
      message: "Chưa cấu hình quyền đọc đội xe để tạo chuyến.",
    };
  }

  const [routeResult, coachResult] = await Promise.all([
    admin
      .from("routes")
      .select(
        "id, departure_province, destination_province, estimated_duration_minutes, base_price"
      )
      .eq("operator_id", access.operatorId)
      .order("departure_province"),
    admin
      .from("coaches")
      .select("id, license_plate, coach_type")
      .eq("operator_id", access.operatorId)
      .eq("status", "ACTIVE")
      .order("license_plate"),
  ]);

  if (routeResult.error) {
    console.error("Operator trip routes unavailable:", routeResult.error.message);
    return {
      status: "error",
      message: "Không thể tải tuyến đường của nhà xe.",
    };
  }
  if (coachResult.error) {
    console.error("Operator trip coaches unavailable:", coachResult.error.message);
    return {
      status: "error",
      message: "Không thể tải đội xe của nhà xe.",
    };
  }

  return {
    status: "success",
    routes: (routeResult.data ?? []).map((route) => ({
      ...route,
      estimated_duration_minutes: Number(route.estimated_duration_minutes),
      base_price: Number(route.base_price),
    })) as OperatorTripCreationRoute[],
    coaches: (coachResult.data ?? []) as OperatorTripCreationCoach[],
  };
}

export interface CreateOperatorTripInput {
  routeId: string;
  coachId: string;
  departureTime: string;
  arrivalTime: string;
  ticketPrice: number;
}

export type CreateOperatorTripResult =
  | { status: "success"; tripId: string; tripCode: string }
  | {
      status: "error";
      message: string;
      httpStatus: 400 | 401 | 403 | 404 | 500 | 503;
    };

export async function createOperatorTrip(
  input: CreateOperatorTripInput
): Promise<CreateOperatorTripResult> {
  const access = await getOperatorAccess();
  if (access.status === "error") return access;

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return {
      status: "error",
      message: "Dịch vụ lưu chuyến hiện chưa khả dụng.",
      httpStatus: 503,
    };
  }

  const [routeResult, coachResult] = await Promise.all([
    admin
      .from("routes")
      .select("id")
      .eq("id", input.routeId)
      .eq("operator_id", access.operatorId)
      .maybeSingle(),
    admin
      .from("coaches")
      .select("id")
      .eq("id", input.coachId)
      .eq("operator_id", access.operatorId)
      .eq("status", "ACTIVE")
      .maybeSingle(),
  ]);

  if (routeResult.error || coachResult.error) {
    console.error(
      "Operator trip ownership check failed:",
      routeResult.error?.message ?? coachResult.error?.message
    );
    return {
      status: "error",
      message: "Không thể xác minh tuyến đường hoặc xe đã chọn.",
      httpStatus: 500,
    };
  }
  if (!routeResult.data) {
    return {
      status: "error",
      message: "Tuyến đường không thuộc nhà xe của bạn.",
      httpStatus: 404,
    };
  }
  if (!coachResult.data) {
    return {
      status: "error",
      message: "Xe không thuộc đội xe đang hoạt động của nhà xe.",
      httpStatus: 404,
    };
  }

  const tripCode = `TRIP-${randomUUID().replace(/-/g, "").slice(0, 12).toUpperCase()}`;
  const { data: trip, error: insertError } = await admin
    .from("trips")
    .insert({
      trip_code: tripCode,
      route_id: input.routeId,
      coach_id: input.coachId,
      departure_time: input.departureTime,
      arrival_time: input.arrivalTime,
      ticket_price: input.ticketPrice,
      status: "SCHEDULED",
    })
    .select("id, trip_code")
    .single();

  if (insertError || !trip) {
    console.error(
      "Operator trip creation failed:",
      insertError?.message ?? "No trip returned after insert."
    );
    return {
      status: "error",
      message: "Không thể lưu chuyến xe. Vui lòng thử lại sau.",
      httpStatus: 500,
    };
  }

  return {
    status: "success",
    tripId: trip.id,
    tripCode: trip.trip_code,
  };
}

const fallbackOperatorTrips: Omit<OperatorTripRow, "departure_date">[] = [
  {
    id: "trip-op-1",
    trip_code: "TRIP-DL-2200",
    route_name: "TP.HCM ➔ Đà Lạt",
    departure_station: "BX Miền Đông Mới",
    destination_station: "BX Liên Tỉnh Đà Lạt",
    departure_time: "22:00",
    arrival_time: "04:30 (+1)",
    license_plate: "51B-298.12",
    coach_type_label: "Limousine 22 Phòng",
    driver_name: "Lê Văn Hùng • Phạm Quốc Bảo",
    booked_seats: 20,
    total_seats: 22,
    ticket_price: 450000,
    status: "BOARDING",
  },
  {
    id: "trip-op-2",
    trip_code: "TRIP-DL-2230",
    route_name: "TP.HCM ➔ Đà Lạt",
    departure_station: "VP Hàng Xanh",
    destination_station: "BX Liên Tỉnh Đà Lạt",
    departure_time: "22:30",
    arrival_time: "05:00 (+1)",
    license_plate: "51B-451.88",
    coach_type_label: "Giường Nằm 34 Chỗ",
    driver_name: "Trần Đình Trọng • Ngô Văn Nam",
    booked_seats: 28,
    total_seats: 34,
    ticket_price: 340000,
    status: "SCHEDULED",
  },
  {
    id: "trip-op-3",
    trip_code: "TRIP-NT-2130",
    route_name: "TP.HCM ➔ Nha Trang",
    departure_station: "BX Miền Đông Mới",
    destination_station: "BX Phía Nam Nha Trang",
    departure_time: "21:30",
    arrival_time: "05:00 (+1)",
    license_plate: "51B-772.05",
    coach_type_label: "Limousine 22 Phòng",
    driver_name: "Nguyễn Hữu Thắng",
    booked_seats: 22,
    total_seats: 22,
    ticket_price: 420000,
    status: "ON_ROUTE",
  },
  {
    id: "trip-op-4",
    trip_code: "TRIP-PT-1400",
    route_name: "TP.HCM ➔ Phan Thiết",
    departure_station: "VP Quận 1",
    destination_station: "BX Bắc Phan Thiết",
    departure_time: "14:00",
    arrival_time: "16:45",
    license_plate: "51B-309.41",
    coach_type_label: "Ghế Ngồi 45 Chỗ",
    driver_name: "Đặng Quốc Tuấn",
    booked_seats: 45,
    total_seats: 45,
    ticket_price: 180000,
    status: "COMPLETED",
  },
];

export async function getOperatorScheduleTrips(
  page = 1,
  pageSize = OPERATOR_TRIPS_PAGE_SIZE
): Promise<OperatorScheduleTripsResult> {
  const currentPage = Number.isSafeInteger(page) && page > 0 ? page : 1;
  const resolvedPageSize =
    Number.isInteger(pageSize) && pageSize > 0
      ? pageSize
      : OPERATOR_TRIPS_PAGE_SIZE;
  const offset = (currentPage - 1) * resolvedPageSize;
  const supabase = await createServerSupabaseAuthClient();
  if (supabase) {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError || !user) {
      return {
        trips: [],
        currentPage,
        pageSize: resolvedPageSize,
        totalTrips: 0,
        totalPages: 1,
        error: "Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.",
      };
    }

    const { data: profile, error: profileError } = await supabase
      .from("users")
      .select("role, operator_id")
      .eq("id", user.id)
      .maybeSingle();
    if (profileError) {
      console.error("Operator trip profile lookup failed:", profileError.message);
      return {
        trips: [],
        currentPage,
        pageSize: resolvedPageSize,
        totalTrips: 0,
        totalPages: 1,
        error: "Không thể xác minh quyền nhà xe.",
      };
    }
    if (profile?.role !== "OPERATOR" || !profile.operator_id) {
      return {
        trips: [],
        currentPage,
        pageSize: resolvedPageSize,
        totalTrips: 0,
        totalPages: 1,
        error: "Tài khoản hiện tại chưa được cấp quyền nhà xe.",
      };
    }

    const { data, error, count } = await supabase
      .from("trips")
      .select(`
        id, trip_code, departure_time, arrival_time, ticket_price, status,
        routes!inner(operator_id, departure_province, destination_province),
        coaches(license_plate, coach_type),
        booking_seats(id)
      `, { count: "exact" })
      .eq("routes.operator_id", profile.operator_id)
      .order("departure_time")
      .range(offset, offset + resolvedPageSize - 1);
    if (error) {
      console.error("Supabase operator trips unavailable:", error.message);
      return {
        trips: [],
        currentPage,
        pageSize: resolvedPageSize,
        totalTrips: 0,
        totalPages: 1,
        error: "Không thể tải danh sách chuyến xe. Vui lòng thử lại sau.",
      };
    }
    if (data) {
      const totalTrips = count ?? data.length;
      return {
        trips: data.map((trip: any) => {
          const coachType = trip.coaches?.coach_type;
          const totalSeats =
            coachType === "LIMOUSINE_22"
              ? 22
              : coachType === "SLEEPER_36"
                ? 36
                : 45;
          const route = trip.routes;
          const departure = new Date(trip.departure_time);
          const arrival = new Date(trip.arrival_time);
          return {
            id: trip.id,
            trip_code: trip.trip_code || trip.id.slice(0, 8).toUpperCase(),
            route_name: `${route?.departure_province || ""} ➔ ${route?.destination_province || ""}`,
            departure_station: "Bến xe / VP nhà xe",
            destination_station: "Điểm đến tuyến",
            departure_date: departure.toLocaleDateString("vi-VN", {
              day: "2-digit",
              month: "2-digit",
              year: "numeric",
              timeZone: "Asia/Ho_Chi_Minh",
            }),
            departure_time: departure.toLocaleTimeString("vi-VN", {
              hour: "2-digit",
              minute: "2-digit",
              timeZone: "Asia/Ho_Chi_Minh",
            }),
            arrival_time:
              arrival.toLocaleTimeString("vi-VN", {
                hour: "2-digit",
                minute: "2-digit",
                timeZone: "Asia/Ho_Chi_Minh",
              }) + " (+1)",
            license_plate: trip.coaches?.license_plate || "",
            coach_type_label:
              coachType === "LIMOUSINE_22"
                ? "Limousine 22 Phòng"
                : coachType === "SLEEPER_36"
                  ? "Giường Nằm 36 Chỗ"
                  : "Ghế Ngồi 45 Chỗ",
            driver_name: "Đang cập nhật",
            booked_seats: trip.booking_seats?.length || 0,
            total_seats: totalSeats,
            ticket_price: Number(trip.ticket_price),
            status: trip.status as OperatorTripRow["status"],
          };
        }),
        currentPage,
        pageSize: resolvedPageSize,
        totalTrips,
        totalPages: Math.max(1, Math.ceil(totalTrips / resolvedPageSize)),
        error: null,
      };
    }
  }

  const totalTrips = fallbackOperatorTrips.length;
  const fallbackDepartureDate = new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date());
  return {
    trips: fallbackOperatorTrips
      .slice(offset, offset + resolvedPageSize)
      .map((trip) => ({
        ...trip,
        departure_date: fallbackDepartureDate,
      })),
    currentPage,
    pageSize: resolvedPageSize,
    totalTrips,
    totalPages: Math.max(
      1,
      Math.ceil(totalTrips / resolvedPageSize)
    ),
    error: null,
  };
}

export type OperatorTripStatusUpdateResult =
  | { status: "success"; tripStatus: OperatorTripStatus }
  | {
      status: "error";
      message: string;
      httpStatus: 400 | 401 | 403 | 404 | 409 | 500 | 503;
    };

export async function updateOperatorTripStatus(
  tripId: string,
  nextStatus: OperatorTripStatus
): Promise<OperatorTripStatusUpdateResult> {
  const supabase = await createServerSupabaseAuthClient();
  if (!supabase) {
    return {
      status: "error",
      message: "Dịch vụ cập nhật chuyến xe hiện chưa khả dụng.",
      httpStatus: 503,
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
      httpStatus: 401,
    };
  }

  const { data, error } = await supabase.rpc("update_operator_trip_status", {
    p_trip_id: tripId,
    p_new_status: nextStatus,
  });
  if (error) {
    const message = error.message;
    if (message.includes("Operator authorization required")) {
      return {
        status: "error",
        message: "Tài khoản hiện tại chưa được cấp quyền nhà xe.",
        httpStatus: 403,
      };
    }
    if (message.includes("Trip not found")) {
      return {
        status: "error",
        message: "Không tìm thấy chuyến xe thuộc nhà xe của bạn.",
        httpStatus: 404,
      };
    }
    if (message.includes("Invalid trip status transition")) {
      return {
        status: "error",
        message: "Trạng thái chuyến đã thay đổi hoặc không thể chuyển theo luồng hiện tại. Hãy tải lại trang.",
        httpStatus: 409,
      };
    }
    if (message.includes("Invalid trip status")) {
      return {
        status: "error",
        message: "Trạng thái chuyến xe không hợp lệ.",
        httpStatus: 400,
      };
    }
    console.error("Operator trip status RPC failed:", message);
    return {
      status: "error",
      message: "Không thể cập nhật trạng thái chuyến xe. Vui lòng thử lại sau.",
      httpStatus: 500,
    };
  }

  if (data !== nextStatus) {
    console.error("Operator trip status RPC returned an unexpected status.");
    return {
      status: "error",
      message: "Dịch vụ cập nhật trả về trạng thái không hợp lệ.",
      httpStatus: 500,
    };
  }

  return { status: "success", tripStatus: data };
}

export type OperatorDashboardStatsResult =
  | { status: "success"; stats: OperatorDashboardStats }
  | { status: "error"; message: string };

interface OperatorDashboardStatsRecord {
  today_trip_count: number | string;
  boarding_trip_count: number | string;
  booked_seats: number | string;
  total_seats: number | string;
  checked_in_seats: number | string;
  valid_ticket_seats: number | string;
  cash_revenue: number | string;
}

export async function getOperatorDashboardStats(): Promise<OperatorDashboardStatsResult> {
  const supabase = await createServerSupabaseAuthClient();
  if (!supabase) {
    return {
      status: "error",
      message: "Không thể kết nối dữ liệu thống kê nhà xe.",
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

  const { data, error } = await supabase.rpc("get_operator_dashboard_stats");
  if (error) {
    console.error("Operator dashboard stats RPC failed:", error.message);
    if (error.message.includes("Operator authorization required")) {
      return {
        status: "error",
        message: "Tài khoản hiện tại chưa được cấp quyền nhà xe.",
      };
    }

    const functionMissing =
      error.code === "PGRST202" || error.code === "42883";
    return {
      status: "error",
      message: functionMissing
        ? "Chưa triển khai thống kê dashboard trên Supabase. Hãy áp dụng hàm get_operator_dashboard_stats trong SQL booking."
        : "Không thể tải thống kê dashboard. Vui lòng thử lại sau.",
    };
  }

  const row = ((data ?? []) as OperatorDashboardStatsRecord[])[0];
  if (!row) {
    return {
      status: "error",
      message: "Dịch vụ thống kê không trả về dữ liệu.",
    };
  }

  return {
    status: "success",
    stats: {
      todayTrips: Number(row.today_trip_count),
      boardingTrips: Number(row.boarding_trip_count),
      bookedSeats: Number(row.booked_seats),
      totalSeats: Number(row.total_seats),
      checkedInPassengers: Number(row.checked_in_seats),
      validTicketPassengers: Number(row.valid_ticket_seats),
      cashRevenueToday: Number(row.cash_revenue),
    },
  };
}

export type OperatorBookingConfirmationsResult =
  | { status: "success"; bookings: OperatorBookingConfirmation[] }
  | { status: "error"; message: string; httpStatus: 401 | 403 | 404 | 500 | 503 };

interface OperatorRouteRecord {
  id: string;
  departure_province: string;
  destination_province: string;
}

interface OperatorTripRecord {
  id: string;
  route_id: string;
  trip_code: string | null;
  departure_time: string;
  arrival_time: string;
}

interface OperatorBookingRecord {
  id: string;
  booking_code: string;
  trip_id: string;
  customer_name: string;
  customer_phone: string;
  total_amount: number | string;
  status: string;
  pickup_stop_id: string | null;
  dropoff_stop_id: string | null;
  booking_seats: Array<{ seat_code: string }> | { seat_code: string } | null;
}

interface RouteStopRecord {
  id: string;
  station_name: string;
}

interface OperatorBookingRpcRecord {
  booking_id: string;
  booking_code: string;
  trip_code: string;
  route_name: string;
  departure_time: string;
  seat_codes: string[] | null;
  customer_name: string;
  customer_phone: string;
  pickup_point: string;
  dropoff_point: string;
  total_amount: number | string;
  status: string;
}

const BOOKING_STATUSES: BookingStatus[] = [
  "PENDING",
  "PAID",
  "EXPIRED",
  "CHECKED_IN",
  "CANCELLED_PENDING_REFUND",
  "CANCELLED_UNPAID",
  "REFUNDED",
];

function isBookingStatus(status: string): status is BookingStatus {
  return BOOKING_STATUSES.includes(status as BookingStatus);
}

export async function getOperatorBookingConfirmations(
  tripId?: string
): Promise<OperatorBookingConfirmationsResult> {
  const supabase = await createServerSupabaseAuthClient();
  if (!supabase) {
    return {
      status: "error",
      message: "Không thể kết nối dịch vụ xác nhận vé. Vui lòng thử lại sau.",
      httpStatus: 503,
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
      httpStatus: 401,
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from("users")
    .select("role, operator_id")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError) {
    console.error("Operator booking profile lookup failed:", profileError.message);
    return {
      status: "error",
      message: "Không thể xác minh quyền nhà xe.",
      httpStatus: 500,
    };
  }
  if (profile?.role !== "OPERATOR" || !profile.operator_id) {
    return {
      status: "error",
      message: "Tài khoản chưa được gán quyền quản lý nhà xe.",
      httpStatus: 403,
    };
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    const { data: rpcData, error: rpcError } = await supabase.rpc(
      "get_operator_booking_confirmations",
      { p_trip_id: tripId ?? null }
    );
    if (rpcError) {
      console.error("Operator booking RPC failed:", rpcError.message);
      const migrationMissing =
        rpcError.code === "PGRST202" || rpcError.code === "42883";
      return {
        status: "error",
        message: migrationMissing
          ? "RPC xác nhận vé chưa có trong Supabase. Hãy áp dụng phần RPC trong SQL booking chính rồi thử lại."
          : "Không thể tải danh sách vé. Vui lòng thử lại sau.",
        httpStatus: 503,
      };
    }

    const rpcRows = (rpcData ?? []) as OperatorBookingRpcRecord[];
    const bookings: OperatorBookingConfirmation[] = [];
    for (const row of rpcRows) {
      if (!isBookingStatus(row.status)) {
        return {
          status: "error",
          message: `Vé ${row.booking_code} có trạng thái không được hỗ trợ.`,
          httpStatus: 500,
        };
      }
      bookings.push({
        ...row,
        seat_codes: row.seat_codes ?? [],
        total_amount: Number(row.total_amount),
        status: row.status,
      });
    }

    return {
      status: "success",
      bookings,
    };
  }

  const { data: routeData, error: routeError } = await admin
    .from("routes")
    .select("id, departure_province, destination_province")
    .eq("operator_id", profile.operator_id);
  if (routeError) {
    console.error("Operator route lookup failed:", routeError.message);
    return {
      status: "error",
      message: "Không thể tải danh sách tuyến xe.",
      httpStatus: 500,
    };
  }
  const routes = (routeData ?? []) as OperatorRouteRecord[];
  if (routes.length === 0) {
    return { status: "success", bookings: [] };
  }

  const routeById = new Map(routes.map((route) => [route.id, route]));
  const routeIds = routes.map((route) => route.id);
  const tripQuery = admin
    .from("trips")
    .select("id, route_id, trip_code, departure_time, arrival_time")
    .in("route_id", routeIds);
  const { data: tripData, error: tripError } = await (
    tripId ? tripQuery.eq("id", tripId) : tripQuery
  ).order("departure_time", { ascending: true });

  if (tripError) {
    console.error("Operator trip lookup failed:", tripError.message);
    return {
      status: "error",
      message: "Không thể tải danh sách chuyến xe.",
      httpStatus: 500,
    };
  }
  const trips = (tripData ?? []) as OperatorTripRecord[];
  if (tripId && trips.length === 0) {
    return {
      status: "error",
      message: "Không tìm thấy chuyến xe thuộc nhà xe của bạn.",
      httpStatus: 404,
    };
  }
  if (trips.length === 0) {
    return { status: "success", bookings: [] };
  }

  const { data: bookingData, error: bookingError } = await admin
    .from("bookings")
    .select(`
      id, booking_code, trip_id, customer_name, customer_phone,
      total_amount, status, pickup_stop_id, dropoff_stop_id,
      booking_seats(seat_code)
    `)
    .in("trip_id", trips.map((trip) => trip.id))
    .order("created_at", { ascending: false })
    .limit(200);
  if (bookingError) {
    console.error("Operator booking lookup failed:", bookingError.message);
    return {
      status: "error",
      message: "Không thể tải danh sách vé cần xác nhận.",
      httpStatus: 500,
    };
  }

  const bookings = (bookingData ?? []) as OperatorBookingRecord[];
  const stopIds = [
    ...new Set(
      bookings.flatMap((booking) =>
        [booking.pickup_stop_id, booking.dropoff_stop_id].filter(
          (id): id is string => Boolean(id)
        )
      )
    ),
  ];
  let stopById = new Map<string, RouteStopRecord>();
  if (stopIds.length > 0) {
    const { data: stopData, error: stopError } = await admin
      .from("route_stops")
      .select("id, station_name")
      .in("id", stopIds);
    if (stopError) {
      console.error("Operator route stop lookup failed:", stopError.message);
      return {
        status: "error",
        message: "Không thể tải điểm đón và điểm trả của vé.",
        httpStatus: 500,
      };
    }
    stopById = new Map(
      ((stopData ?? []) as RouteStopRecord[]).map((stop) => [stop.id, stop])
    );
  }

  const tripById = new Map(trips.map((trip) => [trip.id, trip]));
  const confirmationRows: OperatorBookingConfirmation[] = [];
  for (const booking of bookings) {
    const trip = tripById.get(booking.trip_id);
    const route = trip ? routeById.get(trip.route_id) : undefined;
    if (!trip || !route) {
      console.error("Skipping booking with missing operator trip:", booking.booking_code);
      continue;
    }
    if (!isBookingStatus(booking.status)) {
      return {
        status: "error",
        message: `Vé ${booking.booking_code} có trạng thái không được hỗ trợ.`,
        httpStatus: 500,
      };
    }

    const seatRelations = Array.isArray(booking.booking_seats)
      ? booking.booking_seats
      : booking.booking_seats
        ? [booking.booking_seats]
        : [];
    confirmationRows.push({
      booking_id: booking.id,
      booking_code: booking.booking_code,
      trip_code: trip.trip_code || trip.id.slice(0, 8).toUpperCase(),
      route_name: `${route.departure_province} ➔ ${route.destination_province}`,
      departure_time: trip.departure_time,
      seat_codes: seatRelations
        .map((seat) => seat.seat_code)
        .sort((left, right) => left.localeCompare(right)),
      customer_name: booking.customer_name,
      customer_phone: booking.customer_phone,
      pickup_point: booking.pickup_stop_id
        ? stopById.get(booking.pickup_stop_id)?.station_name ?? "Chưa cập nhật"
        : "Chưa cập nhật",
      dropoff_point: booking.dropoff_stop_id
        ? stopById.get(booking.dropoff_stop_id)?.station_name ?? "Chưa cập nhật"
        : "Chưa cập nhật",
      total_amount: Number(booking.total_amount),
      status: booking.status,
    });
  }

  return { status: "success", bookings: confirmationRows };
}