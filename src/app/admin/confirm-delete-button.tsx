"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type Props = {
  /** Server action that performs the delete. Receives the hidden fields as FormData. */
  action: (formData: FormData) => Promise<void>;
  /** Hidden fields sent to the action (usually { id }). */
  fields?: Record<string, string>;
  /** Text on the trigger button. */
  label?: string;
  /** Dialog title, e.g. "Supprimer cette réservation ?" */
  title: string;
  /** Extra line under the title (who/what is being deleted). */
  description?: string;
  /** Toast shown after a successful delete. */
  successMessage?: string;
};

// Red "Supprimer" button that asks for confirmation before calling a delete
// server action. Deletes are permanent, so we never fire on a single tap.
export default function ConfirmDeleteButton({
  action,
  fields = {},
  label = "Supprimer",
  title,
  description,
  successMessage = "Supprimé.",
}: Props) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const onConfirm = () => {
    const formData = new FormData();
    for (const [key, value] of Object.entries(fields)) {
      formData.set(key, value);
    }

    startTransition(async () => {
      try {
        await action(formData);
        setOpen(false);
        toast.success(successMessage);
      } catch {
        toast.error("La suppression a échoué. Réessayez.");
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button type="button" size="sm" variant="destructive" />}>
        <Trash2 className="mr-1.5 size-3.5" />
        {label}
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {description ? `${description} ` : ""}Cette action est définitive.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" disabled={isPending} />}>
            Annuler
          </DialogClose>
          <Button type="button" variant="destructive" onClick={onConfirm} disabled={isPending}>
            {isPending ? "Suppression..." : "Supprimer"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
