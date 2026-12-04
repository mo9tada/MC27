import type { Metadata } from "next";

import { pageMetadata } from "@/lib/seo";

import ReservationsClient from "./reservations-client";

export const metadata: Metadata = pageMetadata({
  title: "Réserver une table au Club MC27, Menzel Temime",
  description:
    "Réservez votre table chez MC27 Coffee (Club MC27), café et salon de thé à Menzel Temime, Nabeul, en moins d'une minute. Confirmation par code envoyé par e-mail.",
  path: "/reservations",
});

export default function ReservationsPage() {
  return <ReservationsClient />;
}
