"use client";

import { useLayoutEffect, useRef } from "react";

// Put the active dialog in the browser top layer. Nested dialogs then get
// native focus, inert background content and topmost-only Escape handling.
export function useModalDialog(active = true) {
  const ref = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!active || !dialog) return;

    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const underlyingDialog = opener?.closest<HTMLDialogElement>("dialog[open]");
    dialog.showModal();
    dialog.querySelector<HTMLElement>("[data-dialog-initial-focus]")?.focus({ preventScroll: true });

    return () => {
      dialog.close();
      // React can remove a dialog (or the consent CTA) in the same commit.
      // Restore after that commit so focus doesn't end up on the page body.
      queueMicrotask(() => {
        if (dialog.open) return;
        const target = opener?.isConnected
          ? opener
          : underlyingDialog?.querySelector<HTMLElement>("[data-dialog-initial-focus]");
        target?.focus({ preventScroll: true });
      });
    };
  }, [active]);

  return ref;
}
