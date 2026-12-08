"use client";

import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { DeskPhoto } from "@/lib/content";
import { getEthosCardCanvas } from "./decals";

/** A desk object zoomed up onto the screen. Closes on Esc, a click outside
 *  the object, or the close button; focus returns to where it was. */
export function DeskLightbox({
  open,
  onClose,
  reduced,
  label,
  children,
}: {
  open: boolean;
  onClose: () => void;
  reduced: boolean;
  label: string;
  children: ReactNode;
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
          aria-label={label}
          className="fixed inset-0 z-50 flex items-center justify-center p-6"
          style={{ background: "rgba(13, 8, 5, 0.86)", backdropFilter: "blur(3px)" }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0 : 0.35 }}
          onClick={onClose}
        >
          <motion.div
            className="flex max-h-full flex-col items-center"
            initial={reduced ? false : { scale: 0.86, y: 18, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={reduced ? undefined : { scale: 0.92, opacity: 0 }}
            transition={{ type: "spring", stiffness: 180, damping: 24 }}
            onClick={(e) => e.stopPropagation()}
          >
            {children}
          </motion.div>

          <button
            ref={closeBtn}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="caption absolute right-5 top-5 rounded px-3 py-2 opacity-70 hover:opacity-100 focus-visible:opacity-100"
          >
            close ✕
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** The framed photo with its handwritten note underneath. */
export function PhotoView({ photo }: { photo: DeskPhoto }) {
  return (
    <figure className="flex flex-col items-center">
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
    </figure>
  );
}

/** The "Actions > words" index card — the exact canvas painted for the desk. */
export function EthosCardView() {
  const src = useMemo(() => getEthosCardCanvas().toDataURL("image/png"), []);
  return (
    // eslint-disable-next-line @next/next/no-img-element -- runtime canvas data URL
    <img
      src={src}
      alt="An index card that reads: Actions > words"
      width={1024}
      height={640}
      className="block h-auto rounded-[3px]"
      style={{
        width: "min(82vw, 620px)",
        transform: "rotate(-0.86deg)", // the desk card's 0.015 rad tilt
        boxShadow: "0 30px 80px rgba(0,0,0,0.65), 0 2px 6px rgba(0,0,0,0.35)",
      }}
    />
  );
}
