"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { DeskScene } from "@/components/desk/DeskScene";
import { MobileDeskList } from "@/components/desk/MobileDeskList";
import { Wordmark } from "@/components/ui/Wordmark";
import type { DeskExtras } from "@/lib/content";
import { DeskLightbox, EthosCardView, PhotoView } from "./DeskLightbox";

const Desk3DScene = dynamic(
  () => import("./Desk3DScene").then((m) => m.Desk3DScene),
  { ssr: false, loading: () => null },
);

const LIT_KEY = "desk-lit";

function webglAvailable(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/**
 * The desk home: real-time 3D hero behind a fast poster, degrading to the
 * baked 2.5D desk when WebGL is missing or reduced motion is preferred.
 */
export function DeskHome3D({ extras }: { extras?: DeskExtras | null }) {
  const reduced = useReducedMotion();
  const [mode, setMode] = useState<"pending" | "3d" | "baked">("pending");
  const [ready, setReady] = useState(false); // first frames rendered
  const [lit, setLit] = useState(false);
  const [instant, setInstant] = useState(false);
  // which desk object is zoomed onto the screen, if any
  const [zoomed, setZoomed] = useState<null | "photo" | "card">(null);
  const openPhoto = useCallback(() => setZoomed("photo"), []);
  const openCard = useCallback(() => setZoomed("card"), []);
  const closeZoom = useCallback(() => setZoomed(null), []);

  useEffect(() => {
    // sessionStorage/WebGL are client-only; decide the mode + lit state once on mount
    if (sessionStorage.getItem(LIT_KEY) === "1") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setInstant(true);
      setLit(true);
    }
    setMode(!webglAvailable() || reduced ? "baked" : "3d");
  }, [reduced]);

  // once the desk is lit the photo is clickable: fetch + decode the full-size
  // print in the background so the zoomed view opens instantly
  const fullPhoto = extras?.photo.src;
  useEffect(() => {
    if (!lit || !fullPhoto) return;
    const img = new Image();
    img.src = fullPhoto;
    img.decode?.().catch(() => {});
  }, [lit, fullPhoto]);

  const toggle = () => {
    setInstant(false);
    setLit((v) => {
      sessionStorage.setItem(LIT_KEY, v ? "" : "1");
      return !v;
    });
  };

  if (mode === "baked") return <DeskScene />;

  return (
    <div className="film-grain relative h-dvh w-full overflow-hidden bg-night">
      {/* No poster image: on a returning/back-nav visit `lit` is restored and
          the 3D chunk is already cached, so the canvas mounts within a frame.
          The near-black bg-night matches the scene background and bridges that
          brief gap — showing a static desk image here instead only flashed a
          stale render over the live scene. */}
      {mode === "3d" && (
        <div
          className={`absolute inset-0 transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"} ${lit ? "max-md:pointer-events-none" : ""}`}
          onPointerDown={() => setReady(true)}
          ref={() => {
            // mark ready shortly after mount; the canvas fades over the poster
            if (!ready) setTimeout(() => setReady(true), 350);
          }}
        >
          <Desk3DScene
            lit={lit}
            instant={instant}
            reduced={!!reduced}
            onCandleClick={toggle}
            photoSrc={extras?.photo.deskSrc}
            onPhotoClick={openPhoto}
            onCardClick={openCard}
          />
        </div>
      )}

      {/* cinematic vignette — done in CSS instead of the WebGL composer, which
          banded the candlelight falloff into blocky rectangles on some GPUs */}
      {mode === "3d" && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-1000"
          style={{
            opacity: ready ? 1 : 0,
            background:
              "radial-gradient(120% 90% at 28% 40%, rgba(13,8,5,0) 42%, rgba(13,8,5,0.5) 78%, rgba(13,8,5,0.82) 100%)",
          }}
        />
      )}

      {/* keyboard path: the candle stays a real, focusable switch */}
      <button
        type="button"
        aria-label={lit ? "Blow out the candle and dim the desk" : "Light the candle"}
        aria-pressed={lit}
        onClick={toggle}
        className="absolute left-[6%] top-[18%] z-30 h-[26%] w-[13%] cursor-pointer rounded-xl opacity-0 focus-visible:opacity-100 max-md:opacity-0"
      />

      {/* "light the candle" now lives in the 3D scene, anchored under the candle */}

      <AnimatePresence>
        {!lit && (
          <motion.h1
            className="pointer-events-none absolute left-1/2 top-[8%] z-20 -translate-x-1/2"
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.92 }}
            exit={{ opacity: 0, transition: { duration: 0.9 } }}
            transition={{ duration: 1.4 }}
          >
            {/* Skyler's real handwriting, traced from a photo of the signature */}
            {/* eslint-disable-next-line @next/next/no-img-element -- tiny fixed asset; next/image adds nothing */}
            <img
              src="/desk/name-handwritten.webp"
              alt="Skyler Luk"
              width={1182}
              height={285}
              fetchPriority="high"
              className="block h-auto"
              style={{ width: "clamp(13rem, 30vw, 24rem)", filter: "drop-shadow(0 1px 10px rgba(13,8,5,0.95))" }}
            />
          </motion.h1>
        )}
      </AnimatePresence>

      {lit && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: instant ? 0 : 1.2, delay: instant ? 0 : 0.8 }}>
          <Wordmark asLink={false} />
        </motion.div>
      )}

      {/* the workspace note — pinned top right once the desk is lit (desktop;
          phones get it at the top of the stacked list instead) */}
      {lit && extras && (
        <motion.p
          className="pointer-events-none absolute right-8 top-7 z-20 hidden max-w-[19rem] text-right font-serif text-cream md:block"
          style={{ fontSize: "0.95rem", lineHeight: 1.6, textShadow: "0 1px 10px rgba(13,8,5,0.95)" }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.82 }}
          transition={{ duration: instant ? 0 : 1.2, delay: instant ? 0 : 1.4 }}
        >
          {extras.note}
        </motion.p>
      )}

      {/* the one soft persistent hint — labels themselves only appear on hover */}
      {lit && (
        <motion.span
          className="caption pointer-events-none absolute bottom-6 left-1/2 z-20 hidden -translate-x-1/2 md:block"
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.4 }}
          transition={{ duration: 1.2, delay: instant ? 0.4 : 2.2 }}
        >
          explore the desk
        </motion.span>
      )}

      {/* keyboard path to the sections (the 3D objects are pointer-only) */}
      {lit && (
        <nav aria-label="Desk sections" className="absolute left-6 top-16 z-30 hidden md:block">
          {[
            ["Writings", "/writings"],
            ["Technical Builds", "/builds"],
            ["Work & Ventures", "/work"],
            ["About Me", "/about"],
          ].map(([label, href]) => (
            <a
              key={href}
              href={href}
              className="caption block -translate-x-[200%] rounded px-2 py-1 focus-visible:translate-x-0"
            >
              {label}
            </a>
          ))}
          {[
            ["GitHub", "https://github.com/skylerluk"],
            ["LinkedIn", "https://www.linkedin.com/in/skylerluk/"],
          ].map(([label, href]) => (
            <a
              key={href}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${label} — opens in a new tab`}
              className="caption block -translate-x-[200%] rounded px-2 py-1 focus-visible:translate-x-0"
            >
              {label}
            </a>
          ))}
          <button
            type="button"
            onClick={openCard}
            className="caption block -translate-x-[200%] rounded px-2 py-1 text-left focus-visible:translate-x-0"
          >
            The index card
          </button>
          {extras && (
            <button
              type="button"
              onClick={openPhoto}
              className="caption block -translate-x-[200%] rounded px-2 py-1 text-left focus-visible:translate-x-0"
            >
              The photo
            </button>
          )}
        </nav>
      )}

      {/* small screens: warm stack once lit (3D stays as backdrop) */}
      {lit && <MobileDeskList instant={instant} note={extras?.note} onPhotoClick={extras ? openPhoto : undefined} onCardClick={openCard} />}

      {extras && (
        <DeskLightbox label="Photo from the desk" open={zoomed === "photo"} onClose={closeZoom} reduced={!!reduced}>
          <PhotoView photo={extras.photo} />
        </DeskLightbox>
      )}
      <DeskLightbox label="Index card from the desk" open={zoomed === "card"} onClose={closeZoom} reduced={!!reduced}>
        <EthosCardView />
      </DeskLightbox>
    </div>
  );
}
