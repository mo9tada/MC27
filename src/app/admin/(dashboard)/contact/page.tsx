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

import ConfirmDeleteButton from "../../confirm-delete-button";
import ReplyDialog from "./reply-dialog";
import { deleteAnsweredContactMessages, deleteContactMessage } from "./actions";

export default async function AdminContactPage() {
  const messages = await prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" } });
  const answeredCount = messages.filter((m) => m.status === "answered").length;

  return (
    <div className="animate-in fade-in slide-in-from-bottom-2 space-y-6 duration-500">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">Questions & réponses</h1>
        {answeredCount > 0 && (
          <ConfirmDeleteButton
            action={deleteAnsweredContactMessages}
            label={`Supprimer les répondues (${answeredCount})`}
            title="Supprimer toutes les questions répondues ?"
            description={`${answeredCount} question(s) déjà répondue(s) seront supprimées.`}
            successMessage="Questions répondues supprimées."
          />
        )}
      </div>

      <div className="animate-in fade-in overflow-hidden rounded-xl border border-white/10 bg-[#102c4e]/60 backdrop-blur duration-500">
        <Table>
          <TableHeader>
            <TableRow className="border-white/10 hover:bg-transparent">
              <TableHead className="text-white/70">De</TableHead>
              <TableHead className="text-white/70">Sujet</TableHead>
              <TableHead className="text-white/70">Message</TableHead>
              <TableHead className="text-white/70">Statut</TableHead>
              <TableHead className="text-white/70">Reçu le</TableHead>
              <TableHead className="text-white/70">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {messages.map((message) => (
              <TableRow key={message.id} className="border-white/10 text-white">
                <TableCell>
                  <div className="font-medium">{message.name}</div>
                  <div className="text-xs text-white/50">{message.email}</div>
                </TableCell>
                <TableCell className="max-w-[160px] truncate text-sm text-white/70">{message.subject}</TableCell>
                <TableCell className="max-w-[220px] truncate text-sm text-white/70">{message.message}</TableCell>
                <TableCell>
                  <Badge variant={message.status === "answered" ? "secondary" : "outline"}>
                    {message.status === "answered" ? "Répondu" : "Nouveau"}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm text-white/70">{message.createdAt.toLocaleDateString("fr-FR")}</TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1.5">
                    <ReplyDialog
                      id={message.id}
                      name={message.name}
                      subject={message.subject}
                      message={message.message}
                      existingReply={message.reply}
                    />
                    <ConfirmDeleteButton
                      action={deleteContactMessage}
                      fields={{ id: message.id }}
                      title="Supprimer cette question ?"
                      description={`De ${message.name} : « ${message.subject} ».`}
                      successMessage="Question supprimée."
                    />
                  </div>
                </TableCell>
              </TableRow>
            ))}

            {messages.length === 0 && (
              <TableRow className="border-white/10">
                <TableCell colSpan={6} className="text-center text-white/50">
                  Aucun message pour le moment.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
