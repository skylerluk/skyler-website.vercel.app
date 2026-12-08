"use client";

/* eslint-disable react-hooks/immutability --
   useFrame callbacks and pointer handlers mutate three.js objects and shared
   mutable refs (the R3F idiom); nothing here mutates during render. */

import { useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useRouter } from "next/navigation";
import { useFrame, useLoader } from "@react-three/fiber";
import { RoundedBox, Html } from "@react-three/drei";
import { BrushedAluminum, LeatherMaterial, OakWood, PaperMaterial, WaxMaterial } from "./materials";
import { appleLogoAlpha, bookCoverTexture, handwritingTexture, leatherBumpTexture, ruledNotesTexture } from "./decals";

/* ---------- interactive wrapper: raycast hover lift + route ---------- */

/** Shared mutable state the scene reads per-frame: what's hovered and where
 *  the depth-of-field should rack. Plain object, mutated outside render. */
export type SceneFocus = { hovered: boolean; point: THREE.Vector3 };

export function DeskObject3D({
  label,
  route,
  onSelect,
  lit,
  children,
  captionOffset = [0, 0, 0.55] as [number, number, number],
  position,
  rotation = [0, 0, 0] as [number, number, number],
  focus,
}: {
  label: string;
  /** navigate here on click… */
  route?: string;
  /** …or run this instead (e.g. open the photo) */
  onSelect?: () => void;
  lit: boolean;
  children: React.ReactNode;
  captionOffset?: [number, number, number];
  position: [number, number, number];
  rotation?: [number, number, number];
  focus?: React.RefObject<SceneFocus>;
}) {
  const router = useRouter();
  const group = useRef<THREE.Group>(null);
  const [hover, setHover] = useState(false);

  useFrame(() => {
    if (!group.current) return;
    const targetY = position[1] + (hover && lit ? 0.035 : 0);
    group.current.position.y = THREE.MathUtils.lerp(group.current.position.y, targetY, 0.14);
  });

  const setHovered = (v: boolean) => {
    setHover(v);
    if (!focus?.current) return;
    focus.current.hovered = v;
    if (v) focus.current.point.set(position[0], position[1] + 0.05, position[2]);
  };

  return (
    <group
      ref={group}
      position={position}
      rotation={rotation}
      onPointerOver={(e) => { e.stopPropagation(); if (lit) { setHovered(true); document.body.style.cursor = "pointer"; } }}
      onPointerOut={() => { setHovered(false); document.body.style.cursor = "auto"; }}
      onClick={(e) => {
        e.stopPropagation();
        if (!lit) return;
        if (onSelect) onSelect();
        else if (route) router.push(route);
      }}
    >
      {children}
      {lit && (
        <Html
          center
          position={captionOffset}
          zIndexRange={[15, 0]}
          wrapperClass="hidden md:block"
          // resting scene stays calm and photographic: labels appear on hover
          style={{ pointerEvents: "none", opacity: hover ? 1 : 0, transition: "opacity .35s" }}
        >
          <span className="caption whitespace-nowrap">{label}</span>
        </Html>
      )}
    </group>
  );
}

/* ---------- the desk: finite walnut top on a dark apron, in a dark room ---------- */

