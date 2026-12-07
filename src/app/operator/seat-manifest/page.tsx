import { Suspense } from "react";
import { connection } from "next/server";
import SeatManifestClient from "@/components/operator/SeatManifestClient";
import { getOperatorBookingConfirmations } from "@/services/operator.service";

type SearchParams = {
  tripId?: string | string[];
};

async function BookingConfirmations({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await connection();
  const resolvedSearchParams = await searchParams;
  const tripId =
    typeof resolvedSearchParams.tripId === "string"
      ? resolvedSearchParams.tripId
      : undefined;
  const result = await getOperatorBookingConfirmations(tripId);

  if (result.status === "error") {
    return (
      <div className="p-8">
        <div
          role="alert"
          className="rounded-2xl border border-error/30 bg-error-container/40 p-5 text-on-error-container"
        >
          <h1 className="font-display text-xl font-extrabold">Xác nhận vé</h1>
          <p className="mt-2 text-sm">{result.message}</p>
        </div>
      </div>
    );
  }

  const bookingsKey = result.bookings
    .map((booking) => `${booking.booking_id}:${booking.status}`)
    .join(",");

  return (
    <SeatManifestClient
      key={bookingsKey}
      initialBookings={result.bookings}
    />
  );
}

export default function SeatManifestPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <Suspense
      fallback={
        <div className="p-8">
          <div className="h-28 animate-pulse rounded-2xl bg-surface-container-high" />
        </div>
      }
    >
      <BookingConfirmations searchParams={searchParams} />
    </Suspense>
  );
}
