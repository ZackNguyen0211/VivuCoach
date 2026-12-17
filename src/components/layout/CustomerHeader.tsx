// src/components/layout/CustomerHeader.tsx
"use client";

import React, { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";

const NAV_ITEMS = [
  { label: "Trang chủ", href: "/" },
  { label: "Tìm chuyến & Đặt vé", href: "/search" },
  { label: "Vé của tôi", href: "/me/bookings" },
  { label: "Đối tác Nhà xe", href: "/partner/register" },
];

function NavLinks({
  isMobile = false,
  onItemClick,
}: {
  isMobile?: boolean;
  onItemClick?: () => void;
}) {
  const pathname = usePathname();

  return (
    <>
      {NAV_ITEMS.map((item) => {
        const isActive = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onItemClick}
            className={`${
              isMobile
                ? "px-3 py-2.5"
                : "flex min-h-10 flex-none items-center whitespace-nowrap px-2.5 py-2 transition-colors"
            } text-xs rounded-lg ${
              isActive
                ? "bg-surface-container text-primary-container font-semibold"
                : "text-on-surface-variant hover:text-on-surface font-medium"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </>
  );
}

function NavLinksFallback({ isMobile = false }: { isMobile?: boolean }) {
  return (
    <>
      {NAV_ITEMS.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={`${
            isMobile
              ? "px-3 py-2.5"
              : "flex min-h-10 flex-none items-center whitespace-nowrap px-2.5 py-2 transition-colors"
          } text-xs rounded-lg text-on-surface-variant hover:text-on-surface font-medium`}
        >
          {item.label}
        </Link>
      ))}
    </>
  );
}

export default function CustomerHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [role, setRole] = useState("");
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();
    let active = true;
    let currentUserId: string | null = null;

    const updateAccount = (user: User | null) => {
      currentUserId = user?.id ?? null;
      if (!user) {
        setDisplayName("");
        setRole("");
        return;
      }

      setDisplayName(user.email || "Tài khoản");
      setRole("USER");

      queueMicrotask(() => {
        void supabase
          .from("users")
          .select("full_name, role")
          .eq("id", user.id)
          .maybeSingle()
          .then(({ data: profile, error }) => {
            if (!active || currentUserId !== user.id) return;
            if (error) {
              console.error("Unable to load the signed-in user profile:", error.message);
              return;
            }
            setDisplayName(profile?.full_name || user.email || "Tài khoản");
            setRole(profile?.role || "USER");
          });
      });
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      updateAccount(session?.user ?? null);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-surface/90 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
      <div className="h-18 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
        <Link href="/" className="group flex shrink-0 items-center gap-1.5">
          <div className="w-8 h-8 rounded-lg bg-primary-container flex items-center justify-center shadow-sm">
            <span className="material-symbols-outlined text-secondary-container text-xl">
              directions_bus
            </span>
          </div>
          <div className="flex flex-col">
            <span className="font-display text-lg tracking-tight font-bold text-primary-container leading-none">
              ViVu<span className="text-secondary-container">Coach</span>
            </span>
            <span className="text-[8px] font-bold text-on-surface-variant tracking-wider uppercase mt-1">
              Premium Mobility
            </span>
          </div>
        </Link>

        <nav
          aria-label="Điều hướng chính"
          className="hidden min-w-0 flex-1 items-center justify-start gap-0.5 overflow-x-auto md:flex xl:justify-center"
        >
          <Suspense fallback={<NavLinksFallback />}>
            <NavLinks />
          </Suspense>
        </nav>

        {/* Right Actions */}
        <div className="flex shrink-0 items-center gap-1">
          {displayName ? (
            <div className="hidden min-w-0 items-center gap-1 md:flex">
              <Link
                href={
                  role === "ADMIN"
                    ? "/admin/dashboard"
                    : role === "OPERATOR"
                      ? "/operator/trips"
                      : "/me/bookings"
                }
                title={displayName}
                className="inline-flex min-h-10 max-w-32 items-center gap-1 rounded-lg bg-surface-container px-2 text-[10px] font-bold"
              >
                <span className="material-symbols-outlined shrink-0 text-[15px]">
                  account_circle
                </span>
                <span className="truncate">{displayName}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="min-h-10 shrink-0 rounded-lg px-2 text-[10px] font-bold text-error transition-all duration-200 hover:-translate-y-0.5 hover:bg-error/10 hover:shadow-sm active:scale-[0.98] motion-reduce:transition-none"
              >
                Đăng xuất
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="hidden md:flex min-h-10 items-center gap-1 rounded-lg bg-primary-container px-3 text-on-primary hover:bg-[#1e3e62] transition-colors shadow-sm text-[10px] font-semibold whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-secondary-container text-base">
                stars
              </span>
              <span>ViVuClub / Đăng nhập</span>
            </Link>
          )}

          <button
            type="button"
            aria-label="Mở menu"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden min-h-9 min-w-9 p-1.5 rounded-lg hover:bg-surface-container text-on-surface"
          >
            <span className="material-symbols-outlined text-xl">
              {mobileMenuOpen ? "close" : "menu"}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-x-0 top-18 bg-surface-container-lowest shadow-xl px-4 py-4 border-t border-outline-variant/30">
          <nav className="flex flex-col gap-1.5">
            {displayName && (
              <Link
                href={
                  role === "ADMIN"
                    ? "/admin/dashboard"
                    : role === "OPERATOR"
                      ? "/operator/trips"
                      : "/me/bookings"
                }
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-10 items-center gap-2 rounded-lg bg-surface-container px-3 py-2.5 text-[13px] font-bold text-primary-container"
              >
                <span className="material-symbols-outlined text-lg">
                  account_circle
                </span>
                <span className="truncate">{displayName}</span>
              </Link>
            )}
            <Suspense fallback={<NavLinksFallback isMobile />}>
              <NavLinks
                isMobile
                onItemClick={() => setMobileMenuOpen(false)}
              />
            </Suspense>
            <div className="pt-3 mt-2 border-t border-outline-variant/30 flex flex-col gap-2">
              {displayName ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="min-h-10 flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-primary-container text-on-primary text-[13px] font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:bg-error hover:shadow-md active:scale-[0.98] motion-reduce:transition-none"
                >
                  <span className="material-symbols-outlined text-secondary-container text-[18px]">
                    logout
                  </span>
                  <span>Đăng xuất</span>
                </button>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-10 flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-primary-container text-on-primary text-[13px] font-semibold"
                >
                  <span className="material-symbols-outlined text-secondary-container text-[18px]">
                    stars
                  </span>
                  <span>Đăng nhập Google / ViVuClub</span>
                </Link>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}