export function DeskSlab() {
  return (
    <group>
      {/* walnut top — top surface at y=0 where objects sit; front + side edges
          fall inside the frame so the desk reads as furniture, not an infinite floor */}
      <RoundedBox args={[5.3, 0.11, 3.7]} radius={0.018} smoothness={4} receiveShadow castShadow position={[0, -0.055, 0]}>
        <OakWood repeat={[1, 1]} />
      </RoundedBox>
      {/* darker apron below, inset so the top overhangs and throws an edge shadow */}
      <mesh position={[0, -0.32, -0.05]} receiveShadow castShadow>
        <boxGeometry args={[4.9, 0.42, 3.3]} />
        <meshStandardMaterial color="#160f09" roughness={0.92} metalness={0} />
      </mesh>
      {/* very dark floor far below, catching the faintest falloff */}
      <mesh position={[0, -2.4, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#0a0705" roughness={1} metalness={0} />
      </mesh>
    </group>
  );
}

/* ---------- leather desk mat: stages the interactive objects ---------- */

export function DeskMat() {
  const bump = useMemo(() => leatherBumpTexture(), []);
  // extended toward the desk front (larger z, shifted forward) so the objects
  // aren't cramped; back edge stays put behind the objects near the candle
  return (
    <group position={[0.12, 0, 0.18]}>
      {/* darker stitched border, slightly larger + lower → a thin edge line */}
      <RoundedBox args={[3.66, 0.014, 2.64]} radius={0.03} smoothness={4} receiveShadow castShadow position={[0, 0.007, 0]}>
        <LeatherMaterial bump={bump} color="#4a2c19" repeat={[3.2, 2.45]} />
      </RoundedBox>
      {/* main leather field, inset so the border reads as a welt */}
      <RoundedBox args={[3.54, 0.016, 2.52]} radius={0.024} smoothness={4} receiveShadow position={[0, 0.011, 0]}>
        <LeatherMaterial bump={bump} color="#603a22" repeat={[3, 2.34]} />
      </RoundedBox>
    </group>
  );
}

/* ---------- MacBook: closed clamshell, brushed aluminum, flipped logo ---------- */

export function Macbook() {
  const logo = useMemo(() => appleLogoAlpha(512), []);
  return (
    <group>
      {/* base */}
      <RoundedBox args={[1.28, 0.045, 0.9]} radius={0.02} smoothness={4} castShadow receiveShadow position={[0, 0.0225, 0]}>
        <BrushedAluminum />
      </RoundedBox>
      {/* seam */}
      <mesh position={[0, 0.047, 0]}>
        <boxGeometry args={[1.27, 0.004, 0.89]} />
        <meshStandardMaterial color="#141210" roughness={0.8} metalness={0.2} />
      </mesh>
      {/* closed lid */}
      <RoundedBox args={[1.28, 0.022, 0.9]} radius={0.011} smoothness={4} castShadow receiveShadow position={[0, 0.062, 0]}>
        <BrushedAluminum tint="#d6cfc4" />
      </RoundedBox>
      {/* etched logo — rotated 180° so it reads upside-down from the seat (correct);
          mirror-filled so it glints as the candle highlight moves */}
      <mesh position={[0, 0.0735, 0.02]} rotation={[-Math.PI / 2, 0, Math.PI]}>
        <planeGeometry args={[0.17, 0.2]} />
        <meshStandardMaterial
          alphaMap={logo}
          transparent
          color="#33333a"
          metalness={1}
          roughness={0.05}
          polygonOffset
          polygonOffsetFactor={-1}
        />
      </mesh>
      {/* rubber feet hint */}
      {([[-0.56, -0.38], [0.56, -0.38], [-0.56, 0.38], [0.56, 0.38]] as const).map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 0.004, z]}>
          <cylinderGeometry args={[0.02, 0.02, 0.008, 12]} />
          <meshStandardMaterial color="#1a1815" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

/* ---------- candle: wax + brass dish + wick ---------- */

export function Candle() {
  return (
    <group>
      <mesh castShadow receiveShadow position={[0, 0.01, 0]}>
        <cylinderGeometry args={[0.16, 0.18, 0.02, 32]} />
        <meshStandardMaterial color="#8a6a3a" metalness={1} roughness={0.32} />
      </mesh>
      <mesh castShadow receiveShadow position={[0, 0.245, 0]}>
        <cylinderGeometry args={[0.105, 0.115, 0.45, 32]} />
        <WaxMaterial />
      </mesh>
      {/* melted rim */}
      <mesh position={[0, 0.472, 0]}>
        <torusGeometry args={[0.1, 0.012, 10, 32]} />
        <WaxMaterial />
      </mesh>
      <mesh position={[0, 0.485, 0]}>
        <cylinderGeometry args={[0.004, 0.005, 0.035, 8]} />
        <meshStandardMaterial color="#241a12" roughness={1} />
      </mesh>
    </group>
  );
}

/* ---------- closed composition notebook ---------- */

export function Notebook() {
  return (
    <group>
      {/* page block: only the fore-edge peeks out below the cover */}
      <mesh castShadow receiveShadow position={[0.01, 0.032, 0]}>
        <boxGeometry args={[0.67, 0.05, 0.9]} />
        <PaperMaterial tint="#e7dcc2" repeat={[2, 0.4]} />
      </mesh>
      {/* covers — matte so they don't mirror the environment */}
      <RoundedBox args={[0.7, 0.014, 0.96]} radius={0.007} smoothness={4} castShadow receiveShadow position={[0, 0.062, 0]}>
        <meshStandardMaterial color="#332a20" roughness={0.85} envMapIntensity={0.35} />
      </RoundedBox>
      <RoundedBox args={[0.7, 0.014, 0.96]} radius={0.007} smoothness={4} castShadow receiveShadow position={[0, 0.007, 0]}>
        <meshStandardMaterial color="#2a211a" roughness={0.85} envMapIntensity={0.35} />
      </RoundedBox>
      {/* spine */}
      <mesh castShadow position={[-0.345, 0.036, 0]}>
        <boxGeometry args={[0.018, 0.068, 0.96]} />
        <meshStandardMaterial color="#171310" roughness={0.85} envMapIntensity={0.3} />
      </mesh>
      {/* elastic strap wrapped over the top cover */}
      <mesh position={[0.2, 0.037, 0]}>
        <boxGeometry args={[0.022, 0.072, 0.962]} />
        <meshStandardMaterial color="#221b15" roughness={0.9} envMapIntensity={0.3} />
      </mesh>
    </group>
  );
}

/* ---------- manila folder (Work & Ventures) ---------- */

export function Folder() {
  const label = useMemo(
    () => handwritingTexture(["Work"], { bg: "#d8b878", ink: "#4a3320", width: 384, height: 160, fontFrac: 0.4 }),
    [],
  );
  const manila = "#c9a463";
  return (
    <group>
      {/* back cover */}
      <RoundedBox args={[1.08, 0.01, 0.8]} radius={0.008} smoothness={3} castShadow receiveShadow position={[0, 0.006, 0]}>
        <PaperMaterial tint={manila} roughness={0.92} />
      </RoundedBox>
      {/* nested sheets — larger in z so a clean white lip protrudes at the near edge */}
      <mesh castShadow receiveShadow position={[0.01, 0.014, 0.02]}>
        <boxGeometry args={[1.02, 0.006, 0.86]} />
        <PaperMaterial tint="#f0e8d4" />
      </mesh>
      <mesh position={[0.03, 0.018, 0.03]}>
        <boxGeometry args={[1.0, 0.004, 0.84]} />
        <PaperMaterial tint="#f6efdd" />
      </mesh>
      {/* top cover (closed), a hair smaller so the sheet lip shows all round */}
      <RoundedBox args={[1.06, 0.011, 0.78]} radius={0.01} smoothness={3} castShadow receiveShadow position={[0, 0.026, 0]}>
        <PaperMaterial tint={manila} roughness={0.92} />
      </RoundedBox>
      {/* thin shadow gap where the cover meets the front sheet-lip → reads as depth */}
      <mesh position={[0, 0.02, 0.41]}>
        <boxGeometry args={[1.02, 0.01, 0.02]} />
        <meshStandardMaterial color="#3a2a18" roughness={1} />
      </mesh>
      {/* folded spine along the back edge — what makes it a folder, not a card */}
      <mesh castShadow position={[0, 0.02, -0.39]}>
        <boxGeometry args={[1.06, 0.03, 0.03]} />
        <PaperMaterial tint="#bd965a" roughness={0.92} />
      </mesh>
      {/* cut tab on the back edge with a legible label */}
      <RoundedBox args={[0.36, 0.011, 0.09]} radius={0.01} smoothness={2} castShadow position={[-0.28, 0.026, -0.43]}>
        <PaperMaterial tint={manila} roughness={0.92} />
      </RoundedBox>
      <mesh position={[-0.28, 0.0325, -0.43]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.3, 0.075]} />
        <meshStandardMaterial map={label} transparent roughness={0.95} polygonOffset polygonOffsetFactor={-1} />
      </mesh>
    </group>
  );
}

/* ---------- a tidy weighted stack of notes (About Me) ---------- */

export function Papers() {
  const notes = useMemo(() => ruledNotesTexture(), []);
  return (
    <group>
      {/* a small neat stack — real thickness, sheets barely offset */}
      {[0, 1, 2].map((i) => (
        <RoundedBox
          key={i}
          args={[0.66, 0.006, 0.9]}
          radius={0.004}
          smoothness={2}
          castShadow
          receiveShadow
          position={[i * 0.005, 0.003 + i * 0.006, i * 0.004]}
          rotation={[0, (i - 1) * 0.012, 0]}
        >
          <PaperMaterial tint="#e7ddc6" roughness={0.98} />
        </RoundedBox>
      ))}
      {/* top sheet, its far edge lifting in a gentle curl that catches a shadow */}
      <mesh castShadow receiveShadow position={[0.014, 0.026, 0.01]} rotation={[-Math.PI / 2 + 0.09, 0.015, 0]}>
        <planeGeometry args={[0.64, 0.88]} />
        <PaperMaterial tint="#efe7d5" roughness={0.98} />
      </mesh>
      {/* faint handwriting on the top sheet */}
      <mesh position={[0.014, 0.03, 0.01]} rotation={[-Math.PI / 2 + 0.09, 0.015, 0]}>
        <planeGeometry args={[0.6, 0.82]} />
        <meshStandardMaterial map={notes} transparent roughness={1} polygonOffset polygonOffsetFactor={-1} />
      </mesh>
      {/* silver paperclip on the top edge */}
      <group position={[-0.13, 0.04, -0.33]} rotation={[0, 0.15, 0]}>
        {[0.03, 0.019].map((r, k) => (
          <mesh key={k} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1.7, 1]} position={[0, 0, k * 0.006]}>
            <torusGeometry args={[r, 0.004, 8, 24]} />
            <meshStandardMaterial color="#c8ccd2" metalness={0.95} roughness={0.28} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/* ---------- propped ethos card: "Actions > words" ---------- */

export function EthosCard() {
  const tex = useMemo(
    () =>
      handwritingTexture(["Actions", "> words"], {
        bg: "#efe5cd",
        ink: "#2e241d",
        width: 512,
        height: 320,
        fontFrac: 0.24,
      }),
    [],
  );
  return (
    <group>
      {/* card face, leaning back like a tent card */}
      <mesh castShadow position={[0, 0.16, 0]} rotation={[-0.18, 0, 0.015]}>
        <planeGeometry args={[0.52, 0.33]} />
        <meshStandardMaterial map={tex} roughness={0.92} metalness={0} side={THREE.DoubleSide} />
      </mesh>
      {/* folded back panel that props it up */}
      <mesh castShadow position={[0, 0.155, -0.09]} rotation={[0.62, 0, 0.015]}>
        <planeGeometry args={[0.52, 0.34]} />
        <meshStandardMaterial color="#e2d6ba" roughness={0.95} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

/* ---------- framed photo, standing on a back stand ---------- */

/** A small walnut frame with a cream mat, leaning back on its easel stand.
 *  Photos read too dark under a single warm point light, so the print gets a
 *  faint emissive copy of itself: still shaded by the candle (it sits in the
 *  light pool), but legible. Origin is the frame's foot on the desk. */
export function PhotoFrame({ src, lit, aspect = 0.75 }: { src: string; lit: boolean; aspect?: number }) {
  const tex = useLoader(THREE.TextureLoader, src);
  // the print's self-light rises with the candle, so the dark desk stays dark
  const print = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(() => {
    const m = print.current;
    if (m) m.emissiveIntensity = THREE.MathUtils.lerp(m.emissiveIntensity, lit ? 0.16 : 0, 0.035);
  });
  useMemo(() => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
  }, [tex]);
  const ph = 0.46; // photo height
  const pw = ph * aspect;
  const mat = 0.035; // cream mat border
  const rail = 0.03; // frame moulding width
  const ow = pw + 2 * (mat + rail);
  const oh = ph + 2 * (mat + rail);
  const lean = -0.3; // tilt back toward the high camera, like a real easel frame
  const cl = Math.cos(lean);
  const sl = Math.sin(lean);

  // Easel strut: hinged on the frame's back ~60% up, foot on the desk behind.
  // Solved in world space so it can never pass through the print.
  const s = oh * 0.6;
  const back = 0.022; // just behind the 0.02-deep back board
  const ay = s * cl + back * sl; // back normal of a frame leaned by `lean` is (0, sin, -cos)
  const az = s * sl - back * cl;
  const fz = az - 0.17; // foot, on the desk
  const strutLen = Math.hypot(ay, az - fz);
  const strutTilt = Math.atan2(az - fz, ay);

  // moulding rails stand proud of the recessed mat + print (no coplanar faces,
  // so no z-fighting or shadow acne bleeding the wood through the photo)
  const rails: [number, number, number, number][] = [
    [0, oh / 2 - rail / 2, ow, rail],
    [0, -oh / 2 + rail / 2, ow, rail],
    [-ow / 2 + rail / 2, 0, rail, oh - 2 * rail],
    [ow / 2 - rail / 2, 0, rail, oh - 2 * rail],
  ];
  const walnut = <meshPhysicalMaterial color="#3b2416" roughness={0.5} clearcoat={0.35} clearcoatRoughness={0.4} envMapIntensity={0.25} />;

  return (
    <group>
      <group position={[0, (oh / 2) * cl, (oh / 2) * sl]} rotation={[lean, 0, 0]}>
        {/* back board: front face at z = 0 */}
        <mesh castShadow position={[0, 0, -0.01]}>
          <boxGeometry args={[ow, oh, 0.02]} />
          <meshStandardMaterial color="#2c1b10" roughness={0.8} />
        </mesh>
        {rails.map(([x, y, w, h], i) => (
          <mesh key={i} castShadow position={[x, y, 0.009]}>
            <boxGeometry args={[w, h, 0.018]} />
            {walnut}
          </mesh>
        ))}
        {/* mat + print sit in the recess; they don't receive shadows, since the
            grazing candle light only produced acne on these thin layers */}
        <mesh position={[0, 0, 0.003]}>
          <planeGeometry args={[pw + 2 * mat, ph + 2 * mat]} />
          <meshStandardMaterial color="#eee4cf" roughness={0.95} />
        </mesh>
        <mesh position={[0, 0, 0.005]}>
          <planeGeometry args={[pw, ph]} />
          <meshStandardMaterial
            ref={print}
            map={tex}
            emissiveMap={tex}
            emissive="#ffffff"
            emissiveIntensity={0}
            roughness={0.55}
            metalness={0}
          />
        </mesh>
      </group>
      {/* easel strut, from the back of the frame down to the desk */}
      <mesh castShadow position={[0, ay / 2, (az + fz) / 2]} rotation={[strutTilt, 0, 0]}>
        <boxGeometry args={[0.05, strutLen, 0.012]} />
        <meshStandardMaterial color="#2c1b10" roughness={0.7} />
      </mesh>
    </group>
  );
}

/* ---------- ambiance: books + pens ---------- */

/** A single worn hardcover: cover texture on top, page block, creased spine. */
function Book({
  size,
  color,
  cover,
}: {
  size: [number, number, number]; // w(spine→fore-edge), h, d
  color: string;
  cover: THREE.Texture;
}) {
  const [w, h, d] = size;
  return (
    <group>
      <RoundedBox args={[w, h, d]} radius={0.008} castShadow receiveShadow position={[0, h / 2, 0]}>
        <meshStandardMaterial color={color} roughness={0.72} />
      </RoundedBox>
      {/* page block showing at the fore-edge and ends */}
      <mesh position={[0.012, h / 2, 0]}>
        <boxGeometry args={[w - 0.035, h - 0.024, d - 0.02]} />
        <PaperMaterial tint="#e3d8ba" repeat={[2, 0.3]} />
      </mesh>
      {/* titled top board — title reads left-to-right (normal orientation) */}
      <mesh position={[0, h + 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w * 0.98, d * 0.98]} />
        <meshStandardMaterial map={cover} roughness={0.68} polygonOffset polygonOffsetFactor={-1} />
      </mesh>
    </group>
  );
}

/** The only easter egg: Self-Reliance and Meditations, genuinely used. */
export function Books() {
  const selfReliance = useMemo(
    () => bookCoverTexture("Self-Reliance", "R. W. Emerson", { bg: "#5c4a33" }),
    [],
  );
  const meditations = useMemo(
    () => bookCoverTexture("Meditations", "Marcus Aurelius", { bg: "#6e392c" }),
    [],
  );
  return (
    <group>
      {/* two portrait hardcovers (taller than wide — normal book shape), one
          resting on the other, offset so both titles read */}
      <group position={[0, 0, 0]} rotation={[0, 0.05, 0]}>
        <Book size={[0.52, 0.075, 0.74]} color="#4e3d29" cover={selfReliance} />
      </group>
      <group position={[0.06, 0.078, 0.4]} rotation={[0, -0.04, 0]}>
        <Book size={[0.48, 0.062, 0.68]} color="#5e2f24" cover={meditations} />
      </group>
    </group>
  );
}

function Pen({ body, tip, metal = false }: { body: string; tip: string; metal?: boolean }) {
  return (
    <group>
      {/* barrel */}
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[0.014, 0.014, 0.42, 16]} />
        <meshStandardMaterial color={body} roughness={metal ? 0.3 : 0.42} metalness={metal ? 0.85 : 0.15} />
      </mesh>
      {/* tapered nose cone */}
      <mesh castShadow position={[0, -0.235, 0]}>
        <cylinderGeometry args={[0.013, 0.004, 0.05, 16]} />
        <meshStandardMaterial color="#8f8072" roughness={0.3} metalness={0.9} />
      </mesh>
      {/* tip */}
      <mesh position={[0, -0.264, 0]}>
        <cylinderGeometry args={[0.0035, 0.0015, 0.012, 8]} />
        <meshStandardMaterial color={tip} roughness={0.25} metalness={0.8} />
      </mesh>
      {/* end cap */}
      <mesh castShadow position={[0, 0.214, 0]}>
        <sphereGeometry args={[0.014, 12, 8]} />
        <meshStandardMaterial color={body} roughness={0.4} metalness={metal ? 0.85 : 0.15} />
      </mesh>
      {/* clip */}
      <mesh castShadow position={[0.015, 0.16, 0]}>
        <boxGeometry args={[0.005, 0.09, 0.008]} />
        <meshStandardMaterial color="#a5947e" roughness={0.28} metalness={0.95} />
      </mesh>
    </group>
  );
}

export function Pens() {
  // two pens and a pencil, laid at easy angles — resting flat on the desk
  return (
    <group>
      <group position={[0, 0.015, 0]} rotation={[Math.PI / 2, 0, Math.PI / 2.3]}>
        <Pen body="#26201b" tip="#3b3b3d" />
      </group>
      <group position={[0.05, 0.015, 0.07]} rotation={[Math.PI / 2, 0, Math.PI / 2.12]}>
        <Pen body="#8d7f6d" tip="#2a2a2c" metal />
      </group>
      {/* pencil: hex-ish barrel, wood cone, graphite tip */}
      <group position={[-0.04, 0.014, 0.14]} rotation={[Math.PI / 2, 0, Math.PI / 2.5]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.012, 0.012, 0.4, 6]} />
          <meshStandardMaterial color="#c9a86a" roughness={0.6} metalness={0} />
        </mesh>
        <mesh castShadow position={[0, -0.225, 0]}>
          <cylinderGeometry args={[0.011, 0.002, 0.05, 12]} />
          <meshStandardMaterial color="#e0cfa8" roughness={0.8} />
        </mesh>
        <mesh position={[0, -0.253, 0]}>
          <cylinderGeometry args={[0.002, 0.0005, 0.01, 8]} />
          <meshStandardMaterial color="#2b2b2e" roughness={0.4} />
        </mesh>
      </group>
    </group>
  );
}
