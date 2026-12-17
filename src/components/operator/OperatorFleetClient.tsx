"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { OperatorSetupOptions } from "@/services/operator.service";
import type { CoachType, LocationItem } from "@/types/home";

const COACH_LABELS: Record<CoachType, string> = {
  LIMOUSINE_22: "Limousine 22 chỗ",
  SLEEPER_36: "Giường nằm 36 chỗ",
  SEATER_45: "Ghế ngồi 45 chỗ",
};

function toVietnamDateTimeInput(timestamp: number) {
  return new Date(timestamp + 7 * 60 * 60 * 1000).toISOString().slice(0, 16);
}

function estimateArrivalDateTime(departureDateTime: string, durationMinutes: number) {
  if (!departureDateTime) return "";
  const departureTimestamp = new Date(
    `${departureDateTime}:00+07:00`
  ).getTime();
  if (!Number.isFinite(departureTimestamp)) return "";
  return toVietnamDateTimeInput(
    departureTimestamp + durationMinutes * 60 * 1000
  );
}

function isPickupLocation(location: LocationItem) {
  return location.type === "PICKUP" || location.type === "BOTH";
}

function isDropoffLocation(location: LocationItem) {
  return location.type === "DROPOFF" || location.type === "BOTH";
}

function isCoachType(value: string): value is CoachType {
  return Object.prototype.hasOwnProperty.call(COACH_LABELS, value);
}

async function getApiError(response: Response, fallback: string) {
  const result: unknown = await response.json();
  if (
    typeof result === "object" &&
    result !== null &&
    "error" in result &&
    typeof result.error === "string"
  ) {
    return result.error;
  }
  return fallback;
}

