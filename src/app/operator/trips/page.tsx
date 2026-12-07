// src/app/operator/trips/page.tsx
import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import {
  getOperatorDashboardStats,
  getOperatorScheduleTrips,
  getOperatorTripCreationOptions,
  OPERATOR_TRIPS_PAGE_SIZE,
} from "@/services/operator.service";
import { getActiveLocations } from "@/services/home.service";
import OperatorTripsClient from "@/components/operator/OperatorTripsClient";

export const instant = false;

type SearchParams = {
  page?: string | string[];
};

async function PaginatedOperatorTrips({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await connection();
  const resolvedSearchParams = await searchParams;
  const rawPage = Array.isArray(resolvedSearchParams.page)
    ? resolvedSearchParams.page[0]
    : resolvedSearchParams.page;
  const parsedPage = Number(rawPage);
  const page =
    Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const [
    result,
    dashboardStatsResult,
    locations,
    tripCreationOptionsResult,
  ] = await Promise.all([
    getOperatorScheduleTrips(page, OPERATOR_TRIPS_PAGE_SIZE),
    getOperatorDashboardStats(),
    getActiveLocations(),
    getOperatorTripCreationOptions(),
  ]);

  if (page > result.totalPages) {
    redirect(`/operator/trips?page=${result.totalPages}`);
  }

  return (
    <OperatorTripsClient
      key={result.currentPage}
      initialTrips={result.trips}
      currentPage={result.currentPage}
      pageSize={result.pageSize}
      totalPages={result.totalPages}
      totalTrips={result.totalTrips}
      tripsError={result.error}
      dashboardStats={
        dashboardStatsResult.status === "success"
          ? dashboardStatsResult.stats
          : null
      }
      dashboardStatsError={
        dashboardStatsResult.status === "error"
          ? dashboardStatsResult.message
          : null
      }
      locations={locations}
      tripCreationOptions={
        tripCreationOptionsResult.status === "success"
          ? {
              routes: tripCreationOptionsResult.routes,
              coaches: tripCreationOptionsResult.coaches,
            }
          : null
      }
      tripCreationOptionsError={
        tripCreationOptionsResult.status === "error"
          ? tripCreationOptionsResult.message
          : null
      }
    />
  );
}

export default function OperatorTripsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 p-6">
          <div className="h-10 w-64 animate-pulse rounded-lg bg-surface-container-high" />
          <div className="h-72 animate-pulse rounded-2xl bg-surface-container-high" />
        </div>
      }
    >
      <PaginatedOperatorTrips searchParams={searchParams} />
    </Suspense>
  );
}