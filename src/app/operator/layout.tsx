// src/app/operator/layout.tsx
import React from "react";
import PortalShell from "@/components/layout/PortalShell";
import { getOperatorPortalName } from "@/services/operator.service";

const OPERATOR_NAV = [
  { label: "Quản lý Lịch chạy (Trips)", href: "/operator/trips", icon: "calendar_month", badge: "Live" },
  { label: "Tuyến & Đội xe", href: "/operator/fleet", icon: "alt_route" },
  { label: "Xác nhận vé", href: "/operator/seat-manifest", icon: "confirmation_number" },
];

export const instant = false;

export default async function OperatorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const operatorNameResult = await getOperatorPortalName();
  const roleSubtitle =
    operatorNameResult.status === "success"
      ? `Nhà xe ${operatorNameResult.name}`
      : operatorNameResult.message;

  return (
    <PortalShell
      roleTitle="OPERATOR PORTAL"
      roleSubtitle={roleSubtitle}
      navItems={OPERATOR_NAV}
    >
      {children}
    </PortalShell>
  );
}