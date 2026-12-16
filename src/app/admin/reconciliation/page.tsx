// src/app/admin/reconciliation/page.tsx
import React from "react";
import PartnerApplicationsClient from "@/components/admin/PartnerApplicationsClient";
import { getAdminPendingPartnerApplications } from "@/services/admin.service";

export const instant = false;

export default async function AdminPartnerApplicationsPage() {
  const result = await getAdminPendingPartnerApplications();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-on-surface">
          Xác nhận tài khoản đối tác nhà xe
        </h1>
        <p className="text-xs text-on-surface-variant mt-1">
          Xem xét hồ sơ đăng ký, rồi duyệt để tạo nhà xe và cấp quyền
          <code className="mx-1">OPERATOR</code> cho tài khoản.
        </p>
      </div>

      <PartnerApplicationsClient
        initialApplications={
          result.status === "success" ? result.applications : []
        }
        loadError={result.status === "error" ? result.message : null}
      />
    </div>
  );
}