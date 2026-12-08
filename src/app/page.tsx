import { preload } from "react-dom";
import { Caveat } from "next/font/google";
import { DeskHome3D } from "@/components/desk3d/DeskHome3D";
import { getDeskExtras } from "@/lib/content";

// friendly handwritten voice for the unlit intro (name + "light the candle!")
// — scoped to the home route so other pages don't download it
const caveat = Caveat({
  variable: "--font-hand",
  subsets: ["latin"],
  weight: ["500", "600"],
});

// Every texture the 3D desk suspends on before its first frame. Preloading
// from the HTML starts these downloads alongside the JS instead of after the
// ~270 KB three.js chunk has downloaded, parsed and mounted the canvas.
const SCENE_IMAGES = [
  "/assets/wood/walnut_diff.jpg",
  "/assets/wood/walnut_nor.jpg",
  "/assets/metal/Metal009_1K-JPG_Color.jpg",
  "/assets/metal/Metal009_1K-JPG_NormalGL.jpg",
  "/assets/metal/Metal009_1K-JPG_Roughness.jpg",
  "/assets/metal/Metal009_1K-JPG_Metalness.jpg",
  "/assets/paper/Paper001_1K-JPG_Color.jpg",
  "/assets/paper/Paper001_1K-JPG_NormalGL.jpg",
  "/assets/paper/Paper001_1K-JPG_Roughness.jpg",
];

export default function Home() {
  const extras = getDeskExtras();
  if (extras) preload(extras.photo.deskSrc, { as: "image", crossOrigin: "anonymous" });
  // three's ImageLoader sets crossOrigin="anonymous" on same-origin images and
  // FileLoader uses fetch() — match both so the preloads are actually reused
  SCENE_IMAGES.forEach((href) => preload(href, { as: "image", crossOrigin: "anonymous" }));
  preload("/assets/hdri/artist_workshop_1k.hdr", { as: "fetch", crossOrigin: "anonymous" });

  return (
    <main aria-label="The desk" className={caveat.variable}>
      <DeskHome3D extras={extras} />
    </main>
  );
}
