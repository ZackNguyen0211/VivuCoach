// src/components/operator/OperatorTripsClient.tsx
"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type {
  OperatorDashboardStats,
  OperatorTripCreationCoach,
  OperatorTripCreationRoute,
  OperatorTripRow,
  OperatorTripStatus,
} from "@/types/portal";
import type { LocationItem } from "@/types/home";

const tripStatusPresentation: Record<
  OperatorTripStatus,
  { label: string; className: string }
> = {
  SCHEDULED: { label: "Đã lên lịch", className: "bg-slate-100 text-slate-700" },
  BOARDING: { label: "Đang đón khách", className: "bg-amber-100 text-amber-800" },
  ON_ROUTE: { label: "Đang di chuyển", className: "bg-sky-100 text-sky-800" },
  COMPLETED: { label: "Hoàn thành", className: "bg-emerald-100 text-emerald-800" },
  CANCELLED: { label: "Đã hủy", className: "bg-rose-100 text-rose-800" },
};

const NEXT_TRIP_STATUSES: Record<OperatorTripStatus, OperatorTripStatus[]> = {
  SCHEDULED: ["BOARDING", "CANCELLED"],
  BOARDING: ["ON_ROUTE", "CANCELLED"],
  ON_ROUTE: ["COMPLETED"],
  COMPLETED: [],
  CANCELLED: [],
};

const TRIP_ID_PATTERN =
  /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

const COACH_TYPE_LABELS = {
  LIMOUSINE_22: "Limousine 22 chỗ",
  SLEEPER_36: "Giường nằm 36 chỗ",
  SEATER_45: "Ghế ngồi 45 chỗ",
} as const;

function toVietnamDateTimeInput(timestamp: number) {
  return new Date(timestamp + 7 * 60 * 60 * 1000).toISOString().slice(0, 16);
}

function isOperatorTripStatus(value: string): value is OperatorTripStatus {
  return Object.prototype.hasOwnProperty.call(tripStatusPresentation, value);
}

