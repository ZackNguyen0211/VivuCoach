"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import BookingStepHeader from "@/components/layout/BookingStepHeader";

interface CheckoutPaymentClientProps {
  tripId: string;
  seatList: string[];
  pickupStopId: string;
  dropoffStopId: string;
  amount: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getErrorMessage(value: unknown, fallback: string): string {
  if (isRecord(value) && typeof value.error === "string") return value.error;
  return fallback;
}

export default function CheckoutPaymentClient({
  tripId,
  seatList,
  pickupStopId,
  dropoffStopId,
  amount,
}: CheckoutPaymentClientProps) {
  const router = useRouter();
  const [creatingBooking, setCreatingBooking] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [customerName, setCustomerName] = useState("Nguyễn Hà Thành");
  const [customerPhone, setCustomerPhone] = useState("0912345678");
  const [customerEmail, setCustomerEmail] = useState("thanh.nguyen@gmail.com");
  const formattedAmount = new Intl.NumberFormat("vi-VN").format(amount);

  const handleCreateBooking = async () => {
    if (!tripId || seatList.length === 0) {
      setBookingError("Thiếu thông tin chuyến hoặc ghế. Vui lòng chọn lại.");
      return;
    }
    if (customerName.trim().length < 2) {
      setBookingError("Vui lòng nhập họ tên hành khách.");
      return;
    }
    if (customerPhone.trim().length < 8) {
      setBookingError("Vui lòng nhập số điện thoại hợp lệ.");
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(customerEmail.trim())) {
      setBookingError("Vui lòng nhập địa chỉ email hợp lệ.");
      return;
    }

    setCreatingBooking(true);
    setBookingError("");

    try {
      const response = await fetch("/api/bookings/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tripId,
          seatCodes: seatList,
          customerName,
          customerPhone,
          customerEmail,
          pickupStopId,
          dropoffStopId,
        }),
      });
      const result: unknown = await response.json();
      if (!response.ok) throw new Error(getErrorMessage(result, "Không thể đặt vé."));
      if (!isRecord(result) || typeof result.booking_code !== "string") {
        throw new Error("Phản hồi đặt vé không hợp lệ.");
      }

      router.replace("/me/bookings");
      router.refresh();
    } catch (error) {
      setBookingError(error instanceof Error ? error.message : "Không thể đặt vé.");
    } finally {
      setCreatingBooking(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface pb-16">
      <BookingStepHeader currentStep={3} />

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-6 pt-8 lg:grid-cols-12 lg:px-12">
        <div className="space-y-6 lg:col-span-7">
          <section className="rounded-2xl border border-outline-variant/30 bg-surface-container-lowest p-6 shadow-xs">
            <h2 className="mb-4 font-display text-lg font-bold text-on-surface">
              1. Thông tin hành khách
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-on-surface">Họ và tên hành khách *</label>
                <input type="text" value={customerName} onChange={(event) => setCustomerName(event.target.value)}
                  className="w-full rounded-xl border border-outline-variant/50 bg-surface-container-low px-4 py-3 text-sm font-semibold" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-on-surface">Số điện thoại liên hệ *</label>
                <input type="tel" value={customerPhone} onChange={(event) => setCustomerPhone(event.target.value)}
                  className="w-full rounded-xl border border-outline-variant/50 bg-surface-container-low px-4 py-3 text-sm font-semibold" />
              </div>
              <div className="md:col-span-2">
                <label className="mb-1 block text-xs font-bold text-on-surface">Email nhận vé điện tử *</label>
                <input type="email" value={customerEmail} onChange={(event) => setCustomerEmail(event.target.value)}
                  className="w-full rounded-xl border border-outline-variant/50 bg-surface-container-low px-4 py-3 text-sm font-semibold" />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-outline-variant/30 bg-surface-container-lowest p-6 shadow-xs">
            <h2 className="mb-4 font-display text-lg font-bold text-on-surface">2. Phương thức thanh toán</h2>
            <div className="flex items-start gap-4 rounded-xl border-2 border-secondary-container bg-secondary-fixed/30 p-4">
              <span className="material-symbols-outlined text-3xl text-secondary">payments</span>
              <div>
                <h3 className="font-display text-sm font-extrabold text-primary-container">Thanh toán tiền mặt</h3>
                <p className="mt-1 text-xs leading-relaxed text-on-surface-variant">
                  Thanh toán trực tiếp cho nhà xe. Vé của bạn sẽ ở trạng thái chưa thanh toán cho đến khi nhà xe xác nhận đã nhận tiền.
                </p>
              </div>
            </div>
          </section>
        </div>

        <aside className="lg:col-span-5">
          <div className="space-y-5 rounded-2xl bg-primary-container p-6 text-on-primary shadow-xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <span className="text-xs font-bold uppercase text-secondary-container">Ghế đã chọn</span>
                <h3 className="font-mono text-xl font-extrabold text-white">{seatList.join(", ")}</h3>
              </div>
              <div className="text-right">
                <span className="block text-xs text-on-primary-container">Tổng thanh toán</span>
                <span className="font-display text-2xl font-extrabold tabular-nums text-secondary-container">{formattedAmount}₫</span>
              </div>
            </div>
            <div className="rounded-xl bg-white/10 p-4 text-sm">
              <div className="flex items-center gap-2 font-bold text-secondary-container">
                <span className="material-symbols-outlined">storefront</span>
                Thanh toán tiền mặt cho nhà xe
              </div>
              <p className="mt-2 text-xs leading-relaxed text-on-primary-container">
                Vé chỉ có hiệu lực sau khi nhà xe xác nhận thanh toán thành công.
              </p>
            </div>
            {bookingError && <div className="rounded-xl border border-error/30 bg-error/10 px-4 py-3 text-xs font-bold text-white">{bookingError}</div>}
            <button type="button" disabled={creatingBooking} onClick={handleCreateBooking}
              className="w-full rounded-xl bg-white py-4 font-display text-sm font-extrabold text-primary-container shadow-lg transition-all hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50">
              {creatingBooking ? "ĐANG ĐẶT VÉ..." : "ĐẶT VÉ & CHỜ XÁC NHẬN"}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
