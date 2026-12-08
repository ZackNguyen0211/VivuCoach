"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type {
  BookingStatus,
  MyBookingTicket,
  MyBookingsResult,
} from "@/types/booking";

type TicketTab = "upcoming" | "completed" | "cancelled" | "all";

interface MyBookingsClientProps {
  initialResult: MyBookingsResult;
}

const TABS: Array<{
  id: TicketTab;
  label: string;
  icon: string;
}> = [
  { id: "upcoming", label: "Sắp khởi hành", icon: "departure_board" },
  { id: "completed", label: "Đã hoàn thành", icon: "task_alt" },
  { id: "cancelled", label: "Đã hủy / Hết hạn", icon: "cancel" },
  { id: "all", label: "Tất cả vé", icon: "confirmation_number" },
];

const DATE_FORMATTER = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "Asia/Ho_Chi_Minh",
});
const TIME_FORMATTER = new Intl.DateTimeFormat("vi-VN", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "Asia/Ho_Chi_Minh",
});
const CURRENCY_FORMATTER = new Intl.NumberFormat("vi-VN");
const NO_TICKETS: MyBookingTicket[] = [];

function isCancelled(ticket: MyBookingTicket): boolean {
  return (
    ticket.trip_status === "CANCELLED" ||
    ticket.payment_expired ||
    ticket.status === "EXPIRED" ||
    ticket.status === "CANCELLED_UNPAID" ||
    ticket.status === "CANCELLED_PENDING_REFUND" ||
    ticket.status === "REFUNDED"
  );
}

function getTicketTab(ticket: MyBookingTicket): Exclude<TicketTab, "all"> {
  if (isCancelled(ticket)) return "cancelled";
  if (ticket.journey_completed) return "completed";
  return "upcoming";
}

function statusLabel(ticket: MyBookingTicket): string {
  if (ticket.trip_status === "CANCELLED") return "Chuyến đã hủy";
  if (ticket.payment_expired || ticket.status === "EXPIRED") {
    return "Thanh toán đã hết hạn";
  }
  if (ticket.status === "CANCELLED_UNPAID") {
    return "Đã hủy - chưa thanh toán";
  }

  const labels: Record<BookingStatus, string> = {
    PENDING: "Chờ nhà xe xác nhận",
    PAID: ticket.journey_completed ? "Đã hoàn thành" : "Vé có hiệu lực",
    EXPIRED: "Đã hết hạn",
    CHECKED_IN: ticket.journey_completed ? "Đã hoàn thành" : "Đã lên xe",
    CANCELLED_PENDING_REFUND: "Đang chờ hoàn tiền",
    CANCELLED_UNPAID: "Đã hủy - chưa thanh toán",
    REFUNDED: "Đã hoàn tiền",
  };
  return labels[ticket.status];
}

function formatTime(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "--:--" : TIME_FORMATTER.format(date);
}

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Chưa có ngày" : DATE_FORMATTER.format(date);
}

function formatDuration(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return "Thời lượng chưa cập nhật";
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return hours > 0
    ? `${hours} giờ${remainingMinutes ? ` ${remainingMinutes} phút` : ""}`
    : `${remainingMinutes} phút`;
}

function matchesSearch(ticket: MyBookingTicket, searchTerm: string): boolean {
  const query = searchTerm.trim().toLocaleLowerCase("vi");
  if (!query) return true;

  const searchable = [
    ticket.booking_code,
    ticket.customer_phone,
    ticket.departure_province,
    ticket.destination_province,
    ticket.departure_station,
    ticket.destination_station,
    ...ticket.seat_codes,
  ];
  return searchable.some((value) => value.toLocaleLowerCase("vi").includes(query));
}