export default function OperatorFleetClient({
  options,
  optionsError,
}: {
  options: OperatorSetupOptions | null;
  optionsError: string | null;
}) {
  const router = useRouter();
  const locations = options?.locations ?? [];
  const routes = options?.routes ?? [];
  const coaches = options?.coaches ?? [];
  const departureLocationOptions = locations.filter(isPickupLocation);
  const destinationLocationOptions = locations.filter(isDropoffLocation);
  const [departureLocationId, setDepartureLocationId] = useState(
    departureLocationOptions[0]?.id ?? ""
  );
  const initialDepartureProvince = departureLocationOptions[0]?.province_name;
  const availableDestinationOptions = destinationLocationOptions.filter(
    (location) => location.province_name !== initialDepartureProvince
  );
  const [destinationLocationId, setDestinationLocationId] = useState(
    availableDestinationOptions[0]?.id ?? ""
  );
  const initialDeparture = departureLocationOptions.find(
    (location) => location.id === departureLocationId
  );
  const initialDestination = destinationLocationOptions.find(
    (location) => location.id === destinationLocationId
  );
  const [departureStationName, setDepartureStationName] = useState(
    initialDeparture?.station_name ?? ""
  );
  const [departureAddress, setDepartureAddress] = useState(
    initialDeparture?.address ?? ""
  );
  const [destinationStationName, setDestinationStationName] = useState(
    initialDestination?.station_name ?? ""
  );
  const [destinationAddress, setDestinationAddress] = useState(
    initialDestination?.address ?? ""
  );
  const [estimatedDurationHours, setEstimatedDurationHours] = useState("6");
  const [basePrice, setBasePrice] = useState("");
  const [routeSaving, setRouteSaving] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [routeMessage, setRouteMessage] = useState<string | null>(null);
  const [licensePlate, setLicensePlate] = useState("");
  const [coachType, setCoachType] = useState<CoachType>("SLEEPER_36");
  const [coachSaving, setCoachSaving] = useState(false);
  const [coachError, setCoachError] = useState<string | null>(null);
  const [coachMessage, setCoachMessage] = useState<string | null>(null);
  const initialTripRoute = routes[0];
  const [tripRouteId, setTripRouteId] = useState(initialTripRoute?.id ?? "");
  const [tripCoachId, setTripCoachId] = useState(coaches[0]?.id ?? "");
  const [tripDepartureDateTime, setTripDepartureDateTime] = useState("");
  const [tripArrivalDateTime, setTripArrivalDateTime] = useState("");
  const [tripTicketPrice, setTripTicketPrice] = useState(
    initialTripRoute ? String(initialTripRoute.base_price) : ""
  );
  const [tripSaving, setTripSaving] = useState(false);
  const [tripError, setTripError] = useState<string | null>(null);
  const [tripMessage, setTripMessage] = useState<string | null>(null);

  const selectedTripRoute = routes.find((route) => route.id === tripRouteId);

  const handleDepartureLocationChange = (locationId: string) => {
    const location = departureLocationOptions.find(
      (item) => item.id === locationId
    );
    setDepartureLocationId(locationId);
    setDepartureStationName(location?.station_name ?? "");
    setDepartureAddress(location?.address ?? "");

    if (
      location &&
      destinationLocationOptions.find((item) => item.id === destinationLocationId)
        ?.province_name === location.province_name
    ) {
      const nextDestination = destinationLocationOptions.find(
        (item) => item.province_name !== location.province_name
      );
      setDestinationLocationId(nextDestination?.id ?? "");
      setDestinationStationName(nextDestination?.station_name ?? "");
      setDestinationAddress(nextDestination?.address ?? "");
    }
  };

  const handleDestinationLocationChange = (locationId: string) => {
    const location = destinationLocationOptions.find(
      (item) => item.id === locationId
    );
    setDestinationLocationId(locationId);
    setDestinationStationName(location?.station_name ?? "");
    setDestinationAddress(location?.address ?? "");
  };

  const handleCreateRoute = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setRouteSaving(true);
    setRouteError(null);
    setRouteMessage(null);

    try {
      const durationHours = Number(estimatedDurationHours);
      const price = Number(basePrice);
      if (
        !Number.isFinite(durationHours) ||
        durationHours <= 0 ||
        !Number.isSafeInteger(Math.round(durationHours * 60)) ||
        !Number.isSafeInteger(price) ||
        price <= 0
      ) {
        setRouteError("Thời lượng và giá vé phải là số dương hợp lệ.");
        return;
      }

      const response = await fetch("/api/operator/routes/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          departureLocationId,
          destinationLocationId,
          departureStationName,
          departureAddress,
          destinationStationName,
          destinationAddress,
          estimatedDurationMinutes: Math.round(durationHours * 60),
          basePrice: price,
        }),
      });
      if (!response.ok) {
        setRouteError(
          await getApiError(response, "Không thể tạo tuyến đường.")
        );
        return;
      }

      setRouteMessage(
        "Đã thêm tuyến và điểm đón/trả. Tuyến được dùng để tạo chuyến ngay."
      );
      const result: unknown = await response.json();
      if (
        typeof result === "object" &&
        result !== null &&
        "routeId" in result &&
        typeof result.routeId === "string"
      ) {
        setTripRouteId(result.routeId);
        setTripTicketPrice(String(basePrice));
        setTripArrivalDateTime(
          estimateArrivalDateTime(
            tripDepartureDateTime,
            Math.round(durationHours * 60)
          )
        );
      }
      setBasePrice("");
      router.refresh();
    } catch (error) {
      console.error("Could not create operator route:", error);
      setRouteError("Không thể kết nối để tạo tuyến. Vui lòng thử lại.");
    } finally {
      setRouteSaving(false);
    }
  };

  const handleCreateCoach = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setCoachSaving(true);
    setCoachError(null);
    setCoachMessage(null);

    try {
      const response = await fetch("/api/operator/coaches/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ licensePlate, coachType }),
      });
      if (!response.ok) {
        setCoachError(await getApiError(response, "Không thể thêm xe."));
        return;
      }

      setCoachMessage("Đã thêm xe vào đội xe hoạt động.");
      const result: unknown = await response.json();
      if (
        typeof result === "object" &&
        result !== null &&
        "coachId" in result &&
        typeof result.coachId === "string"
      ) {
        setTripCoachId(result.coachId);
      }
      setLicensePlate("");
      router.refresh();
    } catch (error) {
      console.error("Could not create operator coach:", error);
      setCoachError("Không thể kết nối để thêm xe. Vui lòng thử lại.");
    } finally {
      setCoachSaving(false);
    }
  };

  const handleCreateTrip = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTripSaving(true);
    setTripError(null);
    setTripMessage(null);

    try {
      const price = Number(tripTicketPrice);
      if (!tripRouteId || !tripCoachId) {
        setTripError("Thêm hoặc chọn tuyến đường và xe trước khi lên lịch.");
        return;
      }
      if (!Number.isSafeInteger(price) || price <= 0) {
        setTripError("Giá vé phải là số nguyên dương.");
        return;
      }

      const response = await fetch("/api/operator/trips/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          routeId: tripRouteId,
          coachId: tripCoachId,
          departureDateTime: tripDepartureDateTime,
          arrivalDateTime: tripArrivalDateTime,
          ticketPrice: price,
        }),
      });
      if (!response.ok) {
        setTripError(await getApiError(response, "Không thể tạo chuyến xe."));
        return;
      }

      const result: unknown = await response.json();
      const tripCode =
        typeof result === "object" &&
        result !== null &&
        "tripCode" in result &&
        typeof result.tripCode === "string"
          ? result.tripCode
          : "";
      setTripMessage(
        tripCode
          ? `Đã lên lịch chuyến ${tripCode}. Chuyến được tạo trực tiếp, không cần admin duyệt.`
          : "Đã lên lịch chuyến xe. Chuyến được tạo trực tiếp, không cần admin duyệt."
      );
      router.refresh();
    } catch (error) {
      console.error("Could not create operator trip:", error);
      setTripError("Không thể kết nối để tạo chuyến. Vui lòng thử lại.");
    } finally {
      setTripSaving(false);
    }
  };

  const hasUsableLocations =
    departureLocationOptions.length > 0 &&
    destinationLocationOptions.length > 0;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-secondary">
            Cấu hình vận hành
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-on-surface">
            Tuyến đường &amp; đội xe
          </h1>
          <p className="mt-1 text-sm text-on-surface-variant">
            Tự khai báo tuyến và xe của nhà xe. Thông tin được thêm trực tiếp,
            không cần admin duyệt.
          </p>
        </div>
        <Link
          href="/operator/trips"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-secondary-container px-4 py-2 text-sm font-bold text-primary-container"
        >
          <span className="material-symbols-outlined text-lg">add</span>
          Lên lịch chuyến xe
        </Link>
      </header>

      {optionsError && (
        <p
          role="alert"
          className="rounded-xl border border-error/30 bg-error-container/40 px-4 py-3 text-sm text-on-error-container"
        >
          {optionsError}
        </p>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border border-surface-container bg-white p-5 shadow-sm sm:p-6">
          <h2 className="font-display text-lg font-bold text-on-surface">
            Thêm tuyến xe
          </h2>
          <p className="mt-1 text-xs text-on-surface-variant">
            Mỗi tuyến sẽ có một điểm đón và một điểm trả để khách chọn khi đặt vé.
          </p>

          {!optionsError && !hasUsableLocations && (
            <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
              Chưa có bến/điểm dừng phù hợp trong hệ thống để tạo tuyến. Vui lòng
              liên hệ hỗ trợ để bổ sung địa điểm.
            </p>
          )}
          {routeError && (
            <p
              role="alert"
              className="mt-4 rounded-lg bg-error-container px-3 py-2 text-sm text-on-error-container"
            >
              {routeError}
            </p>
          )}
          {routeMessage && (
            <p
              role="status"
              className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
            >
              {routeMessage}
            </p>
          )}

          <form onSubmit={handleCreateRoute} className="mt-5 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs font-semibold text-on-surface-variant">
                Bến/điểm đi
                <select
                  required
                  value={departureLocationId}
                  disabled={!hasUsableLocations || Boolean(optionsError)}
                  onChange={(event) =>
                    handleDepartureLocationChange(event.currentTarget.value)
                  }
                  className="min-h-11 w-full rounded-xl border border-outline-variant/40 bg-surface-container-low px-3 text-sm text-on-surface"
                >
                  <option value="">Chọn điểm đi</option>
                  {departureLocationOptions.map((location) => (
                    <option key={location.id} value={location.id}>
                      {location.province_name} — {location.station_name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 text-xs font-semibold text-on-surface-variant">
                Bến/điểm đến
                <select
                  required
                  value={destinationLocationId}
                  disabled={!hasUsableLocations || Boolean(optionsError)}
                  onChange={(event) =>
                    handleDestinationLocationChange(event.currentTarget.value)
                  }
                  className="min-h-11 w-full rounded-xl border border-outline-variant/40 bg-surface-container-low px-3 text-sm text-on-surface"
                >
                  <option value="">Chọn điểm đến</option>
                  {destinationLocationOptions
                    .filter(
                      (location) =>
                        location.province_name !==
                        departureLocationOptions.find(
                          (item) => item.id === departureLocationId
                        )?.province_name
                    )
                    .map((location) => (
                    <option key={location.id} value={location.id}>
                      {location.province_name} — {location.station_name}
                    </option>
                    ))}
                </select>
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs font-semibold text-on-surface-variant">
                Tên điểm đón
                <input
                  required
                  maxLength={120}
                  value={departureStationName}
                  onChange={(event) =>
                    setDepartureStationName(event.currentTarget.value)
                  }
                  className="min-h-11 w-full rounded-xl border border-outline-variant/40 bg-surface-container-low px-3 text-sm text-on-surface"
                />
              </label>
              <label className="space-y-1 text-xs font-semibold text-on-surface-variant">
                Tên điểm trả
                <input
                  required
                  maxLength={120}
                  value={destinationStationName}
                  onChange={(event) =>
                    setDestinationStationName(event.currentTarget.value)
                  }
                  className="min-h-11 w-full rounded-xl border border-outline-variant/40 bg-surface-container-low px-3 text-sm text-on-surface"
                />
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs font-semibold text-on-surface-variant">
                Địa chỉ đón
                <input
                  required
                  maxLength={250}
                  value={departureAddress}
                  onChange={(event) =>
                    setDepartureAddress(event.currentTarget.value)
                  }
                  className="min-h-11 w-full rounded-xl border border-outline-variant/40 bg-surface-container-low px-3 text-sm text-on-surface"
                />
              </label>
              <label className="space-y-1 text-xs font-semibold text-on-surface-variant">
                Địa chỉ trả
                <input
                  required
                  maxLength={250}
                  value={destinationAddress}
                  onChange={(event) =>
                    setDestinationAddress(event.currentTarget.value)
                  }
                  className="min-h-11 w-full rounded-xl border border-outline-variant/40 bg-surface-container-low px-3 text-sm text-on-surface"
                />
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs font-semibold text-on-surface-variant">
                Thời lượng dự kiến (giờ)
                <input
                  required
                  type="number"
                  min="0.5"
                  step="0.5"
                  value={estimatedDurationHours}
                  onChange={(event) =>
                    setEstimatedDurationHours(event.currentTarget.value)
                  }
                  className="min-h-11 w-full rounded-xl border border-outline-variant/40 bg-surface-container-low px-3 text-sm text-on-surface"
                />
              </label>
              <label className="space-y-1 text-xs font-semibold text-on-surface-variant">
                Giá vé tham khảo (VND)
                <input
                  required
                  type="number"
                  min="1000"
                  step="1000"
                  value={basePrice}
                  onChange={(event) => setBasePrice(event.currentTarget.value)}
                  className="min-h-11 w-full rounded-xl border border-outline-variant/40 bg-surface-container-low px-3 text-sm text-on-surface"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={
                routeSaving ||
                !hasUsableLocations ||
                Boolean(optionsError)
              }
              className="min-h-11 w-full rounded-xl bg-secondary-container px-4 py-2 text-sm font-bold text-primary-container disabled:cursor-not-allowed disabled:opacity-50"
            >
              {routeSaving ? "Đang thêm tuyến..." : "Thêm tuyến"}
            </button>
          </form>
        </section>

        <section className="rounded-2xl border border-surface-container bg-white p-5 shadow-sm sm:p-6">
          <h2 className="font-display text-lg font-bold text-on-surface">
            Thêm xe vào đội
          </h2>
          <p className="mt-1 text-xs text-on-surface-variant">
            Xe được kích hoạt ngay và có thể chọn khi lên lịch chuyến.
          </p>

          {coachError && (
            <p
              role="alert"
              className="mt-4 rounded-lg bg-error-container px-3 py-2 text-sm text-on-error-container"
            >
              {coachError}
            </p>
          )}
          {coachMessage && (
            <p
              role="status"
              className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
            >
              {coachMessage}
            </p>
          )}

          <form onSubmit={handleCreateCoach} className="mt-5 space-y-4">
            <label className="block space-y-1 text-xs font-semibold text-on-surface-variant">
              Biển số xe
              <input
                required
                minLength={5}
                maxLength={20}
                value={licensePlate}
                onChange={(event) => setLicensePlate(event.currentTarget.value)}
                placeholder="Ví dụ: 51B-123.45"
                className="min-h-11 w-full rounded-xl border border-outline-variant/40 bg-surface-container-low px-3 text-sm text-on-surface"
              />
            </label>
            <label className="block space-y-1 text-xs font-semibold text-on-surface-variant">
              Loại xe
              <select
                value={coachType}
                onChange={(event) => {
                  if (isCoachType(event.currentTarget.value)) {
                    setCoachType(event.currentTarget.value);
                  }
                }}
                className="min-h-11 w-full rounded-xl border border-outline-variant/40 bg-surface-container-low px-3 text-sm text-on-surface"
              >
                {Object.entries(COACH_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="submit"
              disabled={coachSaving || Boolean(optionsError)}
              className="min-h-11 w-full rounded-xl bg-secondary-container px-4 py-2 text-sm font-bold text-primary-container disabled:cursor-not-allowed disabled:opacity-50"
            >
              {coachSaving ? "Đang thêm xe..." : "Thêm xe"}
            </button>
          </form>
        </section>
      </div>

      <section className="rounded-2xl border border-surface-container bg-white p-5 shadow-sm sm:p-6">
        <h2 className="font-display text-lg font-bold text-on-surface">
          Lên lịch chuyến xe
        </h2>
        <p className="mt-1 text-xs text-on-surface-variant">
          Chọn tuyến và xe đã khai báo; chuyến sẽ được lên lịch ngay, không qua
          bước admin duyệt.
        </p>

        {tripError && (
          <p
            role="alert"
            className="mt-4 rounded-lg bg-error-container px-3 py-2 text-sm text-on-error-container"
          >
            {tripError}
          </p>
        )}
        {tripMessage && (
          <p
            role="status"
            className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
          >
            {tripMessage}
          </p>
        )}

        <form
          onSubmit={handleCreateTrip}
          className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          <label className="space-y-1 text-xs font-semibold text-on-surface-variant">
            Tuyến đường
            <select
              required
              value={tripRouteId}
              disabled={routes.length === 0 || Boolean(optionsError)}
              onChange={(event) => {
                const routeId = event.currentTarget.value;
                const route = routes.find((item) => item.id === routeId);
                setTripRouteId(routeId);
                if (route) {
                  setTripTicketPrice(String(route.base_price));
                  setTripArrivalDateTime(
                    estimateArrivalDateTime(
                      tripDepartureDateTime,
                      route.estimated_duration_minutes
                    )
                  );
                }
              }}
              className="min-h-11 w-full rounded-xl border border-outline-variant/40 bg-surface-container-low px-3 text-sm text-on-surface"
            >
              <option value="">Chọn tuyến</option>
              {routes.map((route) => (
                <option key={route.id} value={route.id}>
                  {route.departure_province} → {route.destination_province}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-xs font-semibold text-on-surface-variant">
            Xe
            <select
              required
              value={tripCoachId}
              disabled={coaches.length === 0 || Boolean(optionsError)}
              onChange={(event) => setTripCoachId(event.currentTarget.value)}
              className="min-h-11 w-full rounded-xl border border-outline-variant/40 bg-surface-container-low px-3 text-sm text-on-surface"
            >
              <option value="">Chọn xe</option>
              {coaches.map((coach) => (
                <option key={coach.id} value={coach.id}>
                  {coach.license_plate} — {COACH_LABELS[coach.coach_type]}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-xs font-semibold text-on-surface-variant">
            Giá vé (VND)
            <input
              required
              type="number"
              min="1000"
              step="1000"
              value={tripTicketPrice}
              onChange={(event) =>
                setTripTicketPrice(event.currentTarget.value)
              }
              className="min-h-11 w-full rounded-xl border border-outline-variant/40 bg-surface-container-low px-3 text-sm text-on-surface"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-on-surface-variant">
            Khởi hành
            <input
              required
              type="datetime-local"
              value={tripDepartureDateTime}
              onChange={(event) => {
                const value = event.currentTarget.value;
                setTripDepartureDateTime(value);
                if (selectedTripRoute) {
                  setTripArrivalDateTime(
                    estimateArrivalDateTime(
                      value,
                      selectedTripRoute.estimated_duration_minutes
                    )
                  );
                }
              }}
              className="min-h-11 w-full rounded-xl border border-outline-variant/40 bg-surface-container-low px-3 text-sm text-on-surface"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-on-surface-variant">
            Dự kiến đến
            <input
              required
              type="datetime-local"
              min={tripDepartureDateTime}
              value={tripArrivalDateTime}
              onChange={(event) =>
                setTripArrivalDateTime(event.currentTarget.value)
              }
              className="min-h-11 w-full rounded-xl border border-outline-variant/40 bg-surface-container-low px-3 text-sm text-on-surface"
            />
          </label>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={
                tripSaving ||
                routes.length === 0 ||
                coaches.length === 0 ||
                Boolean(optionsError)
              }
              className="min-h-11 w-full rounded-xl bg-secondary-container px-4 py-2 text-sm font-bold text-primary-container disabled:cursor-not-allowed disabled:opacity-50"
            >
              {tripSaving ? "Đang lên lịch..." : "Tạo chuyến"}
            </button>
          </div>
        </form>

        {(routes.length === 0 || coaches.length === 0) && !optionsError && (
          <p className="mt-3 text-xs text-on-surface-variant">
            Cần có ít nhất một tuyến và một xe hoạt động để lên lịch chuyến.
          </p>
        )}
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border border-surface-container bg-white p-5 shadow-sm sm:p-6">
          <h2 className="font-display text-base font-bold text-on-surface">
            Tuyến của nhà xe ({routes.length})
          </h2>
          {routes.length === 0 ? (
            <p className="mt-3 text-sm text-on-surface-variant">
              Chưa có tuyến. Thêm tuyến ở biểu mẫu phía trên.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-surface-container">
              {routes.map((route) => (
                <li
                  key={route.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                >
                  <span className="font-semibold text-on-surface">
                    {route.departure_province} → {route.destination_province}
                  </span>
                  <span className="text-xs text-on-surface-variant">
                    {Math.floor(route.estimated_duration_minutes / 60)} giờ{" "}
                    {route.estimated_duration_minutes % 60
                      ? `${route.estimated_duration_minutes % 60} phút`
                      : ""}{" "}
                    · {route.base_price.toLocaleString("vi-VN")}₫
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-surface-container bg-white p-5 shadow-sm sm:p-6">
          <h2 className="font-display text-base font-bold text-on-surface">
            Xe đang hoạt động ({coaches.length})
          </h2>
          {coaches.length === 0 ? (
            <p className="mt-3 text-sm text-on-surface-variant">
              Chưa có xe hoạt động. Thêm xe ở biểu mẫu phía trên.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-surface-container">
              {coaches.map((coach) => (
                <li
                  key={coach.id}
                  className="flex items-center justify-between gap-2 py-3 text-sm"
                >
                  <span className="font-semibold text-on-surface">
                    {coach.license_plate}
                  </span>
                  <span className="text-xs text-on-surface-variant">
                    {COACH_LABELS[coach.coach_type]}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <aside className="flex flex-col gap-3 rounded-2xl bg-primary-container p-5 text-on-primary sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display font-bold">Đã sẵn sàng mở chuyến?</h2>
          <p className="mt-1 text-xs text-on-primary-container">
            Chọn tuyến và xe vừa khai báo để lên lịch, thời gian chạy và giá bán.
          </p>
        </div>
        <Link
          href="/operator/trips"
          className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-xl bg-secondary-container px-4 py-2 text-sm font-bold text-primary-container"
        >
          Mở trang lịch chuyến
        </Link>
      </aside>
    </div>
  );
}
