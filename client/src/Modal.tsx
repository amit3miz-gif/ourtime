import { useId, useLayoutEffect, useRef, type ReactNode } from "react";

type Props = { title: string; onClose: () => void; children: ReactNode };

// Every popup in the app. It is open for as long as it is rendered. The browser's
// <dialog> closes on Escape, keeps the focus inside, and gives it back at the end.
export default function Modal({ title, onClose, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pressedOutside = useRef(false);
  const titleId = useId();

  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    // Runs before the element is removed, so the focus can still go back.
    return () => element.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="modal"
      aria-labelledby={titleId}
      // Escape. The event comes late, so ignore it if the dialog is open again or already removed.
      onClose={(e) => {
        if (e.currentTarget.isConnected && !e.currentTarget.open) onClose();
      }}
      // The content fills the whole dialog, so the dialog itself is the target only outside it.
      // Checking the press too keeps it open when a text selection ends outside.
      onMouseDown={(e) => {
        pressedOutside.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && pressedOutside.current) onClose();
      }}
    >
      <div className="modal-content">
        <h2 id={titleId}>{title}</h2>
        {children}
        {/* Last, so that the popup opens with the focus on its content. */}
        <button type="button" className="modal-close secondary" aria-label="סגירה" onClick={onClose}>
          ✕
        </button>
      </div>
    </dialog>
  );
}
