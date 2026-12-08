"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { BookingStatus } from "@/types/booking";
import type { OperatorBookingConfirmation } from "@/types/portal";

export default function SeatManifestClient({
  initialBookings,
}: {
  initialBookings: OperatorBookingConfirmation[];
}) {
  const router = useRouter();
  const [bookings, setBookings] = useState(initialBookings);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyCode, setBusyCode] = useState<string | null>(null);

  useEffect(() => {
    const refreshVisibleBookings = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const intervalId = window.setInterval(refreshVisibleBookings, 15000);
    window.addEventListener("focus", refreshVisibleBookings);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", refreshVisibleBookings);
    };
  }, [router]);

  const handleBookingAction = async (
    bookingId: string,
    bookingCode: string,
    action: "confirm" | "reject"
  ) => {
    setBusyCode(bookingId);
    setActionError(null);
    setActionMessage(null);
    try {
      const response = await fetch(`/api/operator/bookings/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingCode }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        throw new Error(
          typeof result === "object" &&
            result !== null &&
            "error" in result
            ? String((result as { error: unknown }).error)
            : "Không thể cập nhật vé."
        );
      }

      const nextStatus: BookingStatus =
        action === "confirm" ? "PAID" : "CANCELLED_UNPAID";
      setBookings((previous) =>
        previous.map((booking) =>
          booking.booking_id === bookingId
            ? { ...booking, status: nextStatus }
            : booking
        )
      );
      setActionMessage(
        action === "confirm"
          ? `Đã xác nhận thanh toán tiền mặt cho vé ${bookingCode}. Vé đã có hiệu lực.`
          : `Đã từ chối vé ${bookingCode}. Vé đã bị hủy do chưa thanh toán thành công.`
      );
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Không thể cập nhật vé."
      );
    } finally {
      setBusyCode(null);
    }
  };

  const pendingCount = bookings.filter(
    (booking) => booking.status === "PENDING"
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="text-xs font-bold uppercase text-secondary">
            Quản lý vé nhà xe
          </span>
          <h1 className="mt-1 font-display text-xl font-extrabold text-on-surface">
            Xác nhận vé
          </h1>
          <p className="mt-1 text-sm text-on-surface-variant">
            Vé khách đặt sẽ ở trạng thái chờ xác nhận cho đến khi nhà xe xử lý thanh toán tiền mặt.
          </p>
        </div>
        <div className="rounded-xl bg-amber-50 px-4 py-3 text-sm font-bold text-amber-800">
          {pendingCount} vé đang chờ xác nhận
        </div>
      </div>

      {actionMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-100 border border-emerald-300 text-emerald-900 text-xs font-bold">
          {actionMessage}
        </div>
      )}
      {actionError && (
        <div className="p-3.5 rounded-xl bg-error-container text-on-error-container text-xs font-bold">
          {actionError}
        </div>
      )}

      {bookings.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center">
          <span className="material-symbols-outlined text-4xl text-on-surface-variant">
            confirmation_number
          </span>
          <h2 className="mt-3 font-display text-lg font-bold text-on-surface">
            Chưa có vé đặt cho các chuyến xe của nhà xe
          </h2>
          <p className="mt-1 text-sm text-on-surface-variant">
            Vé mới sẽ xuất hiện tại đây với trạng thái chờ xác nhận.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-on-surface-variant">
                <th className="px-4 py-3.5">Chuyến xe</th>
                <th className="px-4 py-3.5">Mã vé</th>
                <th className="px-4 py-3.5">Hành khách</th>
                <th className="px-4 py-3.5">Ghế / Điểm đón trả</th>
                <th className="px-4 py-3.5">Tổng tiền</th>
                <th className="px-4 py-3.5">Trạng thái vé</th>
                <th className="px-4 py-3.5">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {bookings.map((booking) => (
                <tr key={booking.booking_id} className="align-top">
                  <td className="px-4 py-4">
                    <span className="block font-bold">{booking.route_name}</span>
                    <span className="mt-1 block text-on-surface-variant">
                      {booking.trip_code} · {formatDeparture(booking.departure_time)}
                    </span>
                  </td>
                  <td className="px-4 py-4 font-mono font-bold">
                    {booking.booking_code}
                  </td>
                  <td className="px-4 py-4">
                    <span className="block font-bold">{booking.customer_name}</span>
                    <span className="text-on-surface-variant">
                      {booking.customer_phone}
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <span className="block font-bold">
                      {booking.seat_codes.length
                        ? booking.seat_codes.join(", ")
                        : "Đã hủy giữ ghế"}
                    </span>
                    <span className="mt-1 block">Đón: {booking.pickup_point}</span>
                    <span className="text-on-surface-variant">
                      Trả: {booking.dropoff_point}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-4 font-bold tabular-nums">
                    {new Intl.NumberFormat("vi-VN").format(booking.total_amount)}₫
                  </td>
                  <td className="px-4 py-4">
                    <span
                      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 font-bold text-[11px] ${statusClasses(booking.status)}`}
                    >
                      {statusLabel(booking.status)}
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    {booking.status === "PENDING" ? (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={busyCode === booking.booking_id}
                          onClick={() =>
                            handleBookingAction(
                              booking.booking_id,
                              booking.booking_code,
                              "confirm"
                            )
                          }
                          className="rounded-lg bg-emerald-600 px-3 py-2 font-bold text-white disabled:opacity-50"
                        >
                          Xác nhận
                        </button>
                        <button
                          type="button"
                          disabled={busyCode === booking.booking_id}
                          onClick={() =>
                            handleBookingAction(
                              booking.booking_id,
                              booking.booking_code,
                              "reject"
                            )
                          }
                          className="rounded-lg bg-error px-3 py-2 font-bold text-white disabled:opacity-50"
                        >
                          Từ chối
                        </button>
                      </div>
                    ) : (
                      <span className="text-on-surface-variant">Đã xử lý</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function formatDeparture(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Chưa có giờ khởi hành";
  return new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(date);
}

function statusLabel(status: BookingStatus): string {
  const labels: Record<BookingStatus, string> = {
    PENDING: "CHỜ NHÀ XE XÁC NHẬN",
    PAID: "ĐÃ XÁC NHẬN",
    EXPIRED: "ĐÃ HẾT HẠN",
    CHECKED_IN: "ĐÃ LÊN XE",
    CANCELLED_PENDING_REFUND: "CHỜ HOÀN TIỀN",
    CANCELLED_UNPAID: "ĐÃ TỪ CHỐI",
    REFUNDED: "ĐÃ HOÀN TIỀN",
  };
  return labels[status];
}

function statusClasses(status: BookingStatus): string {
  if (status === "PENDING") return "bg-amber-100 text-amber-800";
  if (status === "PAID" || status === "CHECKED_IN") {
    return "bg-emerald-100 text-emerald-800";
  }
  if (status === "CANCELLED_UNPAID" || status === "EXPIRED") {
    return "bg-error-container text-on-error-container";
  }
  return "bg-slate-100 text-slate-700";
}
