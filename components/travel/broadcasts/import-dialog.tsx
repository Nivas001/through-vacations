"use client";

import { BulkEmailImporter } from "@/components/travel/bulk-email-importer";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { ParsedBulkContact } from "@/lib/travel/bulk-email-parser";
import type { ListCount } from "./people-step";

/** Reads a file or pasted rows, either into the contact lists or straight into an email. */
export function ImportDialog({ open, mode, lists, listName = "", onClose, onAdded }: {
  open: boolean;
  mode: "directory" | "composer";
  lists: ListCount[];
  listName?: string;
  onClose: () => void;
  onAdded: (contacts: ParsedBulkContact[], saved: boolean, list: string, writeNow: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent showCloseButton={false} className="max-h-[90dvh] overflow-y-auto p-0 sm:max-w-2xl">
        <DialogTitle className="sr-only">Import people</DialogTitle>
        <BulkEmailImporter
          mode={mode}
          existingGroups={lists.map((l) => l.name)}
          initialGroupName={listName}
          onSavedToDirectory={({ contacts, groupName, composeNow }) => onAdded(contacts, true, groupName, Boolean(composeNow))}
          onAddToComposer={(contacts, saved) => onAdded(contacts, saved, "", false)}
          onClose={onClose}
        />
      </DialogContent>
    </Dialog>
  );
}
