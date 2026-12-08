// src/types/portal.ts

import type { BookingStatus } from "./booking";
import type { CoachType } from "./home";

export type OperatorTripStatus =
  | "BOARDING"
  | "ON_ROUTE"
  | "SCHEDULED"
  | "COMPLETED"
  | "CANCELLED";

export interface OperatorTripRow {
  id: string;
  trip_code: string;
  route_name: string;
  departure_station: string;
  destination_station: string;
  departure_date: string;
  departure_time: string;
  arrival_time: string;
  license_plate: string;
  coach_type_label: string;
  driver_name: string;
  booked_seats: number;
  total_seats: number;
  ticket_price: number;
  status: OperatorTripStatus;
}

export interface OperatorTripCreationRoute {
  id: string;
  departure_province: string;
  destination_province: string;
  estimated_duration_minutes: number;
  base_price: number;
}

export interface OperatorTripCreationCoach {
  id: string;
  license_plate: string;
  coach_type: CoachType;
}

export interface OperatorDashboardStats {
  todayTrips: number;
  boardingTrips: number;
  bookedSeats: number;
  totalSeats: number;
  checkedInPassengers: number;
  validTicketPassengers: number;
  cashRevenueToday: number;
}

export interface OperatorBookingConfirmation {
  booking_id: string;
  booking_code: string;
  trip_code: string;
  route_name: string;
  departure_time: string;
  seat_codes: string[];
  customer_name: string;
  customer_phone: string;
  pickup_point: string;
  dropoff_point: string;
  total_amount: number;
  status: BookingStatus;
}

export interface AdminOperatorRow {
  id: string;
  code: string;
  name: string;
  hotline: string;
  routes_count: number;
  active_coaches_count: number;
  upcoming_trips_count: number;
  confirmed_tickets: number;
  gmv_vnd: number;
  total_bookings: number;
  confirmed_bookings: number;
  status: "ACTIVE" | "INACTIVE" | "PENDING_APPROVAL" | "SUSPENDED";
}

export interface AdminPartnerApplication {
  id: string;
  user_id: string | null;
  brand_name: string;
  phone: string;
  email: string;
  fleet_size: "1-5" | "6-15" | "gt15";
  created_at: string;
}

export interface AdminPayoutRow {
  id: string;
  settlement_code: string;
  operator_name: string;
  bank_info: string;
  cycle_label: string;
  total_bookings: number;
  gross_amount: number;
  platform_fee: number;
  refund_deduction: number;
  net_payout: number;
  payment_gateway_match: "MATCHED_100" | "DISCREPANCY";
  status: "READY_TO_PAY" | "PAID" | "HOLD";
}