export default function OperatorTripsClient({
  initialTrips,
  currentPage,
  pageSize,
  totalPages,
  totalTrips,
  tripsError,
  dashboardStats,
  dashboardStatsError,
  locations,
  tripCreationOptions,
  tripCreationOptionsError,
}: {
  initialTrips: OperatorTripRow[];
  currentPage: number;
  pageSize: number;
  totalPages: number;
  totalTrips: number;
  tripsError: string | null;
  dashboardStats: OperatorDashboardStats | null;
  dashboardStatsError: string | null;
  locations: LocationItem[];
  tripCreationOptions: {
    routes: OperatorTripCreationRoute[];
    coaches: OperatorTripCreationCoach[];
  } | null;
  tripCreationOptionsError: string | null;
}) {
  const router = useRouter();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [departureProvince, setDepartureProvince] = useState("");
  const [destinationProvince, setDestinationProvince] = useState("");
  const [departureDateTime, setDepartureDateTime] = useState("");
  const [arrivalDateTime, setArrivalDateTime] = useState("");
  const [coachId, setCoachId] = useState("");
  const [ticketPrice, setTicketPrice] = useState("");
  const [creatingTrip, setCreatingTrip] = useState(false);
  const [tripCreationError, setTripCreationError] = useState<string | null>(null);
  const [tripCreationMessage, setTripCreationMessage] = useState<string | null>(
    null
  );
  const [statusDrafts, setStatusDrafts] = useState<
    Record<string, OperatorTripStatus>
  >({});
  const [updatingTripId, setUpdatingTripId] = useState<string | null>(null);
  const [tripStatusError, setTripStatusError] = useState<string | null>(null);
  const trips = initialTrips;
  const routes = tripCreationOptions?.routes ?? [];
  const coaches = tripCreationOptions?.coaches ?? [];
  const cityOptions = Array.from(
    new Set([
      ...locations.map((location) => location.province_name),
      ...routes.flatMap((route) => [
        route.departure_province,
        route.destination_province,
      ]),
    ])
  );
  const selectedRoute = routes.find(
    (route) =>
      route.departure_province === departureProvince &&
      route.destination_province === destinationProvince
  );

  const firstVisiblePage = Math.max(
    1,
    Math.min(currentPage - 2, totalPages - 4)
  );
  const pageNumbers = Array.from(
    { length: Math.min(5, totalPages) },
    (_, index) => firstVisiblePage + index
  );
  const firstTripNumber =
    totalTrips === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const lastTripNumber = Math.min(currentPage * pageSize, totalTrips);
  const countFormatter = new Intl.NumberFormat("vi-VN");
  const percentFormatter = new Intl.NumberFormat("vi-VN", {
    maximumFractionDigits: 1,
  });
  const occupancyRate =
    dashboardStats && dashboardStats.totalSeats > 0
      ? (dashboardStats.bookedSeats / dashboardStats.totalSeats) * 100
      : 0;
  const checkInRate =
    dashboardStats && dashboardStats.validTicketPassengers > 0
      ? (dashboardStats.checkedInPassengers /
          dashboardStats.validTicketPassengers) *
        100
      : 0;
  const dashboardKpis = [
    {
      label: "Chuyến xuất bến hôm nay",
      val: dashboardStats
        ? `${countFormatter.format(dashboardStats.todayTrips)} chuyến`
        : "—",
      sub: dashboardStats
        ? `${countFormatter.format(dashboardStats.boardingTrips)} chuyến đang đón khách`
        : "Chưa tải được dữ liệu",
    },
    {
      label: "Tỷ lệ lấp đầy ghế hôm nay",
      val: dashboardStats
        ? `${percentFormatter.format(occupancyRate)}%`
        : "—",
      sub: dashboardStats
        ? `${countFormatter.format(dashboardStats.bookedSeats)} / ${countFormatter.format(dashboardStats.totalSeats)} ghế đã đặt`
        : "Chưa tải được dữ liệu",
    },
    {
      label: "Khách đã Check-in QR hôm nay",
      val: dashboardStats
        ? `${countFormatter.format(dashboardStats.checkedInPassengers)} khách`
        : "—",
      sub: dashboardStats
        ? dashboardStats.validTicketPassengers > 0
          ? `${percentFormatter.format(checkInRate)}% trên ${countFormatter.format(dashboardStats.validTicketPassengers)} vé hợp lệ`
          : "Chưa có vé hợp lệ hôm nay"
        : "Chưa tải được dữ liệu",
    },
    {
      label: "Doanh thu xác nhận hôm nay",
      val: dashboardStats
        ? `${countFormatter.format(dashboardStats.cashRevenueToday)}₫`
        : "—",
      sub: "Tiền mặt đã ghi nhận hôm nay",
    },
  ];

  const openCreateTripModal = () => {
    const firstRoute = routes[0];
    const departureTimestamp = Date.now() + 60 * 60 * 1000;
    const arrivalTimestamp =
      departureTimestamp +
      (firstRoute?.estimated_duration_minutes ?? 420) * 60 * 1000;
    setDepartureProvince(firstRoute?.departure_province ?? "");
    setDestinationProvince(firstRoute?.destination_province ?? "");
    setDepartureDateTime(toVietnamDateTimeInput(departureTimestamp));
    setArrivalDateTime(toVietnamDateTimeInput(arrivalTimestamp));
    setCoachId(coaches[0]?.id ?? "");
    setTicketPrice(firstRoute ? String(firstRoute.base_price) : "");
    setTripCreationError(null);
    setTripCreationMessage(null);
    setShowCreateModal(true);
  };

  const handleCreateTrip = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedRoute) {
      setTripCreationError(
        "Nhà xe chưa có tuyến đường cho cặp điểm đi và điểm đến đã chọn."
      );
      return;
    }

    setTripCreationError(null);
    setCreatingTrip(true);
    try {
      const response = await fetch("/api/operator/trips/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          routeId: selectedRoute.id,
          coachId,
          departureDateTime,
          arrivalDateTime,
          ticketPrice: Number(ticketPrice),
        }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        const message =
          typeof result === "object" &&
          result !== null &&
          "error" in result &&
          typeof result.error === "string"
            ? result.error
            : "Không thể tạo chuyến xe.";
        setTripCreationError(message);
        return;
      }

      const tripCode =
        typeof result === "object" &&
        result !== null &&
        "tripCode" in result &&
        typeof result.tripCode === "string"
          ? result.tripCode
          : "mới";
      setShowCreateModal(false);
      setTripCreationMessage(
        `Đã tạo chuyến ${tripCode} và lưu vào hệ thống.`
      );
      router.refresh();
    } catch (error) {
      console.error("Could not create operator trip:", error);
      setTripCreationError("Không thể kết nối để lưu chuyến xe.");
    } finally {
      setCreatingTrip(false);
    }
  };

  async function saveTripStatus(tripId: string) {
    const nextStatus = statusDrafts[tripId];
    if (!nextStatus || updatingTripId) return;
    if (
      nextStatus === "CANCELLED" &&
      !window.confirm(
        "Hủy chuyến này? Vé và thanh toán đã có không tự đổi trạng thái hoặc hoàn tiền."
      )
    ) {
      return;
    }

    setTripStatusError(null);
    setUpdatingTripId(tripId);
    try {
      const response = await fetch("/api/operator/trips/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tripId, status: nextStatus }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        const message =
          typeof result === "object" &&
          result !== null &&
          "error" in result &&
          typeof result.error === "string"
            ? result.error
            : "Không thể cập nhật trạng thái chuyến xe.";
        setTripStatusError(message);
        return;
      }

      setStatusDrafts((previous) => {
        const updated = { ...previous };
        delete updated[tripId];
        return updated;
      });
      router.refresh();
    } catch (error) {
      console.error("Could not update operator trip status:", error);
      setTripStatusError("Không thể kết nối để cập nhật trạng thái chuyến xe.");
    } finally {
      setUpdatingTripId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-on-surface">
            Điều phối Lịch trình & Mở bán Chuyến xe
          </h1>
          <p className="text-xs text-on-surface-variant mt-1">
            Chỉ số tổng hợp hôm nay. Dùng thao tác trong từng dòng để cập nhật trạng thái chuyến.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateTripModal}
          className="px-5 py-2.5 rounded-xl bg-secondary-container hover:bg-secondary hover:text-white text-primary-container font-display text-xs font-extrabold shadow-sm flex items-center gap-1.5 cursor-pointer"
        >
          <span className="material-symbols-outlined text-lg">add_circle</span>
          <span>Lên lịch chuyến mới</span>
        </button>
      </div>

      {/* KPI Cards */}
      {dashboardStatsError && (
        <p
          role="alert"
          className="rounded-xl border border-error/30 bg-error-container/40 px-4 py-3 text-sm text-on-error-container"
        >
          {dashboardStatsError}
        </p>
      )}
      {tripsError && (
        <p
          role="alert"
          className="rounded-xl border border-error/30 bg-error-container/40 px-4 py-3 text-sm text-on-error-container"
        >
          {tripsError}
        </p>
      )}
      {tripStatusError && (
        <p
          role="alert"
          className="rounded-xl border border-error/30 bg-error-container/40 px-4 py-3 text-sm text-on-error-container"
        >
          {tripStatusError}
        </p>
      )}
      {tripCreationMessage && (
        <p
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {tripCreationMessage}
        </p>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {dashboardKpis.map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs"
          >
            <span className="text-xs text-on-surface-variant block">
              {kpi.label}
            </span>
            <span className="font-display text-2xl font-extrabold text-primary-container block mt-1">
              {kpi.val}
            </span>
            <span className="text-[11px] text-emerald-700 font-semibold mt-1 block">
              {kpi.sub}
            </span>
          </div>
        ))}
      </div>

      {/* Bảng danh sách Chuyến xe */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-on-surface-variant">
              <th className="py-3.5 px-4">Mã chuyến / Tuyến</th>
              <th className="py-3.5 px-4">Ngày khởi hành</th>
              <th className="py-3.5 px-4">Giờ xuất bến</th>
              <th className="py-3.5 px-4">Đội xe & Layout</th>
              <th className="py-3.5 px-4">Tỷ lệ lấp đầy</th>
              <th className="py-3.5 px-4">Giá vé</th>
              <th className="py-3.5 px-4">Trạng thái</th>
              <th className="py-3.5 px-4 min-w-64">Cập nhật trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-xs">
            {trips.length === 0 ? (
              <tr>
                <td
                  colSpan={8}
                  className="px-4 py-10 text-center text-sm text-on-surface-variant"
                >
                  Chưa có chuyến xe nào.
                </td>
              </tr>
            ) : (
              trips.map((t) => {
                const ratio = Math.round(
                  (t.booked_seats / t.total_seats) * 100
                );
                const statusPresentation = tripStatusPresentation[t.status];
                const nextStatuses = NEXT_TRIP_STATUSES[t.status];
                const isPersistedTrip = TRIP_ID_PATTERN.test(t.id);
                const statusDraft = statusDrafts[t.id] || "";
                return (
                  <tr key={t.id} className="hover:bg-slate-50/80">
                    <td className="py-4 px-4">
                      <span className="font-mono font-bold text-primary-container block">
                        {t.trip_code}
                      </span>
                      <span className="font-semibold text-on-surface">
                        {t.route_name}
                      </span>
                    </td>
                    <td className="whitespace-nowrap py-4 px-4 font-semibold tabular-nums">
                      {t.departure_date}
                    </td>
                    <td className="py-4 px-4 font-display font-bold tabular-nums">
                      {t.departure_time} ➔ {t.arrival_time}
                    </td>
                    <td className="py-4 px-4">
                      <span className="font-bold text-on-surface block">
                        {t.license_plate}
                      </span>
                      <span className="text-on-surface-variant">
                        {t.coach_type_label}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-24 h-2 rounded-full bg-slate-200 overflow-hidden">
                          <div
                            className="h-full bg-secondary-container"
                            style={{ width: `${ratio}%` }}
                          />
                        </div>
                        <span className="font-bold">
                          {t.booked_seats}/{t.total_seats}
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-4 font-bold tabular-nums">
                      {new Intl.NumberFormat("vi-VN").format(t.ticket_price)}₫
                    </td>
                    <td className="py-4 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${statusPresentation.className}`}
                      >
                        {statusPresentation.label}
                      </span>
                    </td>
                    <td className="py-4 px-4 min-w-64">
                      <div className="flex flex-col items-start gap-2">
                        {isPersistedTrip ? (
                          nextStatuses.length > 0 ? (
                            <div className="w-full space-y-1.5">
                              <label
                                htmlFor={`trip-status-${t.id}`}
                                className="block text-[10px] font-bold uppercase text-on-surface-variant"
                              >
                                Cập nhật trạng thái
                              </label>
                              <div className="flex items-center gap-2">
                                <select
                                  id={`trip-status-${t.id}`}
                                  aria-label={`Trạng thái mới cho chuyến ${t.trip_code}`}
                                  value={statusDraft}
                                  onChange={(event) => {
                                    const value = event.currentTarget.value;
                                    if (isOperatorTripStatus(value)) {
                                      setStatusDrafts((previous) => ({
                                        ...previous,
                                        [t.id]: value,
                                      }));
                                    } else {
                                      setStatusDrafts((previous) => {
                                        const updated = { ...previous };
                                        delete updated[t.id];
                                        return updated;
                                      });
                                    }
                                  }}
                                  className="min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-2 py-2 text-xs"
                                >
                                  <option value="">Chọn trạng thái</option>
                                  {nextStatuses.map((nextStatus) => (
                                    <option key={nextStatus} value={nextStatus}>
                                      {tripStatusPresentation[nextStatus].label}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  onClick={() => saveTripStatus(t.id)}
                                  disabled={!statusDraft || updatingTripId !== null}
                                  className="shrink-0 rounded-md bg-primary-container px-3 py-2 text-xs font-bold text-white hover:bg-[#1e3e62] disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  {updatingTripId === t.id
                                    ? "Đang lưu"
                                    : "Cập nhật"}
                                </button>
                              </div>
                            </div>
                          ) : (
                            <span className="text-xs text-on-surface-variant">
                              Trạng thái cuối, không thể chuyển tiếp
                            </span>
                          )
                        ) : (
                          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2">
                            <span className="block text-xs font-bold text-amber-900">
                              Dữ liệu minh họa
                            </span>
                            <span className="text-[11px] text-amber-800">
                              Chuyến mẫu không thể cập nhật trên hệ thống
                            </span>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-on-surface-variant">
          Hiển thị {firstTripNumber}-{lastTripNumber} trên {totalTrips} chuyến
        </p>
        {totalPages > 1 && (
          <nav
            aria-label="Phân trang lịch trình"
            className="flex flex-wrap items-center gap-1"
          >
            {currentPage > 1 ? (
              <Link
                href={`/operator/trips?page=${currentPage - 1}`}
                prefetch={false}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-on-surface hover:bg-surface-container"
              >
                Trước
              </Link>
            ) : (
              <span className="cursor-not-allowed rounded-lg px-3 py-2 text-sm font-semibold text-on-surface-variant/50">
                Trước
              </span>
            )}
            {pageNumbers.map((pageNumber) => (
              <Link
                key={pageNumber}
                href={`/operator/trips?page=${pageNumber}`}
                prefetch={false}
                aria-current={pageNumber === currentPage ? "page" : undefined}
                aria-label={`Trang ${pageNumber}`}
                className={`min-w-9 rounded-lg px-3 py-2 text-center text-sm font-semibold ${
                  pageNumber === currentPage
                    ? "bg-primary-container text-white"
                    : "text-on-surface hover:bg-surface-container"
                }`}
              >
                {pageNumber}
              </Link>
            ))}
            {currentPage < totalPages ? (
              <Link
                href={`/operator/trips?page=${currentPage + 1}`}
                prefetch={false}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-on-surface hover:bg-surface-container"
              >
                Tiếp
              </Link>
            ) : (
              <span className="cursor-not-allowed rounded-lg px-3 py-2 text-sm font-semibold text-on-surface-variant/50">
                Tiếp
              </span>
            )}
          </nav>
        )}
      </div>

      {/* Modal Tạo Chuyến */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <form
            onSubmit={handleCreateTrip}
            aria-modal="true"
            role="dialog"
            aria-labelledby="create-trip-title"
            className="my-auto max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
          >
            <h3
              id="create-trip-title"
              className="font-display text-lg font-bold text-on-surface"
            >
              Mở bán chuyến xe mới
            </h3>
            {tripCreationOptionsError && (
              <p
                role="alert"
                className="rounded-lg border border-error/30 bg-error-container/40 px-3 py-2 text-xs text-on-error-container"
              >
                {tripCreationOptionsError}
              </p>
            )}
            {!tripCreationOptionsError && routes.length === 0 && (
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
                Nhà xe chưa có tuyến đường để mở bán chuyến.
              </p>
            )}
            {!tripCreationOptionsError && coaches.length === 0 && (
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
                Nhà xe chưa có xe đang hoạt động để xếp chuyến.
              </p>
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5 text-xs font-semibold text-on-surface-variant">
                Điểm đi
                <select
                  required
                  disabled={Boolean(tripCreationOptionsError) || routes.length === 0}
                  value={departureProvince}
                  onChange={(event) => {
                    const value = event.currentTarget.value;
                    const firstRoute = routes.find(
                      (route) => route.departure_province === value
                    );
                    setDepartureProvince(value);
                    setDestinationProvince(
                      firstRoute?.destination_province ?? ""
                    );
                    setTicketPrice(
                      firstRoute ? String(firstRoute.base_price) : ""
                    );
                  }}
                  className="min-h-11 w-full rounded-xl border border-outline-variant/40 bg-surface-container-low px-3 text-sm font-medium text-on-surface outline-none focus:border-secondary-container focus:ring-2 focus:ring-secondary-container/30"
                >
                  <option value="">Chọn điểm đi</option>
                  {cityOptions.map((city) => {
                    const location = locations.find(
                      (item) => item.province_name === city
                    );
                    return (
                      <option key={city} value={city}>
                        {city}
                        {location ? ` — ${location.station_name}` : ""}
                      </option>
                    );
                  })}
                </select>
              </label>
              <label className="flex flex-col gap-1.5 text-xs font-semibold text-on-surface-variant">
                Điểm đến
                <select
                  required
                  disabled={Boolean(tripCreationOptionsError) || routes.length === 0}
                  value={destinationProvince}
                  onChange={(event) => {
                    const value = event.currentTarget.value;
                    const matchingRoute = routes.find(
                      (route) =>
                        route.departure_province === departureProvince &&
                        route.destination_province === value
                    );
                    setDestinationProvince(value);
                    setTicketPrice(
                      matchingRoute ? String(matchingRoute.base_price) : ""
                    );
                  }}
                  className="min-h-11 w-full rounded-xl border border-outline-variant/40 bg-surface-container-low px-3 text-sm font-medium text-on-surface outline-none focus:border-secondary-container focus:ring-2 focus:ring-secondary-container/30"
                >
                  <option value="">Chọn điểm đến</option>
                  {cityOptions
                    .filter((city) => city !== departureProvince)
                    .map((city) => {
                      const location = locations.find(
                        (item) => item.province_name === city
                      );
                      return (
                        <option key={city} value={city}>
                          {city}
                          {location ? ` — ${location.station_name}` : ""}
                        </option>
                      );
                    })}
                </select>
              </label>
            </div>
            {departureProvince &&
              destinationProvince &&
              !selectedRoute && (
                <p className="text-xs text-error">
                  Nhà xe chưa cấu hình tuyến {departureProvince} →{" "}
                  {destinationProvince}. Chọn cặp điểm có tuyến hiện hữu.
                </p>
              )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5 text-xs font-semibold text-on-surface-variant">
                Ngày và giờ khởi hành
                <input
                  required
                  type="datetime-local"
                  step={60}
                  value={departureDateTime}
                  onChange={(event) =>
                    setDepartureDateTime(event.currentTarget.value)
                  }
                  className="min-h-11 w-full rounded-xl border border-outline-variant/40 bg-surface-container-low px-3 text-sm font-medium text-on-surface outline-none focus:border-secondary-container focus:ring-2 focus:ring-secondary-container/30"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-xs font-semibold text-on-surface-variant">
                Ngày và giờ đến
                <input
                  required
                  type="datetime-local"
                  step={60}
                  value={arrivalDateTime}
                  onChange={(event) =>
                    setArrivalDateTime(event.currentTarget.value)
                  }
                  className="min-h-11 w-full rounded-xl border border-outline-variant/40 bg-surface-container-low px-3 text-sm font-medium text-on-surface outline-none focus:border-secondary-container focus:ring-2 focus:ring-secondary-container/30"
                />
              </label>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5 text-xs font-semibold text-on-surface-variant">
                Xe
                <select
                  required
                  disabled={Boolean(tripCreationOptionsError) || coaches.length === 0}
                  value={coachId}
                  onChange={(event) => setCoachId(event.currentTarget.value)}
                  className="min-h-11 w-full rounded-xl border border-outline-variant/40 bg-surface-container-low px-3 text-sm font-medium text-on-surface outline-none focus:border-secondary-container focus:ring-2 focus:ring-secondary-container/30"
                >
                  <option value="">Chọn xe</option>
                  {coaches.map((coach) => (
                    <option key={coach.id} value={coach.id}>
                      {coach.license_plate} — {COACH_TYPE_LABELS[coach.coach_type]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1.5 text-xs font-semibold text-on-surface-variant">
                Giá vé (VND)
                <input
                  required
                  type="number"
                  min={1}
                  max={9_999_999_999}
                  step={1000}
                  value={ticketPrice}
                  onChange={(event) => setTicketPrice(event.currentTarget.value)}
                  className="min-h-11 w-full rounded-xl border border-outline-variant/40 bg-surface-container-low px-3 text-sm font-medium text-on-surface outline-none focus:border-secondary-container focus:ring-2 focus:ring-secondary-container/30"
                />
              </label>
            </div>
            {selectedRoute && (
              <p className="text-[11px] text-on-surface-variant">
                Giá gợi ý {new Intl.NumberFormat("vi-VN").format(selectedRoute.base_price)}₫
                {" · "}Thời gian tuyến ước tính{" "}
                {selectedRoute.estimated_duration_minutes} phút. Chuyến mới sẽ
                ở trạng thái Đã lên lịch.
              </p>
            )}
            {tripCreationError && (
              <p
                role="alert"
                className="rounded-lg border border-error/30 bg-error-container/40 px-3 py-2 text-xs text-on-error-container"
              >
                {tripCreationError}
              </p>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={creatingTrip}
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 rounded-lg bg-slate-100 text-xs font-bold"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={
                  creatingTrip ||
                  !selectedRoute ||
                  !coachId ||
                  !departureDateTime ||
                  !arrivalDateTime ||
                  !ticketPrice
                }
                className="rounded-lg bg-secondary-container px-4 py-2 text-xs font-extrabold text-primary-container disabled:cursor-not-allowed disabled:opacity-50"
              >
                {creatingTrip ? "Đang lưu..." : "Lưu & Mở bán"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}