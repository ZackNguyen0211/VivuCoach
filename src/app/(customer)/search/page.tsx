// src/app/(customer)/search/page.tsx
import React, { Suspense } from "react";
import { searchAvailableTrips } from "@/services/booking.service";
import { getActiveLocations } from "@/services/home.service";
import SearchScheduleClient from "@/components/search/SearchScheduleClient";

type SearchParamsType = Promise<{ from?: string; to?: string; date?: string }>;

export const instant = false;

async function SearchResults({
  searchParams,
}: {
  searchParams: SearchParamsType;
}) {
  const resolved = await searchParams;
  const fromCity = resolved.from || "TP. Hồ Chí Minh";
  const toCity = resolved.to || "Đà Lạt (Lâm Đồng)";
  const today = new Date().toLocaleDateString("sv-SE", {
    timeZone: "Asia/Ho_Chi_Minh",
  });
  const dateStr = resolved.date || today;

  const [trips, locations] = await Promise.all([
    searchAvailableTrips({
      from: fromCity,
      to: toCity,
      date: dateStr,
    }),
    getActiveLocations(),
  ]);

  return (
    <SearchScheduleClient
      key={`${fromCity}-${toCity}-${dateStr}`}
      initialTrips={trips}
      fromCity={fromCity}
      toCity={toCity}
      dateStr={dateStr}
      minDate={today}
      locations={locations}
    />
  );
}

export default function SearchPage({
  searchParams,
}: {
  searchParams: SearchParamsType;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center text-sm font-medium text-on-surface-variant">
          Đang tải danh sách chuyến xe...
        </div>
      }
    >
      <SearchResults searchParams={searchParams} />
    </Suspense>
  );
}