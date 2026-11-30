import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import NewShiftForm, { type CreatedShifts } from "./NewShiftForm";

type Props = {
  open: boolean;
  onClose: () => void;
  onCreated: (created: CreatedShifts) => void;
};

// The new shift form in a modal window. The browser's own <dialog> with showModal() moves focus
// into the window, keeps Tab inside it, makes the page behind inert, closes on Esc and returns focus
// to the button that opened it. No click-outside closing: a half-filled form would be lost too easily.
export default function NewShiftDialog({ open, onClose, onCreated }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  // The dialog stays in the DOM, so close() can return focus; only its content comes and goes
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      // Fires on Esc and after close(); the parent then sets open to false
      onClose={onClose}
      aria-labelledby="new-shift-title"
      className="m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-xl border border-line bg-card p-5 text-inherit shadow-xl backdrop:bg-black/60"
    >
      <div className="mb-4 flex items-center justify-between">
        <h2 id="new-shift-title" className="text-lg font-semibold">
          Uusi vuoro
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Sulje"
          className="rounded p-1 text-muted hover:bg-page hover:text-inherit"
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      {/* Rendered only while open, so every opening starts with an empty form */}
      {open && <NewShiftForm onCreated={onCreated} onCancel={onClose} />}
    </dialog>
  );
}
