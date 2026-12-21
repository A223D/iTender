"use client";

import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";

import { cn } from "@/lib/utils";

/**
 * Modal that is a bottom sheet on phones and a centred dialog from `sm` up.
 * Built on Radix Dialog (focus trap, Escape to close, scroll lock).
 *
 *   <Sheet open={open} onOpenChange={setOpen} title="Pitch Bloom Cafe">…</Sheet>
 */
export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  className,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/70" />
        <Dialog.Content
          className={cn(
            "surface-raised fixed inset-x-0 bottom-0 z-50 max-h-[90dvh] overflow-y-auto rounded-b-none rounded-t-3xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] outline-none",
            "sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:w-full sm:max-w-lg sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl sm:p-7",
            "scout-fade-up",
            className,
          )}
        >
          <div aria-hidden className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-line-strong sm:hidden" />
          <Dialog.Title className="text-lg font-semibold text-fg">{title}</Dialog.Title>
          {description ? (
            <Dialog.Description className="mt-1 text-sm leading-relaxed text-fg-muted">{description}</Dialog.Description>
          ) : (
            <Dialog.Description className="sr-only">{title}</Dialog.Description>
          )}
          <div className="mt-4">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
