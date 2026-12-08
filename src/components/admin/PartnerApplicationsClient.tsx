"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import type { AdminPartnerApplication } from "@/types/portal";

const FLEET_SIZE_LABELS: Record<AdminPartnerApplication["fleet_size"], string> = {
  "1-5": "1–5 xe",
  "6-15": "6–15 xe",
  gt15: "Trên 15 xe",
};

function getErrorMessage(value: unknown) {
  if (typeof value !== "object" || value === null) return null;
  const error = (value as Record<string, unknown>).error;
  return typeof error === "string" ? error : null;
}

export default function PartnerApplicationsClient({
  initialApplications,
  loadError,
}: {
  initialApplications: AdminPartnerApplication[];
  loadError: string | null;
}) {
  const router = useRouter();
  const [reviewedIds, setReviewedIds] = useState<Set<string>>(() => new Set());
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const applications = initialApplications.filter(
    (application) => !reviewedIds.has(application.id)
  );

  const reviewApplication = async (
    application: AdminPartnerApplication,
    decision: "APPROVED" | "REJECTED"
  ) => {
    if (
      decision === "REJECTED" &&
      !window.confirm(`Từ chối hồ sơ của ${application.brand_name}?`)
    ) {
      return;
    }

    setProcessingId(application.id);
    setActionError(null);
    setActionMessage(null);

    try {
      const response = await fetch(
        "/api/admin/partner-applications/review",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            applicationId: application.id,
            decision,
          }),
        }
      );
      const result: unknown = await response.json();
      if (!response.ok) {
        throw new Error(
          getErrorMessage(result) ?? "Không thể cập nhật hồ sơ đối tác."
        );
      }

      setReviewedIds((current) => new Set(current).add(application.id));
      setActionMessage(
        decision === "APPROVED"
          ? `Đã duyệt ${application.brand_name}; tài khoản đã được cấp quyền nhà xe.`
          : `Đã từ chối hồ sơ ${application.brand_name}.`
      );
      router.refresh();
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Không thể cập nhật hồ sơ."
      );
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="flex flex-col gap-2 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-extrabold text-on-surface">
            Hồ sơ nhà xe chờ duyệt
          </h2>
          <p className="mt-1 text-xs text-on-surface-variant">
            Duyệt để tạo nhà xe và cấp quyền OPERATOR cho tài khoản đã xác nhận email.
          </p>
        </div>
        <span className="w-fit rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
          {applications.length} hồ sơ
        </span>
      </div>

      <div className="space-y-3 p-5">
        {loadError && (
          <p
            role="alert"
            className="rounded-xl bg-error-container/40 p-3 text-sm text-on-error-container"
          >
            {loadError}
          </p>
        )}
        {actionError && (
          <p
            role="alert"
            className="rounded-xl bg-error-container/40 p-3 text-sm text-on-error-container"
          >
            {actionError}
          </p>
        )}
        {actionMessage && (
          <p
            role="status"
            className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800"
          >
            {actionMessage}
          </p>
        )}

        {!loadError && applications.length === 0 ? (
          <p className="py-8 text-center text-sm text-on-surface-variant">
            Hiện không có hồ sơ nào cần xét duyệt.
          </p>
        ) : (
          applications.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead className="text-[11px] font-bold uppercase text-on-surface-variant">
                  <tr className="border-b border-slate-200">
                    <th className="px-3 py-3">Nhà xe</th>
                    <th className="px-3 py-3">Liên hệ</th>
                    <th className="px-3 py-3">Quy mô</th>
                    <th className="px-3 py-3">Ngày gửi</th>
                    <th className="px-3 py-3">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {applications.map((application) => (
                    <tr key={application.id}>
                      <td className="px-3 py-4">
                        <span className="block font-bold text-primary-container">
                          {application.brand_name}
                        </span>
                        {!application.user_id && (
                          <span className="mt-1 block text-amber-700">
                            Hồ sơ cũ chưa liên kết tài khoản
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-4">
                        <span className="block">{application.phone}</span>
                        <span className="mt-1 block text-on-surface-variant">
                          {application.email}
                        </span>
                      </td>
                      <td className="px-3 py-4">
                        {FLEET_SIZE_LABELS[application.fleet_size]}
                      </td>
                      <td className="px-3 py-4">
                        {new Intl.DateTimeFormat("vi-VN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        }).format(new Date(application.created_at))}
                      </td>
                      <td className="px-3 py-4">
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={processingId !== null}
                            onClick={() =>
                              void reviewApplication(application, "APPROVED")
                            }
                            className="rounded-lg bg-emerald-700 px-3 py-2 font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {processingId === application.id
                              ? "Đang xử lý..."
                              : "Duyệt"}
                          </button>
                          <button
                            type="button"
                            disabled={processingId !== null}
                            onClick={() =>
                              void reviewApplication(application, "REJECTED")
                            }
                            className="rounded-lg border border-rose-200 px-3 py-2 font-bold text-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            Từ chối
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </div>
    </section>
  );
}
