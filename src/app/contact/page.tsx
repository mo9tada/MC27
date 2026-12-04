import type { Metadata } from "next";

import { pageMetadata } from "@/lib/seo";

import ContactClient from "./contact-client";

export const metadata: Metadata = pageMetadata({
  title: "Contact, adresse & horaires – Club MC27",
  description:
    "Adresse, horaires et téléphones de MC27 Coffee (Club MC27), café, salon de thé et pâtisserie à Menzel Temime, Nabeul. Ouvert tous les jours de 8h à minuit.",
  path: "/contact",
});

export default function ContactPage() {
  return <ContactClient />;
}
