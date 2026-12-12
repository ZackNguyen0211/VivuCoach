import { Suspense } from "react";
import { redirect } from "next/navigation";
import MyBookingsClient from "@/components/my-bookings/MyBookingsClient";
import { getMyBookings } from "@/services/booking.service";

export const instant = false;

async function MyBookingsContent() {
  const result = await getMyBookings();

  if (result.status === "unauthenticated") {
    redirect("/login?redirect=%2Fme%2Fbookings");
  }

  return <MyBookingsClient initialResult={result} />;
}

function MyBookingsLoading() {
  return (
    <div className="min-h-[65vh] bg-surface pb-14" aria-busy="true">
      <div className="w-full bg-surface-container-low py-3">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
          <div className="h-4 w-36 animate-pulse rounded bg-surface-container-high" />
        </div>
      </div>
      <section className="mx-auto max-w-7xl px-4 pb-8 pt-8 sm:px-6 lg:px-10 lg:pt-10">
        <div className="mb-7 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3">
            <div className="h-4 w-36 animate-pulse rounded bg-surface-container-high" />
            <div className="h-9 w-48 animate-pulse rounded bg-surface-container-high" />
            <div className="h-4 w-72 max-w-full animate-pulse rounded bg-surface-container-high" />
          </div>
          <div className="h-12 w-full animate-pulse rounded-xl bg-surface-container-high lg:w-[460px]" />
        </div>
        <div className="space-y-4" role="status" aria-label="Đang tải danh sách vé">
          {Array.from({ length: 3 }, (_, index) => (
            <div
              key={index}
              className="h-52 animate-pulse rounded-2xl border border-outline-variant/40 bg-surface-container-lowest"
            />
          ))}
        </div>
      </section>
    </div>
  );
}

export default function MyBookingsPage() {
  return (
    <Suspense fallback={<MyBookingsLoading />}>
      <MyBookingsContent />
    </Suspense>
  );
}
