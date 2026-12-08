"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { DeskPhoto } from "@/lib/content";

/** The framed desk photo, zoomed up onto the screen with its handwritten note.
 *  Closes on Esc, a click outside the frame, or the close button. */
export function PhotoLightbox({
  photo,
  open,
  onClose,
  reduced,
}: {
  photo: DeskPhoto;
  open: boolean;
  onClose: () => void;
  reduced: boolean;
}) {
  const closeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Photo from the desk"
          className="fixed inset-0 z-50 flex items-center justify-center p-6"
          style={{ background: "rgba(13, 8, 5, 0.86)", backdropFilter: "blur(3px)" }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0 : 0.35 }}
          onClick={onClose}
        >
          <motion.figure
            className="flex max-h-full flex-col items-center"
            initial={reduced ? false : { scale: 0.86, y: 18, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={reduced ? undefined : { scale: 0.92, opacity: 0 }}
            transition={{ type: "spring", stiffness: 180, damping: 24 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* walnut frame → cream mat → photo, matching the one on the desk */}
            <div
              className="rounded-[3px] p-[clamp(10px,1.6vh,18px)]"
              style={{
                background: "linear-gradient(145deg, #4a3020, #2b1a10 60%, #3a2416)",
                boxShadow: "0 30px 80px rgba(0,0,0,0.65), inset 0 0 0 1px rgba(255,220,170,0.08)",
              }}
            >
              <div className="p-[clamp(12px,2.4vh,28px)]" style={{ background: "#efe6d2", boxShadow: "inset 0 1px 6px rgba(0,0,0,0.25)" }}>
                {/* eslint-disable-next-line @next/next/no-img-element -- fixed-size local asset in a modal; next/image adds nothing here */}
                <img
                  src={photo.src}
                  alt={photo.alt}
                  width={photo.width}
                  height={photo.height}
                  className="block h-auto w-auto"
                  style={{ maxHeight: "min(62vh, 720px)", maxWidth: "min(78vw, 540px)" }}
                />
              </div>
            </div>
            <figcaption className="hand mt-5 max-w-[min(78vw,560px)] text-center font-medium leading-snug" style={{ fontSize: "clamp(1.25rem, 2.2vw, 1.6rem)" }}>
              {photo.caption}
              <span className="mt-1 block opacity-75" style={{ fontSize: "0.85em" }}>{photo.date}</span>
            </figcaption>
          </motion.figure>

          <button
            ref={closeBtn}
            type="button"
            onClick={onClose}
            aria-label="Close photo"
            className="caption absolute right-5 top-5 rounded px-3 py-2 opacity-70 hover:opacity-100 focus-visible:opacity-100"
          >
            close ✕
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