function TicketStatus({ ticket }: { ticket: MyBookingTicket }) {
  const cancelled = isCancelled(ticket);
  const paid = ticket.status === "PAID" || ticket.status === "CHECKED_IN";
  const colors = cancelled
    ? "bg-error-container/70 text-on-error-container"
    : paid
      ? "bg-emerald-500/15 text-emerald-700"
      : "bg-secondary-container/20 text-on-secondary-container";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold ${colors}`}
    >
      <span className="material-symbols-outlined text-[15px]">
        {cancelled ? "info" : paid ? "verified" : "schedule"}
      </span>
      {statusLabel(ticket)}
    </span>
  );
}

function TicketCard({
  ticket,
  copiedCode,
  onCopy,
}: {
  ticket: MyBookingTicket;
  copiedCode: string | null;
  onCopy: (code: string) => void;
}) {
  const canOpenQr =
    (ticket.status === "PAID" || ticket.status === "CHECKED_IN") &&
    ticket.trip_status !== "CANCELLED" &&
    Boolean(ticket.qr_token);

  return (
    <article
      onClick={() => {
        if (ticket.status === "PENDING") {
          window.alert(
            "Vé đang chờ nhà xe xác nhận sau khi nhận thanh toán tiền mặt."
          );
        }
      }}
      className="overflow-hidden rounded-2xl border border-outline-variant/30 bg-surface-container-lowest shadow-sm transition-shadow duration-200 hover:shadow-lg cursor-pointer"
    >
      <div className="flex flex-col gap-3 bg-primary-container px-4 py-3 text-on-primary sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <TicketStatus ticket={ticket} />
          {ticket.status === "PENDING" && !ticket.payment_expired && (
            <span className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-on-primary-container">
              Vé sẽ có hiệu lực sau khi nhà xe xác nhận thanh toán
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-on-primary-container">
            Mã vé
          </span>
          <span className="font-mono text-sm font-extrabold tracking-wide text-secondary-container">
            {ticket.booking_code}
          </span>
          <button
            type="button"
            onClick={() => onCopy(ticket.booking_code)}
            aria-label={`Sao chép mã vé ${ticket.booking_code}`}
            title={copiedCode === ticket.booking_code ? "Đã sao chép" : "Sao chép mã vé"}
            className="rounded-md p-1 text-on-primary-container transition-colors hover:bg-white/10 hover:text-white"
          >
            <span className="material-symbols-outlined text-[17px]">
              {copiedCode === ticket.booking_code ? "check" : "content_copy"}
            </span>
          </button>
        </div>
      </div>

      <div className="space-y-5 p-4 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-surface-container text-primary-container">
              <span className="material-symbols-outlined text-2xl">airport_shuttle</span>
            </div>
            <div className="min-w-0">
              <h2 className="truncate font-display text-base font-extrabold text-primary-container">
                {ticket.operator_name}
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-on-surface-variant">
                {ticket.coach_type_label}
                {ticket.license_plate ? ` · ${ticket.license_plate}` : ""}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 self-start rounded-lg bg-surface-container-low px-3 py-2 text-xs font-semibold text-on-surface-variant sm:self-auto">
            <span className="material-symbols-outlined text-[17px] text-secondary">
              event_seat
            </span>
            {ticket.seat_codes.length > 0
              ? `Ghế ${ticket.seat_codes.join(", ")}`
              : "Chưa có thông tin ghế"}
          </div>
        </div>

        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-xl bg-surface-container-low/70 p-4 sm:gap-4 sm:p-5">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
              {formatDate(ticket.departure_time)}
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-primary-container sm:text-3xl">
              {formatTime(ticket.departure_time)}
            </p>
            <p className="mt-1 truncate text-sm font-bold text-on-surface">
              {ticket.departure_province}
            </p>
            <p className="mt-0.5 line-clamp-2 text-xs text-on-surface-variant">
              {ticket.departure_station || ticket.departure_address || "Điểm đón chưa cập nhật"}
            </p>
          </div>

          <div className="flex w-20 flex-col items-center px-1 sm:w-28">
            <span className="max-w-full truncate text-center text-[10px] font-medium text-on-surface-variant">
              {formatDuration(ticket.duration_minutes)}
            </span>
            <div className="relative my-2 w-full border-t border-dashed border-outline-variant">
              <span className="material-symbols-outlined absolute -right-1.5 -top-[11px] text-[18px] text-secondary">
                directions_bus
              </span>
            </div>
            <span className="text-[10px] font-bold text-on-surface-variant">Một chiều</span>
          </div>

          <div className="min-w-0 text-right">
            <p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
              {formatDate(ticket.arrival_time)}
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-primary-container sm:text-3xl">
              {formatTime(ticket.arrival_time)}
            </p>
            <p className="mt-1 truncate text-sm font-bold text-on-surface">
              {ticket.destination_province}
            </p>
            <p className="mt-0.5 line-clamp-2 text-xs text-on-surface-variant">
              {ticket.destination_station ||
                ticket.destination_address ||
                "Điểm trả chưa cập nhật"}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-outline-variant/30 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-xs">
            <div>
              <span className="block text-on-surface-variant">Hành khách</span>
              <span className="mt-0.5 block font-bold text-on-surface">
                {ticket.customer_name}
              </span>
            </div>
            <div>
              <span className="block text-on-surface-variant">Tổng tiền</span>
              <span className="mt-0.5 block font-bold text-primary-container">
                {CURRENCY_FORMATTER.format(ticket.total_amount)}₫
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            {ticket.operator_hotline && (
              <a
                href={`tel:${ticket.operator_hotline.replace(/[^\d+]/g, "")}`}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-outline-variant/50 px-4 py-2.5 text-xs font-bold text-primary-container transition-colors hover:bg-surface-container-low"
              >
                <span className="material-symbols-outlined text-[18px]">
                  call
                </span>
                Liên hệ nhà xe
              </a>
            )}
            {canOpenQr ? (
              <Link
                href={`/bookings/${encodeURIComponent(ticket.booking_code)}`}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-secondary-container px-4 py-2.5 text-xs font-extrabold text-on-secondary-fixed shadow-sm transition-all hover:bg-secondary hover:shadow-md active:scale-[0.98]"
              >
                <span className="material-symbols-outlined text-[18px]">qr_code_2</span>
                Mở vé điện tử
                <span className="material-symbols-outlined text-[17px]">arrow_forward</span>
              </Link>
            ) : (
              <span className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-surface-container-low px-4 py-2.5 text-center text-xs font-semibold text-on-surface-variant">
                <span className="material-symbols-outlined text-[18px]">lock</span>
                Vé có hiệu lực sau khi nhà xe xác nhận
              </span>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

function EmptyTickets({
  tab,
  isSearching,
}: {
  tab: TicketTab;
  isSearching: boolean;
}) {
  const copy = isSearching
    ? {
        icon: "search_off",
        title: "Không tìm thấy vé phù hợp",
        description: "Hãy kiểm tra lại mã vé, số điện thoại hoặc tên điểm đến.",
      }
    : tab === "upcoming"
      ? {
          icon: "luggage",
          title: "Bạn chưa có chuyến sắp khởi hành",
          description: "Các vé đã đặt sẽ được đồng bộ tại đây theo tài khoản của bạn.",
        }
      : tab === "completed"
        ? {
            icon: "task_alt",
            title: "Chưa có hành trình hoàn thành",
            description: "Sau khi chuyến đi kết thúc, vé sẽ xuất hiện trong mục này.",
          }
        : tab === "cancelled"
          ? {
              icon: "confirmation_number",
              title: "Không có vé đã hủy hoặc hết hạn",
              description: "Các vé thuộc trạng thái này sẽ được hiển thị tại đây.",
            }
          : {
              icon: "confirmation_number",
              title: "Tài khoản chưa có vé",
              description: "Tìm chuyến phù hợp và đặt vé để bắt đầu hành trình.",
            };

  return (
    <div className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-outline-variant bg-surface-container-lowest px-6 py-10 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-surface-container text-primary-container">
        <span className="material-symbols-outlined text-3xl">{copy.icon}</span>
      </div>
      <h2 className="mt-4 font-display text-lg font-extrabold text-primary-container">
        {copy.title}
      </h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-on-surface-variant">
        {copy.description}
      </p>
      {!isSearching && tab !== "cancelled" && (
        <Link
          href="/search"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary-container px-5 py-3 text-sm font-bold text-on-primary transition-colors hover:bg-primary"
        >
          <span className="material-symbols-outlined text-[18px]">search</span>
          Tìm chuyến xe
        </Link>
      )}
    </div>
  );
}

export default function MyBookingsClient({
  initialResult,
}: MyBookingsClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TicketTab>("upcoming");
  const [searchTerm, setSearchTerm] = useState("");
  const [ascending, setAscending] = useState(true);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [copyError, setCopyError] = useState(false);
  const [isRefreshing, startRefresh] = useTransition();

  const tickets =
    initialResult.status === "success" ? initialResult.tickets : NO_TICKETS;
  const hasPendingTickets = tickets.some((ticket) => ticket.status === "PENDING");

  useEffect(() => {
    if (!hasPendingTickets) return;

    const refreshVisibleTickets = () => {
      if (document.visibilityState === "visible") {
        startRefresh(() => router.refresh());
      }
    };
    const intervalId = window.setInterval(refreshVisibleTickets, 15000);
    window.addEventListener("focus", refreshVisibleTickets);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", refreshVisibleTickets);
    };
  }, [hasPendingTickets, router, startRefresh]);

  const tabCounts = useMemo(() => {
    const counts: Record<TicketTab, number> = {
      upcoming: 0,
      completed: 0,
      cancelled: 0,
      all: tickets.length,
    };
    for (const ticket of tickets) counts[getTicketTab(ticket)] += 1;
    return counts;
  }, [tickets]);

  const visibleTickets = useMemo(() => {
    const filtered = tickets.filter(
      (ticket) =>
        (activeTab === "all" || getTicketTab(ticket) === activeTab) &&
        matchesSearch(ticket, searchTerm)
    );
    return filtered.sort((left, right) => {
      const difference =
        new Date(left.departure_time).getTime() -
        new Date(right.departure_time).getTime();
      return ascending ? difference : -difference;
    });
  }, [activeTab, ascending, searchTerm, tickets]);

  async function copyBookingCode(code: string) {
    setCopyError(false);
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
    } catch (error) {
      console.error("Could not copy the ticket code:", error);
      setCopiedCode(null);
      setCopyError(true);
    }
  }

  function refreshTickets() {
    startRefresh(() => router.refresh());
  }

  return (
    <div className="min-h-[65vh] bg-surface pb-14">
      <div className="w-full bg-surface-container-low py-3">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-10">
          <nav
            aria-label="Điều hướng đường dẫn"
            className="flex items-center gap-2 text-xs text-on-surface-variant"
          >
            <Link
              href="/"
              className="inline-flex items-center gap-1 transition-colors hover:text-primary-container"
            >
              <span className="material-symbols-outlined text-[16px]">home</span>
              Trang chủ
            </Link>
            <span className="text-outline-variant">/</span>
            <span className="font-bold text-primary-container">Vé của tôi</span>
          </nav>
          <span className="inline-flex items-center gap-2 text-[11px] font-medium text-on-surface-variant">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Danh sách vé được đồng bộ theo tài khoản
          </span>
        </div>
      </div>

      <section className="mx-auto max-w-7xl px-4 pb-8 pt-8 sm:px-6 lg:px-10 lg:pt-10">
        <div className="mb-7 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <span className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-surface-container-high px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-primary-container">
              <span className="material-symbols-outlined text-[15px] text-secondary">
                confirmation_number
              </span>
              Quản lý hành trình
            </span>
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-primary-container sm:text-3xl">
              Vé của tôi
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-on-surface-variant">
              Xem và quản lý các vé được đặt bằng tài khoản đang đăng nhập. Thông tin được tải trực tiếp từ hệ thống đặt vé.
            </p>
          </div>

          <div className="flex w-full flex-col gap-2 sm:flex-row lg:w-auto lg:min-w-[460px]">
            <label className="flex min-h-12 flex-1 items-center gap-2 rounded-xl border border-outline-variant/40 bg-surface-container-lowest px-3 shadow-sm focus-within:border-secondary-container">
              <span className="material-symbols-outlined shrink-0 text-[20px] text-on-surface-variant">
                search
              </span>
              <input
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Mã vé, số điện thoại, điểm đến..."
                aria-label="Tìm vé"
                className="min-w-0 flex-1 bg-transparent py-2 text-sm text-on-surface outline-none placeholder:text-outline"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  aria-label="Xóa nội dung tìm kiếm"
                  className="rounded p-1 text-on-surface-variant hover:bg-surface-container"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              )}
            </label>
            <button
              type="button"
              onClick={refreshTickets}
              disabled={isRefreshing}
              className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-secondary-container px-4 text-sm font-extrabold text-on-secondary-fixed shadow-sm transition-all hover:bg-secondary hover:shadow-md disabled:cursor-wait disabled:opacity-70"
            >
              <span
                className={`material-symbols-outlined text-[19px] ${isRefreshing ? "animate-spin" : ""}`}
              >
                {isRefreshing ? "progress_activity" : "refresh"}
              </span>
              {isRefreshing ? "Đang đồng bộ" : "Đồng bộ vé"}
            </button>
          </div>
        </div>

        {initialResult.status === "error" ? (
          <div
            role="alert"
            className="flex flex-col items-start gap-4 rounded-2xl border border-error/20 bg-error-container/40 p-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <span className="material-symbols-outlined mt-0.5 text-error">
                cloud_off
              </span>
              <div>
                <h2 className="font-bold text-on-error-container">
                  Chưa thể đồng bộ danh sách vé
                </h2>
                <p className="mt-1 text-sm text-on-error-container/80">
                  {initialResult.message}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={refreshTickets}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-surface-container-lowest px-4 text-xs font-bold text-primary-container shadow-sm hover:bg-white"
            >
              <span className="material-symbols-outlined text-[17px]">refresh</span>
              Thử lại
            </button>
          </div>
        ) : initialResult.status === "unauthenticated" ? (
          <div className="rounded-2xl border border-outline-variant/40 bg-surface-container-lowest p-6 text-center">
            <p className="text-sm text-on-surface-variant">
              Vui lòng đăng nhập để xem vé được liên kết với tài khoản.
            </p>
            <Link
              href="/login?redirect=%2Fme%2Fbookings"
              className="mt-4 inline-flex rounded-lg bg-primary-container px-4 py-2.5 text-sm font-bold text-on-primary"
            >
              Đăng nhập
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-6 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
              <div
                role="tablist"
                aria-label="Lọc danh sách vé"
                className="flex w-full gap-1 overflow-x-auto rounded-xl bg-surface-container-low p-1 shadow-inner xl:w-auto"
              >
                {TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-all sm:px-4 ${
                      activeTab === tab.id
                        ? "bg-primary-container text-on-primary shadow-sm"
                        : "text-on-surface-variant hover:bg-surface-container-lowest hover:text-primary-container"
                    }`}
                  >
                    <span
                      className={`material-symbols-outlined text-[17px] ${
                        activeTab === tab.id ? "text-secondary-container" : ""
                      }`}
                    >
                      {tab.icon}
                    </span>
                    <span>{tab.label}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                        activeTab === tab.id
                          ? "bg-secondary-container text-on-secondary-fixed"
                          : "bg-surface-container-high text-on-surface-variant"
                      }`}
                    >
                      {tabCounts[tab.id]}
                    </span>
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setAscending((current) => !current)}
                className="inline-flex min-h-10 w-fit items-center gap-2 self-end rounded-lg border border-outline-variant/30 bg-surface-container-lowest px-3 text-xs font-semibold text-primary-container shadow-sm transition-colors hover:bg-surface-container-low xl:self-auto"
                aria-label={`Sắp xếp theo thời gian khởi hành, ${
                  ascending ? "gần nhất trước" : "xa nhất trước"
                }`}
              >
                <span className="text-on-surface-variant">Sắp xếp:</span>
                {ascending ? "Gần nhất trước" : "Xa nhất trước"}
                <span className="material-symbols-outlined text-[17px]">
                  {ascending ? "arrow_upward" : "arrow_downward"}
                </span>
              </button>
            </div>

            {copyError && (
              <p role="status" className="mb-4 text-xs font-semibold text-error">
                Không thể sao chép mã vé. Vui lòng thử lại hoặc sao chép thủ công.
              </p>
            )}

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-7">
              <div className="flex flex-col gap-5 lg:col-span-8">
                {visibleTickets.length ? (
                  visibleTickets.map((ticket) => (
                    <TicketCard
                      key={ticket.booking_code}
                      ticket={ticket}
                      copiedCode={copiedCode}
                      onCopy={copyBookingCode}
                    />
                  ))
                ) : (
                  <EmptyTickets
                    tab={activeTab}
                    isSearching={searchTerm.trim().length > 0}
                  />
                )}
              </div>

              <aside className="space-y-4 lg:col-span-4">
                <section className="rounded-2xl border border-outline-variant/30 bg-surface-container-lowest p-5 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-container text-secondary-container">
                      <span className="material-symbols-outlined">insights</span>
                    </div>
                    <div>
                      <h2 className="font-display text-sm font-extrabold text-primary-container">
                        Tổng quan vé
                      </h2>
                      <p className="text-[11px] text-on-surface-variant">
                        Dữ liệu trong tài khoản này
                      </p>
                    </div>
                  </div>
                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-surface-container-low p-3">
                      <span className="block text-[10px] font-semibold text-on-surface-variant">
                        Tổng số vé
                      </span>
                      <span className="mt-1 block font-display text-2xl font-extrabold text-primary-container">
                        {tabCounts.all}
                      </span>
                    </div>
                    <div className="rounded-xl bg-secondary-container/15 p-3">
                      <span className="block text-[10px] font-semibold text-on-surface-variant">
                        Sắp khởi hành
                      </span>
                      <span className="mt-1 block font-display text-2xl font-extrabold text-secondary">
                        {tabCounts.upcoming}
                      </span>
                    </div>
                  </div>
                </section>

                <section className="rounded-2xl border border-secondary-container/30 bg-secondary-container/10 p-5">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-secondary">
                      lightbulb
                    </span>
                    <h2 className="font-display text-sm font-extrabold text-primary-container">
                      Lưu ý hành trình
                    </h2>
                  </div>
                  <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-on-surface-variant">
                    <li className="flex gap-2">
                      <span className="material-symbols-outlined mt-0.5 text-[15px] text-secondary">
                        check_circle
                      </span>
                      Vé QR được mở sau khi booking đã thanh toán thành công.
                    </li>
                    <li className="flex gap-2">
                      <span className="material-symbols-outlined mt-0.5 text-[15px] text-secondary">
                        check_circle
                      </span>
                      Kiểm tra điểm đón, giờ khởi hành và số ghế trên vé điện tử.
                    </li>
                    <li className="flex gap-2">
                      <span className="material-symbols-outlined mt-0.5 text-[15px] text-secondary">
                        check_circle
                      </span>
                      Dùng nút đồng bộ để tải lại thông tin mới nhất từ tài khoản.
                    </li>
                  </ul>
                </section>

                <Link
                  href="/search"
                  className="flex items-center justify-between gap-3 rounded-2xl bg-primary-container p-5 text-on-primary shadow-sm transition-transform hover:-translate-y-0.5 hover:shadow-md"
                >
                  <span>
                    <span className="block font-display text-sm font-extrabold">
                      Lên kế hoạch chuyến đi
                    </span>
                    <span className="mt-1 block text-xs text-on-primary-container">
                      Khám phá lịch trình phù hợp
                    </span>
                  </span>
                  <span className="material-symbols-outlined text-secondary-container">
                    arrow_forward
                  </span>
                </Link>
              </aside>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
