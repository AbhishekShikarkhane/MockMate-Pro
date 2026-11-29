"use client";

import React, { useEffect, useRef } from "react";

interface AccessibleCareerDialogProps {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}

export function AccessibleCareerDialog({
  open,
  onClose,
  labelledBy,
  maxWidthClass = "max-w-2xl",
  children,
}: AccessibleCareerDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      onClose();
    };
    dialog.addEventListener("close", handleClose);

    // Light-dismiss fallback for browsers without <dialog closedby="any">
    let pressedOutside = false;
    const isOutsideContent = (e: PointerEvent) => {
      const contentBox = dialog.firstElementChild?.getBoundingClientRect();
      if (!contentBox) return false;
      return (
        e.clientX < contentBox.left ||
        e.clientX > contentBox.right ||
        e.clientY < contentBox.top ||
        e.clientY > contentBox.bottom
      );
    };

    const supportsClosedBy = typeof HTMLDialogElement !== "undefined" && "closedBy" in HTMLDialogElement.prototype;
    const handlePointerDown = (e: PointerEvent) => {
      pressedOutside = isOutsideContent(e);
    };
    const handlePointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutsideContent(e) && dialog.open) {
        dialog.close();
      }
      pressedOutside = false;
    };

    if (!supportsClosedBy) {
      dialog.addEventListener("pointerdown", handlePointerDown);
      dialog.addEventListener("pointerup", handlePointerUp);
    }

    return () => {
      dialog.removeEventListener("close", handleClose);
      if (!supportsClosedBy) {
        dialog.removeEventListener("pointerdown", handlePointerDown);
        dialog.removeEventListener("pointerup", handlePointerUp);
      }
    };
  }, [onClose]);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as any)}
      aria-labelledby={labelledBy}
      className="fixed inset-0 z-50 m-0 h-dvh w-dvw max-h-none max-w-none bg-transparent p-4 open:flex open:items-center open:justify-center"
    >
      <div
        className={`bg-white rounded-2xl ${maxWidthClass} w-full shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto text-xs text-slate-800 overscroll-contain`}
      >
        {children}
      </div>
    </dialog>
  );
}
