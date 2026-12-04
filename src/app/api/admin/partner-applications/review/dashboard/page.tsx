// src/app/admin/dashboard/page.tsx
import React, { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import PartnerApplicationsClient from "@/components/admin/PartnerApplicationsClient";
import {
  getAdminDashboardMetrics,
  getAdminPendingPartnerApplications,
} from "@/services/admin.service";

export const instant = false;

async function AdminDashboardContent() {
  await connection();
  const [result, partnerApplicationsResult] = await Promise.all([
    getAdminDashboardMetrics(),
    getAdminPendingPartnerApplications(),
  ]);

  if (result.status === "error") {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-error/30 bg-error-container/40 p-5 text-on-error-container"
      >
        <h1 className="font-display text-xl font-extrabold">Tổng quan sàn</h1>
        <p className="mt-2 text-sm">{result.message}</p>
      </div>
    );
  }

  const operators = result.operators;
  const totals = operators.reduce(
    (current, operator) => ({
      confirmedGmv: current.confirmedGmv + operator.gmv_vnd,
      confirmedTickets:
        current.confirmedTickets + operator.confirmed_tickets,
      totalBookings: current.totalBookings + operator.total_bookings,
      confirmedBookings:
        current.confirmedBookings + operator.confirmed_bookings,
      activeOperators:
        current.activeOperators + Number(operator.status === "ACTIVE"),
    }),
    {
      confirmedGmv: 0,
      confirmedTickets: 0,
      totalBookings: 0,
      confirmedBookings: 0,
      activeOperators: 0,
    }
  );
  const numberFormat = new Intl.NumberFormat("vi-VN");
  const currencyFormat = new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  });
  const formatConfirmationRate = (confirmed: number, total: number) =>
    total === 0
      ? "—"
      : new Intl.NumberFormat("vi-VN", {
          style: "percent",
          maximumFractionDigits: 2,
        }).format(confirmed / total);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-on-surface">
            Tổng quan Sàn & Quản lý Mạng lưới Nhà xe
          </h1>
          <p className="text-xs text-on-surface-variant mt-1">
            Dữ liệu tổng hợp toàn hệ thống từ Supabase; vé và GMV tính các đơn đã xác nhận hoặc đã lên xe.
          </p>
        </div>
        <Link
          href="/admin/reconciliation"
          className="px-4 py-2.5 rounded-xl bg-primary-container text-white text-xs font-bold"
        >
          Sang trang Đối soát & Hoàn tiền ➔
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: "Tổng GMV đã xác nhận",
            value: currencyFormat.format(totals.confirmedGmv),
            caption: "Toàn bộ đơn PAID/CHECKED_IN trong hệ thống",
          },
          {
            label: "Tổng vé đã xác nhận",
            value: `${numberFormat.format(totals.confirmedTickets)} vé`,
            caption: "Số ghế thuộc các đơn PAID/CHECKED_IN",
          },
          {
            label: "Nhà xe đang hoạt động",
            value: `${numberFormat.format(totals.activeOperators)} nhà xe`,
            caption: "Trạng thái ACTIVE",
          },
          {
            label: "Tỷ lệ xác nhận toàn hệ thống",
            value: formatConfirmationRate(
              totals.confirmedBookings,
              totals.totalBookings
            ),
            caption: "Đơn PAID/CHECKED_IN trên tổng số đơn",
          },
        ].map((item) => (
          <div
            key={item.label}
            className="bg-white rounded-2xl p-5 border border-slate-200"
          >
            <span className="text-xs text-on-surface-variant block">
              {item.label}
            </span>
            <span className="font-display text-xl font-extrabold text-primary-container block mt-1">
              {item.value}
            </span>
            <span className="mt-1 block text-[11px] text-on-surface-variant">
              {item.caption}
            </span>
          </div>
        ))}
      </div>

      <PartnerApplicationsClient
        initialApplications={
          partnerApplicationsResult.status === "success"
            ? partnerApplicationsResult.applications
            : []
        }
        loadError={
          partnerApplicationsResult.status === "error"
            ? partnerApplicationsResult.message
            : null
        }
      />

      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-on-surface-variant">
              <th className="py-3.5 px-4">Mã / Tên Nhà Xe</th>
              <th className="py-3.5 px-4">Tuyến • Xe • Chuyến sắp chạy</th>
              <th className="py-3.5 px-4">Vé đã xác nhận</th>
              <th className="py-3.5 px-4">Doanh thu GMV</th>
              <th className="py-3.5 px-4">Tỷ lệ xác nhận</th>
              <th className="py-3.5 px-4">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-xs">
            {operators.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-10 text-center text-sm text-on-surface-variant"
                >
                  Chưa có nhà xe trong hệ thống.
                </td>
              </tr>
            ) : (
              operators.map((op) => (
                <tr key={op.id}>
                  <td className="py-4 px-4">
                    <span className="font-bold text-primary-container block">
                      {op.name}
                    </span>
                    <span className="text-on-surface-variant">
                      {op.code || "—"} • Hotline: {op.hotline || "—"}
                    </span>
                  </td>
                  <td className="py-4 px-4">
                    {numberFormat.format(op.routes_count)} tuyến •{" "}
                    {numberFormat.format(op.active_coaches_count)} xe •{" "}
                    {numberFormat.format(op.upcoming_trips_count)} chuyến
                  </td>
                  <td className="py-4 px-4 font-bold">
                    {numberFormat.format(op.confirmed_tickets)} vé
                  </td>
                  <td className="py-4 px-4 font-bold tabular-nums">
                    {currencyFormat.format(op.gmv_vnd)}
                  </td>
                  <td className="py-4 px-4 font-bold">
                    {formatConfirmationRate(
                      op.confirmed_bookings,
                      op.total_bookings
                    )}
                  </td>
                  <td className="py-4 px-4">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                        op.status === "ACTIVE"
                          ? "bg-emerald-100 text-emerald-800"
                          : op.status === "PENDING_APPROVAL"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {op.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-10 w-64 animate-pulse rounded-lg bg-surface-container-high" />
          <div className="h-72 animate-pulse rounded-2xl bg-surface-container-high" />
        </div>
      }
    >
      <AdminDashboardContent />
    </Suspense>
  );
}