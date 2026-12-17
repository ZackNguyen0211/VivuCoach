import { redirect } from "next/navigation";

export const instant = false;

export default function TicketLookupPage(): never {
  redirect("/me/bookings");
}
