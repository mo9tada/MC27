import Link from "next/link";
import { Users } from "lucide-react";

import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import EventDialog, { type EventDialogData } from "./event-dialog";
import ConfirmDeleteButton from "../../confirm-delete-button";
import { deleteEvent } from "./actions";

function toLocalInput(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(
    date.getMinutes()
  )}`;
}

export default async function AdminEventsPage() {
  const events = await prisma.event.findMany({
    orderBy: { date: "desc" },
    include: { _count: { select: { attendees: true } } },
  });

  const now = new Date();

  return (
    <div className="animate-in fade-in slide-in-from-bottom-2 space-y-6 duration-500">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Événements</h1>
          <p className="mt-1 text-sm text-white/60">Créez et gérez les événements affichés sur la page Événements publique.</p>
        </div>
        <EventDialog mode="create" />
      </div>

      <div className="animate-in fade-in overflow-hidden rounded-xl border border-white/10 bg-[#102c4e]/60 backdrop-blur duration-500">
        <Table>
          <TableHeader>
            <TableRow className="border-white/10 hover:bg-transparent">
              <TableHead className="text-white/70">Événement</TableHead>
              <TableHead className="text-white/70">Date</TableHead>
              <TableHead className="text-white/70">Inscriptions</TableHead>
              <TableHead className="text-white/70">Statut</TableHead>
              <TableHead className="text-white/70">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {events.map((event) => {
              const isPast = event.date < now;
              const data: EventDialogData = {
                id: event.id,
                title: event.title,
                description: event.description,
                dateLocal: toLocalInput(event.date),
                location: event.location,
                price: event.price,
                capacity: event.capacity,
                imageUrl: event.imageUrl,
                published: event.published,
              };

              return (
                <TableRow key={event.id} className="border-white/10 text-white">
                  <TableCell>
                    <div className="flex items-center gap-3">
                      {event.imageUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={event.imageUrl} alt="" className="size-10 rounded-md object-cover" />
                      )}
                      <div>
                        <div className="font-medium">{event.title}</div>
                        {event.location && <div className="text-xs text-white/50">{event.location}</div>}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-white/70">
                    {event.date.toLocaleDateString("fr-FR")} · {event.date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                  </TableCell>
                  <TableCell className="text-sm text-white/70">
                    <Link href={`/admin/events/${event.id}`} className="inline-flex items-center gap-1.5 hover:text-white">
                      <Users className="size-4" />
                      {event._count.attendees}
                      {event.capacity !== null ? ` / ${event.capacity}` : ""}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant={event.published ? "default" : "outline"}>
                        {event.published ? "Publié" : "Brouillon"}
                      </Badge>
                      {isPast && <Badge variant="secondary">Passé</Badge>}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1.5">
                      <EventDialog mode="edit" event={data} />
                      <ConfirmDeleteButton
                        action={deleteEvent}
                        fields={{ id: event.id }}
                        title="Supprimer cet événement ?"
                        description={`« ${event.title} » et ses inscriptions seront supprimés.`}
                        successMessage="Événement supprimé."
                      />
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}

            {events.length === 0 && (
              <TableRow className="border-white/10">
                <TableCell colSpan={5} className="text-center text-white/50">
                  Aucun événement pour le moment. Ajoutez le premier.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
