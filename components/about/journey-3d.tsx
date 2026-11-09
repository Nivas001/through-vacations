"use client";
/* eslint-disable react-hooks/immutability -- three.js objects (camera, vectors, geometry, materials) are mutated every frame inside useFrame by design. */
import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { RoundedBox, useTexture } from "@react-three/drei";
import * as THREE from "three";
import type { MotionValue } from "motion/react";

/*
 * The About page journey as a 3D diorama. An empty island plot builds itself, step by step, as the
 * visitor scrolls: phone, postcards, chat, itinerary, then the land, road, car, hotel (floor by floor),
 * meals, sights, our office's signal, and the flight home. Everything is a pure function of `x`
 * (scroll position in steps, 0..11), so scrolling back plays it in reverse.
 */

const COL = {
  brand: "#1e4be6", sun: "#ffd23f", plot: "#efe2c2", grass: "#8fd18a", grassDeep: "#5fb06f", dirt: "#c79a62", dirtDeep: "#a87b48",
  water: "#4cc3dd", sea: "#2a9fca", road: "#3b4152", white: "#ffffff", ink: "#1b1f33", roof: "#e2574c", wood: "#8a5a34",
  tea: "#3f9b5b", cream: "#fff4dc", glass: "#bfe6f5", coral: "#ff8a5b",
};

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (k: number) => k * k * (3 - 2 * k);
const backOut = (k: number) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); };
const prog = (x: number, a: number, d = 0.4) => clamp((x - a) / d);
const tiny = 0.0001;

/** Projects a world point to pixels in the canvas. */
function toPx(v: THREE.Vector3, camera: THREE.Camera, w: number, h: number) {
  const p = v.clone().project(camera);
  return { x: ((p.x + 1) / 2) * w, y: ((1 - p.y) / 2) * h, behind: p.z > 1 };
}

/* ------------------------------------------------------------------ */
/* Layout of the island                                                */
/* ------------------------------------------------------------------ */

const PHONE = new THREE.Vector3(0, 2.3, 1.6);
const ROUTE = new THREE.CatmullRomCurve3(
  [[5.4, 3.9], [2.8, 4.7], [-0.6, 4.3], [-3.4, 2.7], [-4.3, 0.4], [-3.2, -2.1], [-0.7, -3.8], [2.2, -4.7], [4.6, -3.2], [5.6, -0.7], [5.2, 1.9]].map(([px, pz]) => new THREE.Vector3(px, 0.07, pz)),
  false, "catmullrom", 0.5,
);
const HOTEL = new THREE.Vector3(-5.6, 0, -0.6);
const LAKE = new THREE.Vector3(1.9, 0, -2.1);
const TEA = new THREE.Vector3(-1.6, 0, -5.5);
const LIGHTHOUSE = new THREE.Vector3(6.3, 0, -1.9);
const OFFICE = new THREE.Vector3(-2.3, 0, 6.0);
const RUNWAY = new THREE.Vector3(5.9, 0.06, 4.6);
/** Where each day of the plan lands: along the road. */
const DAY_STOPS = [0.02, 0.3, 0.5, 0.72, 0.98].map((k) => ROUTE.getPointAt(k));

/* ------------------------------------------------------------------ */
/* Camera: one shot per step, eased between                            */
/* ------------------------------------------------------------------ */

type Shot = { p: [number, number, number]; t: [number, number, number] };
const SHOTS: Shot[] = [
  { p: [1.0, 3.6, 11.6], t: [0, 2.0, 1.6] },
  { p: [-3.6, 4.4, 11.4], t: [0, 2.1, 1.6] },
  { p: [3.4, 4.0, 11.2], t: [0.3, 2.0, 1.6] },
  { p: [0.3, 3.4, 10.8], t: [0.4, 2.2, 1.6] },
  { p: [-4.5, 6.5, 10.5], t: [0, 1.2, 0.8] },
  { p: [13, 13.5, 14.5], t: [0, 0, 0] },
  { p: [-0.6, 7.2, 9.4], t: [-5.6, 1.4, -0.6] },
  { p: [-9.6, 4.8, 6.6], t: [-4.25, 0.7, 0.85] },
  { p: [10.5, 8, 4.5], t: [2.2, 0.8, -3.2] },
  { p: [1, 21, 15], t: [0, 0, 0.5] },
  { p: [16, 10, 17], t: [3, 2.5, 2] },
];

function CameraRig({ x }: { x: MotionValue<number> }) {
  const { camera, size } = useThree();
  const pos = useMemo(() => new THREE.Vector3(), []);
  const tgt = useMemo(() => new THREE.Vector3(), []);
  const a = useMemo(() => new THREE.Vector3(), []);
  const b = useMemo(() => new THREE.Vector3(), []);
  const aspect = size.width / Math.max(1, size.height);
  // On wide screens the words sit on the left, so the scene is framed a little to the right.
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    if (aspect > 1.15) cam.setViewOffset(size.width, size.height, -size.width * 0.14, 0, size.width, size.height);
    // On phones the words sit along the bottom, so the scene is lifted above them.
    else cam.setViewOffset(size.width, size.height, 0, size.height * 0.17, size.width, size.height);
    cam.updateProjectionMatrix();
  }, [aspect, camera, size.width, size.height]);
  useFrame(({ clock }) => {
    const v = clamp(x.get() - 0.5, 0, SHOTS.length - 1);
    const i = Math.min(SHOTS.length - 2, Math.floor(v));
    const f = ease(clamp(v - i));
    pos.lerpVectors(a.set(...SHOTS[i].p), b.set(...SHOTS[i + 1].p), f);
    tgt.lerpVectors(a.set(...SHOTS[i].t), b.set(...SHOTS[i + 1].t), f);
    // Pull back on narrow screens so the whole island still fits.
    const pull = aspect < 0.8 ? 1.75 : aspect < 1.15 ? 1.3 : 1;
    pos.sub(tgt).multiplyScalar(pull).add(tgt);
    const t = clock.elapsedTime;
    pos.x += Math.sin(t * 0.25) * 0.25;
    pos.y += Math.sin(t * 0.33) * 0.12;
    camera.position.copy(pos);
    camera.lookAt(tgt);
  });
  return null;
}

/* ------------------------------------------------------------------ */
/* Building blocks                                                     */
/* ------------------------------------------------------------------ */

/** Pops its children in (scale with overshoot) between `at` and `at + dur`; optionally out again. */
function Pop({ x, at, dur = 0.35, out, children, ...rest }: { x: MotionValue<number>; at: number; dur?: number; out?: number; children: React.ReactNode } & React.ComponentProps<"group">) {
  const g = useRef<THREE.Group>(null!);
  useFrame(() => {
    const v = x.get();
    let k = backOut(prog(v, at, dur));
    if (out !== undefined) k *= 1 - ease(prog(v, out, 0.3));
    g.current.visible = k > 0.001;
    g.current.scale.setScalar(Math.max(tiny, k));
  });
  return <group ref={g} {...rest}>{children}</group>;
}

/** Drops its children from the sky with a little bounce. */
function Drop({ x, at, dur = 0.35, height = 6, children, position = [0, 0, 0], ...rest }: { x: MotionValue<number>; at: number; dur?: number; height?: number; position?: [number, number, number]; children: React.ReactNode } & Omit<React.ComponentProps<"group">, "position">) {
  const g = useRef<THREE.Group>(null!);
  useFrame(() => {
    const k = prog(x.get(), at, dur);
    g.current.visible = k > 0;
    const fall = k < 0.75 ? 1 - (k / 0.75) ** 2 : -Math.sin(((k - 0.75) / 0.25) * Math.PI) * 0.06;
    g.current.position.set(position[0], position[1] + fall * height, position[2]);
  });
  return <group ref={g} position={position} {...rest}>{children}</group>;
}

function Mat({ color, rough = 0.8, emissive }: { color: string; rough?: number; emissive?: string }) {
  return <meshStandardMaterial color={color} roughness={rough} metalness={0} flatShading emissive={emissive ?? "#000"} emissiveIntensity={emissive ? 0.6 : 0} />;
}

function Palm({ position, s = 1 }: { position: [number, number, number]; s?: number }) {
  return (
    <group position={position} scale={s}>
      <mesh position={[0.08, 0.7, 0]} rotation={[0, 0, -0.12]} castShadow><cylinderGeometry args={[0.06, 0.1, 1.4, 6]} /><Mat color={COL.wood} /></mesh>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <group key={i} position={[0.17, 1.42, 0]} rotation={[0, (i / 6) * Math.PI * 2, 0]}>
          <mesh position={[0.42, -0.1, 0]} rotation={[0, 0, -Math.PI / 2 - 0.4]} scale={[1, 1, 0.3]} castShadow>
            <coneGeometry args={[0.2, 0.95, 5]} /><Mat color={i % 2 ? COL.grassDeep : COL.tea} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Pin({ color = COL.sun }: { color?: string }) {
  return (
    <group>
      <mesh position={[0, 0.55, 0]} rotation={[Math.PI, 0, 0]} castShadow><coneGeometry args={[0.16, 0.5, 12]} /><Mat color={color} rough={0.4} /></mesh>
      <mesh position={[0, 0.9, 0]} castShadow><sphereGeometry args={[0.22, 16, 12]} /><Mat color={color} rough={0.4} /></mesh>
      <mesh position={[0, 0.9, 0.19]}><sphereGeometry args={[0.08, 10, 8]} /><Mat color={COL.white} /></mesh>
    </group>
  );
}

const heartShape = (() => {
  const s = new THREE.Shape();
  s.moveTo(0, -0.35);
  s.bezierCurveTo(-0.55, 0.05, -0.35, 0.45, 0, 0.18);
  s.bezierCurveTo(0.35, 0.45, 0.55, 0.05, 0, -0.35);
  return s;
})();

/* ------------------------------------------------------------------ */
/* The island                                                          */
/* ------------------------------------------------------------------ */

function Island({ x }: { x: MotionValue<number> }) {
  const top = useRef<THREE.MeshStandardMaterial>(null!);
  const plot = useMemo(() => new THREE.Color(COL.plot), []);
  const grass = useMemo(() => new THREE.Color(COL.grass), []);
  const grid = useRef<THREE.Group>(null!);
  useFrame(() => {
    const k = ease(prog(x.get(), 4.7, 0.8));
    top.current.color.lerpColors(plot, grass, k);
    grid.current.visible = k < 0.98;
    grid.current.scale.setScalar(1 - k * 0.02);
  });
  return (
    <group>
      <mesh position={[0, -0.75, 0]} receiveShadow><cylinderGeometry args={[7.6, 6.6, 1.4, 48]} /><Mat color={COL.dirt} /></mesh>
      <mesh position={[0, -1.7, 0]}><cylinderGeometry args={[6.6, 4.2, 0.6, 48]} /><Mat color={COL.dirtDeep} /></mesh>
      <mesh position={[0, 0, 0]} receiveShadow><cylinderGeometry args={[7.62, 7.62, 0.12, 48]} /><meshStandardMaterial ref={top} color={COL.plot} roughness={0.95} flatShading /></mesh>
      {/* survey grid on the empty plot, like a site before building starts */}
      <group ref={grid} position={[0, 0.065, 0]}>
        <gridHelper args={[13, 13, "#d8c49a", "#e3d2ab"]} />
      </group>
      {/* sea all around */}
      <mesh position={[0, -0.95, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[60, 64]} /><meshStandardMaterial color={COL.sea} roughness={0.35} metalness={0.05} /></mesh>
    </group>
  );
}

function Terrain({ x }: { x: MotionValue<number> }) {
  const hills: [number, number, number, number][] = [[-4.4, -3.6, 1.5, 1.7], [-5.6, -2.0, 1.1, 1.3], [-3.0, -4.9, 1.0, 1.1], [3.8, 5.6, 0.9, 0.9]];
  const palms: [number, number, number][] = [[-6.6, 2.5, 1], [-6.2, 4.0, 0.85], [-4.6, 5.6, 0.9], [0.6, 6.8, 1], [3.2, 6.6, 0.8], [6.8, 1.2, 1], [6.9, -0.2, 0.8], [4.8, -5.4, 0.9], [0.4, -6.6, 1], [-6.9, -0.8, 0.8]];
  return (
    <group>
      {hills.map(([hx, hz, r, h], i) => (
        <Pop key={i} x={x} at={4.85 + i * 0.07} position={[hx, 0, hz]}>
          <mesh position={[0, h / 2, 0]} castShadow receiveShadow><coneGeometry args={[r, h, 6]} /><Mat color={i % 2 ? COL.grassDeep : COL.tea} /></mesh>
        </Pop>
      ))}
      <Pop x={x} at={4.95} position={[LAKE.x, 0.07, LAKE.z]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[1.45, 28]} /><meshStandardMaterial color={COL.water} roughness={0.25} /></mesh>
      </Pop>
      {palms.map(([px, pz, s], i) => (
        <Pop key={i} x={x} at={5.0 + i * 0.04} position={[px, 0, pz]}><Palm position={[0, 0, 0]} s={s} /></Pop>
      ))}
    </group>
  );
}

function Road({ x }: { x: MotionValue<number> }) {
  const geo = useMemo(() => new THREE.TubeGeometry(ROUTE, 220, 0.2, 6, false), []);
  const total = geo.index ? geo.index.count : 0;
  useFrame(() => {
    const k = ease(prog(x.get(), 5.05, 0.7));
    geo.setDrawRange(0, Math.floor((total * k) / 6) * 6);
  });
  return <mesh geometry={geo} scale={[1, 0.35, 1]} receiveShadow><Mat color={COL.road} rough={0.9} /></mesh>;
}

/* ------------------------------------------------------------------ */
/* Steps 1-5: phone, postcards, chat, itinerary                        */
/* ------------------------------------------------------------------ */

const SCREEN_W = 240, SCREEN_H = 496;
const corner = (cx: number, cy: number) => new THREE.Vector3(cx * 0.79, cy * 1.64, 0.09);

function Phone({ x, screenEl }: { x: MotionValue<number>; screenEl: React.RefObject<HTMLDivElement | null> }) {
  const g = useRef<THREE.Group>(null!);
  useFrame(({ clock, camera, size }) => {
    const v = x.get();
    const rise = ease(prog(v, 0, 0.45));
    const leave = ease(prog(v, 4.65, 0.5));
    const t = clock.elapsedTime;
    g.current.position.set(PHONE.x, PHONE.y - (1 - rise) * 3 + Math.sin(t * 1.4) * 0.05 + leave * 2.5, PHONE.z);
    g.current.rotation.set(-leave * 0.6, (1 - rise) * Math.PI * 1.5 + Math.sin(t * 0.6) * 0.06 + (v > 1 && v < 3 ? Math.sin((v - 1) * Math.PI) * 0.18 : 0), leave * 0.5);
    const s = Math.max(tiny, rise * (1 - leave));
    g.current.scale.setScalar(s);
    g.current.visible = s > 0.01;
    // Pin the real phone screen (DOM) onto the phone's face: an affine fit through three corners.
    const el = screenEl.current;
    if (el) {
      g.current.updateWorldMatrix(true, false);
      const m = g.current.matrixWorld;
      const tl = toPx(corner(-1, 1).applyMatrix4(m), camera, size.width, size.height);
      const tr = toPx(corner(1, 1).applyMatrix4(m), camera, size.width, size.height);
      const bl = toPx(corner(-1, -1).applyMatrix4(m), camera, size.width, size.height);
      const o = clamp((rise - 0.6) / 0.4) * (1 - clamp(leave * 2.5));
      el.style.opacity = String(g.current.visible && !tl.behind ? o : 0);
      el.style.transform = `matrix(${(tr.x - tl.x) / SCREEN_W}, ${(tr.y - tl.y) / SCREEN_W}, ${(bl.x - tl.x) / SCREEN_H}, ${(bl.y - tl.y) / SCREEN_H}, ${tl.x}, ${tl.y})`;
    }
  });
  return (
    <group ref={g}>
      <RoundedBox args={[1.72, 3.44, 0.16]} radius={0.16} smoothness={4} castShadow><meshStandardMaterial color="#111318" roughness={0.35} metalness={0.3} /></RoundedBox>
      <mesh position={[0, 0, 0.081]}><planeGeometry args={[1.58, 3.28]} /><meshBasicMaterial color="#f4f1ec" /></mesh>
    </group>
  );
}

function Hearts({ x }: { x: MotionValue<number> }) {
  const refs = useRef<THREE.Mesh[]>([]);
  useFrame(() => {
    const v = x.get();
    refs.current.forEach((m, i) => {
      if (!m) return;
      const k = prog(v, 0.35 + i * 0.07, 0.6);
      m.visible = k > 0 && k < 1;
      const a = (i / 6) * Math.PI * 2;
      m.position.set(PHONE.x + Math.cos(a) * (0.5 + k * 1.3), PHONE.y + 0.6 + k * 1.8, PHONE.z + 0.2 + Math.sin(a) * 0.3);
      m.scale.setScalar(Math.max(tiny, Math.sin(k * Math.PI) * 0.5));
      m.rotation.set(0, 0, Math.sin(k * 6 + i) * 0.4);
    });
  });
  return (
    <group>
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} ref={(m) => { if (m) refs.current[i] = m; }}>
          <extrudeGeometry args={[heartShape, { depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }]} />
          <meshStandardMaterial color="#ef4444" roughness={0.4} />
        </mesh>
      ))}
    </group>
  );
}

function Postcards({ x, images }: { x: MotionValue<number>; images: string[] }) {
  const tex = useTexture(images);
  tex.forEach((t) => { t.colorSpace = THREE.SRGBColorSpace; });
  const refs = useRef<THREE.Group[]>([]);
  useFrame(({ clock }) => {
    const v = x.get();
    const t = clock.elapsedTime;
    refs.current.forEach((g, i) => {
      if (!g) return;
      const out = ease(prog(v, 1.05 + i * 0.07, 0.45));
      const chosen = i === 0;
      const pick = ease(prog(v, 2.15, 0.45));
      const fall = ease(prog(v, 2.3 + i * 0.04, 0.5));
      const home = ease(prog(v, 2.75, 0.35));
      const a = (i / images.length) * Math.PI * 2 + t * 0.25;
      const ring = new THREE.Vector3(PHONE.x + Math.cos(a) * 2.7, PHONE.y + Math.sin(a * 2) * 0.6 + 0.3, PHONE.z - 0.9 + Math.sin(a) * 0.7);
      const p = new THREE.Vector3().lerpVectors(PHONE, ring, out);
      if (chosen) {
        p.lerp(new THREE.Vector3(PHONE.x + 1.9, PHONE.y + 0.3, PHONE.z + 0.4), pick);
        p.lerp(PHONE, home);
      } else {
        p.y -= fall * 6;
      }
      g.position.copy(p);
      g.rotation.set(chosen ? 0 : fall * 2, chosen ? -0.35 * pick : -a + Math.PI / 2, chosen ? 0 : fall * 1.5);
      const s = out * (chosen ? 1 + pick * 0.45 - home * 1.45 : 1 - fall);
      g.scale.setScalar(Math.max(tiny, s));
      g.visible = s > 0.01;
    });
  });
  return (
    <group>
      {images.map((_, i) => (
        <group key={i} ref={(g) => { if (g) refs.current[i] = g; }}>
          <mesh castShadow><boxGeometry args={[1.05, 1.32, 0.04]} /><meshStandardMaterial color={COL.white} roughness={0.7} /></mesh>
          <mesh position={[0, 0.1, 0.022]}><planeGeometry args={[0.92, 1.0]} /><meshBasicMaterial map={tex[i]} toneMapped={false} /></mesh>
          <mesh position={[0.3, -0.48, 0.023]}><planeGeometry args={[0.24, 0.12]} /><meshBasicMaterial color={i === 0 ? COL.sun : COL.brand} /></mesh>
        </group>
      ))}
    </group>
  );
}

function ChatBubbles({ x }: { x: MotionValue<number> }) {
  const bubbles = [
    { at: 3.1, me: true, w: 1.5, p: [1.9, 3.3, 2.0] },
    { at: 3.4, me: false, w: 1.3, p: [-1.8, 2.6, 2.2] },
    { at: 3.7, me: true, w: 1.6, p: [1.7, 1.6, 2.3] },
  ] as const;
  return (
    <group>
      {bubbles.map((b, i) => (
        <Pop key={i} x={x} at={b.at} dur={0.3} out={4.15} position={b.p as unknown as [number, number, number]}>
          <RoundedBox args={[b.w, 0.62, 0.16]} radius={0.2} smoothness={4} castShadow><Mat color={b.me ? "#DCF8C6" : COL.white} rough={0.5} /></RoundedBox>
          {[-0.25, 0, 0.25].map((dx) => <mesh key={dx} position={[dx, 0, 0.1]}><sphereGeometry args={[0.07, 10, 8]} /><Mat color="#7d8597" /></mesh>)}
          <mesh position={[b.me ? b.w / 2 - 0.15 : -b.w / 2 + 0.15, -0.36, 0]} rotation={[0, 0, b.me ? 0.6 : -0.6]}><coneGeometry args={[0.12, 0.3, 4]} /><Mat color={b.me ? "#DCF8C6" : COL.white} /></mesh>
        </Pop>
      ))}
    </group>
  );
}

function DayCards({ x }: { x: MotionValue<number> }) {
  const refs = useRef<THREE.Group[]>([]);
  useFrame(() => {
    const v = x.get();
    refs.current.forEach((g, i) => {
      if (!g) return;
      const k = ease(prog(v, 4.1 + i * 0.12, 0.6));
      const gone = ease(prog(v, 5.25, 0.35));
      const end = DAY_STOPS[i];
      const p = new THREE.Vector3().lerpVectors(PHONE, new THREE.Vector3(end.x, 0.3, end.z), k);
      p.y += Math.sin(k * Math.PI) * 2.2;
      g.position.copy(p);
      g.rotation.set(-Math.PI / 2 * k, k * 0.6, 0);
      const s = Math.max(tiny, clamp(k * 3) * (1 - gone));
      g.scale.setScalar(s);
      g.visible = k > 0 && s > 0.01;
    });
  });
  return (
    <group>
      {DAY_STOPS.map((_, i) => (
        <group key={i} ref={(g) => { if (g) refs.current[i] = g; }}>
          <RoundedBox args={[1.0, 0.62, 0.06]} radius={0.06} smoothness={3} castShadow><Mat color={COL.white} rough={0.6} /></RoundedBox>
          <mesh position={[-0.32, 0, 0.035]}><planeGeometry args={[0.26, 0.5]} /><meshBasicMaterial color={COL.brand} /></mesh>
          <mesh position={[0.15, 0.1, 0.035]}><planeGeometry args={[0.5, 0.07]} /><meshBasicMaterial color="#c5cbe0" /></mesh>
          <mesh position={[0.1, -0.06, 0.035]}><planeGeometry args={[0.4, 0.07]} /><meshBasicMaterial color="#c5cbe0" /></mesh>
          <mesh position={[-0.32, 0.12, 0.036]}><planeGeometry args={[0.12, 0.12]} /><meshBasicMaterial color={COL.sun} /></mesh>
        </group>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Steps 6-11: car, hotel, meals, sights, signal, flight               */
/* ------------------------------------------------------------------ */

function Car({ x }: { x: MotionValue<number> }) {
  const g = useRef<THREE.Group>(null!);
  const wheels = useRef<THREE.Mesh[]>([]);
  const look = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ clock }) => {
    const v = x.get();
    const appear = backOut(prog(v, 5.15, 0.3));
    const k = clamp((v - 5.3) / (9.75 - 5.3));
    const p = ROUTE.getPointAt(Math.min(0.999, k));
    look.copy(ROUTE.getPointAt(Math.min(1, k + 0.001)));
    g.current.position.set(p.x, 0.2 + Math.abs(Math.sin(clock.elapsedTime * 9)) * 0.02 * (k > 0 && k < 1 ? 1 : 0), p.z);
    g.current.lookAt(look.x, 0.2, look.z);
    g.current.scale.setScalar(Math.max(tiny, appear * 0.9));
    g.current.visible = appear > 0.01;
    wheels.current.forEach((w) => { if (w) w.rotation.x = k * 120; });
  });
  return (
    <group ref={g}>
      <group rotation={[0, Math.PI / 2, 0]}>
        <RoundedBox args={[1.0, 0.32, 0.52]} radius={0.08} smoothness={3} position={[0, 0.12, 0]} castShadow><Mat color={COL.brand} rough={0.4} /></RoundedBox>
        <RoundedBox args={[0.55, 0.28, 0.46]} radius={0.07} smoothness={3} position={[-0.08, 0.4, 0]} castShadow><Mat color={COL.white} rough={0.4} /></RoundedBox>
        <mesh position={[0.2, 0.4, 0]}><boxGeometry args={[0.02, 0.2, 0.4]} /><Mat color={COL.glass} rough={0.2} /></mesh>
        <mesh position={[0.52, 0.12, 0.16]}><boxGeometry args={[0.03, 0.07, 0.1]} /><Mat color={COL.sun} emissive={COL.sun} /></mesh>
        <mesh position={[0.52, 0.12, -0.16]}><boxGeometry args={[0.03, 0.07, 0.1]} /><Mat color={COL.sun} emissive={COL.sun} /></mesh>
        {[[0.3, 0.27], [0.3, -0.27], [-0.3, 0.27], [-0.3, -0.27]].map(([wx, wz], i) => (
          <mesh key={i} ref={(m) => { if (m) wheels.current[i] = m; }} position={[wx, -0.02, wz]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.13, 0.13, 0.1, 10]} /><Mat color={COL.ink} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** The hotel goes up one floor at a time while a little crane swings overhead. */
function Hotel({ x }: { x: MotionValue<number> }) {
  const FLOORS = 5, H = 0.55, START = 6.05, STEP = 0.13;
  const floors = useRef<THREE.Group[]>([]);
  const roof = useRef<THREE.Group>(null!);
  const crane = useRef<THREE.Group>(null!);
  const jib = useRef<THREE.Group>(null!);
  useFrame(({ clock }) => {
    const v = x.get();
    floors.current.forEach((f, i) => {
      if (!f) return;
      const k = prog(v, START + i * STEP, 0.22);
      f.visible = k > 0;
      const fall = k < 0.8 ? 1 - (k / 0.8) ** 2 : 0;
      f.position.y = i * H + H / 2 + fall * 3;
      f.scale.set(1, Math.max(tiny, 0.6 + 0.4 * ease(clamp(k * 1.4))), 1);
    });
    const r = prog(v, START + FLOORS * STEP, 0.25);
    roof.current.visible = r > 0;
    roof.current.position.y = FLOORS * H + (1 - ease(r)) * 3;
    const c = Math.min(backOut(prog(v, 5.85, 0.3)), 1 - ease(prog(v, 6.95, 0.3)));
    crane.current.visible = c > 0.01;
    crane.current.scale.setScalar(Math.max(tiny, c));
    jib.current.rotation.y = Math.sin(clock.elapsedTime * 0.8) * 0.9 + v * 1.4;
  });
  return (
    <group position={[HOTEL.x, 0.06, HOTEL.z]}>
      {Array.from({ length: FLOORS }, (_, i) => (
        <group key={i} ref={(g) => { if (g) floors.current[i] = g; }}>
          <mesh castShadow receiveShadow><boxGeometry args={[1.7, H, 1.3]} /><Mat color={i === 0 ? "#f6efe3" : COL.cream} /></mesh>
          {[-0.55, -0.18, 0.18, 0.55].map((wx) => (
            <mesh key={wx} position={[wx, 0.02, 0.66]}><boxGeometry args={[0.22, 0.24, 0.02]} /><Mat color={COL.glass} rough={0.2} emissive={i % 2 ? undefined : "#ffd98a"} /></mesh>
          ))}
          {[-0.4, 0, 0.4].map((wz) => (
            <mesh key={wz} position={[0.86, 0.02, wz]}><boxGeometry args={[0.02, 0.24, 0.22]} /><Mat color={COL.glass} rough={0.2} /></mesh>
          ))}
          <mesh position={[0, H / 2 - 0.02, 0.7]}><boxGeometry args={[1.76, 0.05, 0.12]} /><Mat color={COL.brand} /></mesh>
        </group>
      ))}
      <group ref={roof}>
        <mesh position={[0, 0.3, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[1.35, 0.6, 4]} /><Mat color={COL.roof} /></mesh>
        <mesh position={[0, 0.75, 0]}><boxGeometry args={[0.7, 0.24, 0.05]} /><Mat color={COL.sun} /></mesh>
      </group>
      {/* tower crane */}
      <group ref={crane} position={[1.5, 0, -0.9]}>
        <mesh position={[0, 2, 0]} castShadow><boxGeometry args={[0.14, 4, 0.14]} /><Mat color={COL.sun} /></mesh>
        <group ref={jib} position={[0, 4, 0]}>
          <mesh position={[-0.8, 0, 0]} castShadow><boxGeometry args={[2.8, 0.12, 0.12]} /><Mat color={COL.sun} /></mesh>
          <mesh position={[0.45, -0.15, 0]}><boxGeometry args={[0.35, 0.3, 0.3]} /><Mat color={COL.ink} /></mesh>
          <mesh position={[-1.9, -0.6, 0]}><cylinderGeometry args={[0.01, 0.01, 1.2, 4]} /><Mat color={COL.ink} /></mesh>
          <mesh position={[-1.9, -1.25, 0]}><boxGeometry args={[0.3, 0.12, 0.3]} /><Mat color={COL.brand} /></mesh>
        </group>
      </group>
    </group>
  );
}

function Houseboat({ x }: { x: MotionValue<number> }) {
  const g = useRef<THREE.Group>(null!);
  useFrame(({ clock }) => {
    const v = x.get();
    const k = ease(prog(v, 6.55, 0.6));
    const t = clock.elapsedTime;
    g.current.visible = k > 0;
    g.current.position.set(LAKE.x - 3 * (1 - k), 0.12 + Math.sin(t * 1.6) * 0.03, LAKE.z + 0.2);
    g.current.rotation.set(0, 0.3, Math.sin(t * 1.3) * 0.03);
    g.current.scale.setScalar(Math.max(tiny, clamp(k * 2)));
  });
  return (
    <group ref={g}>
      <mesh castShadow><boxGeometry args={[1.5, 0.18, 0.55]} /><Mat color={COL.wood} /></mesh>
      <mesh position={[0, 0.28, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.3, 0.3, 1.2, 10, 1, false, 0, Math.PI]} /><Mat color="#e9c27e" /></mesh>
      <mesh position={[0.68, 0.18, 0]}><boxGeometry args={[0.12, 0.12, 0.5]} /><Mat color={COL.wood} /></mesh>
    </group>
  );
}

function Table({ x, at, position }: { x: MotionValue<number>; at: number; position: [number, number, number] }) {
  const cloche = useRef<THREE.Group>(null!);
  const steam = useRef<THREE.Mesh[]>([]);
  useFrame(({ clock }) => {
    const v = x.get();
    const lift = ease(prog(v, at + 0.3, 0.35));
    cloche.current.position.set(lift * 0.25, 0.62 + lift * 0.55, 0);
    cloche.current.rotation.z = -lift * 0.7;
    const t = clock.elapsedTime;
    steam.current.forEach((m, i) => {
      if (!m) return;
      const k = (t * 0.5 + i / 4) % 1;
      m.visible = lift > 0.5 && v < 9.9;
      m.position.set(Math.sin(k * 6 + i) * 0.08, 0.62 + k * 0.9, 0);
      m.scale.setScalar(Math.max(tiny, Math.sin(k * Math.PI) * 0.12));
    });
  });
  return (
    <Pop x={x} at={at} dur={0.3} position={position}>
      <mesh position={[0, 0.25, 0]} castShadow><cylinderGeometry args={[0.05, 0.08, 0.5, 8]} /><Mat color={COL.wood} /></mesh>
      <mesh position={[0, 0.52, 0]} castShadow receiveShadow><cylinderGeometry args={[0.5, 0.5, 0.05, 20]} /><Mat color={COL.white} /></mesh>
      {[[-0.25, 0.1, COL.coral], [0.22, 0.18, COL.grassDeep], [0.05, -0.27, COL.sun]].map(([px, pz, c], i) => (
        <group key={i} position={[px as number, 0.56, pz as number]}>
          <mesh><cylinderGeometry args={[0.12, 0.12, 0.02, 14]} /><Mat color="#f2f2f2" /></mesh>
          <mesh position={[0, 0.04, 0]}><sphereGeometry args={[0.06, 8, 6]} /><Mat color={c as string} /></mesh>
        </group>
      ))}
      <mesh position={[0.32, 0.6, -0.15]}><cylinderGeometry args={[0.05, 0.04, 0.1, 10]} /><Mat color={COL.brand} /></mesh>
      <group ref={cloche}>
        <mesh castShadow><sphereGeometry args={[0.2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#d9dde6" metalness={0.6} roughness={0.25} /></mesh>
        <mesh position={[0, 0.21, 0]}><sphereGeometry args={[0.035, 8, 6]} /><meshStandardMaterial color="#d9dde6" metalness={0.6} roughness={0.25} /></mesh>
      </group>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} ref={(m) => { if (m) steam.current[i] = m; }}><sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial color={COL.white} transparent opacity={0.7} /></mesh>
      ))}
    </Pop>
  );
}

function TeaEstate({ x }: { x: MotionValue<number> }) {
  return (
    <group position={[TEA.x, 0.06, TEA.z]} rotation={[0, 0.3, 0]}>
      {Array.from({ length: 5 }, (_, r) => (
        <Pop key={r} x={x} at={8.05 + r * 0.06} dur={0.25} position={[0, 0, (r - 2) * 0.42]}>
          <mesh position={[0, 0.14, 0]} castShadow><capsuleGeometry args={[0.15, 1.6, 4, 8]} /><Mat color={r % 2 ? COL.tea : COL.grassDeep} /></mesh>
        </Pop>
      ))}
    </group>
  );
}

/** Fort Kochi lighthouse, built ring by ring, with a turning beam. */
function Lighthouse({ x }: { x: MotionValue<number> }) {
  const rings = useRef<THREE.Group[]>([]);
  const beam = useRef<THREE.Group>(null!);
  useFrame(({ clock }) => {
    const v = x.get();
    rings.current.forEach((g, i) => {
      if (!g) return;
      const k = prog(v, 8.15 + i * 0.07, 0.2);
      g.visible = k > 0;
      g.position.y = i * 0.45 + 0.225 + (1 - ease(k)) * 2.5;
    });
    const b = prog(v, 8.6, 0.2);
    beam.current.visible = b > 0;
    beam.current.rotation.y = clock.elapsedTime * 1.4;
  });
  return (
    <group position={[LIGHTHOUSE.x, 0.06, LIGHTHOUSE.z]}>
      {Array.from({ length: 5 }, (_, i) => (
        <group key={i} ref={(g) => { if (g) rings.current[i] = g; }}>
          <mesh castShadow><cylinderGeometry args={[0.42 - i * 0.05, 0.47 - i * 0.05, 0.45, 14]} /><Mat color={i % 2 ? COL.roof : COL.white} /></mesh>
        </group>
      ))}
      <group ref={beam} position={[0, 2.5, 0]}>
        <mesh><cylinderGeometry args={[0.24, 0.24, 0.3, 12]} /><Mat color={COL.sun} emissive={COL.sun} /></mesh>
        <mesh position={[1.4, 0, 0]} rotation={[0, 0, Math.PI / 2]}><coneGeometry args={[0.45, 2.6, 16, 1, true]} /><meshBasicMaterial color="#fff3b0" transparent opacity={0.35} side={THREE.DoubleSide} depthWrite={false} /></mesh>
        <mesh position={[0, 0.3, 0]}><coneGeometry args={[0.3, 0.35, 12]} /><Mat color={COL.ink} /></mesh>
      </group>
    </group>
  );
}

function SightPins({ x }: { x: MotionValue<number> }) {
  const spots: [THREE.Vector3, number][] = [[new THREE.Vector3(TEA.x + 0.9, 0.06, TEA.z + 1.0), 8.2], [new THREE.Vector3(LAKE.x, 0.06, LAKE.z - 1.2), 8.35], [new THREE.Vector3(LIGHTHOUSE.x - 0.9, 0.06, LIGHTHOUSE.z + 0.6), 8.5]];
  return (
    <group>
      {spots.map(([p, at], i) => (
        <Drop key={i} x={x} at={at} position={[p.x, p.y, p.z]}><Pin color={i === 1 ? COL.brand : COL.sun} /></Drop>
      ))}
    </group>
  );
}

/** Our office beams a signal to the car while it is out on the road. */
function OfficeSignal({ x, chatEl }: { x: MotionValue<number>; chatEl: React.RefObject<HTMLDivElement | null> }) {
  const rings = useRef<THREE.Mesh[]>([]);
  const dots = useRef<THREE.Mesh[]>([]);
  const curve = useMemo(() => new THREE.QuadraticBezierCurve3(new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()), []);
  useFrame(({ clock, camera, size }) => {
    const v = x.get();
    const on = prog(v, 9.05, 0.25) * (1 - prog(v, 9.95, 0.25));
    const t = clock.elapsedTime;
    rings.current.forEach((m, i) => {
      if (!m) return;
      const k = (t * 0.6 + i / 3) % 1;
      m.visible = on > 0.01;
      m.scale.setScalar(Math.max(tiny, 0.3 + k * 2.2));
      (m.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.7 * on;
    });
    const car = ROUTE.getPointAt(clamp((v - 5.3) / (9.75 - 5.3)) * 0.999);
    curve.v0.set(OFFICE.x, 2.9, OFFICE.z);
    curve.v2.set(car.x, 0.6, car.z);
    curve.v1.set((OFFICE.x + car.x) / 2, 5.5, (OFFICE.z + car.z) / 2);
    dots.current.forEach((m, i) => {
      if (!m) return;
      const k = (t * 0.7 + i / dots.current.length) % 1;
      m.visible = on > 0.01;
      m.position.copy(curve.getPoint(k));
      m.scale.setScalar(Math.max(tiny, 0.09 * on));
    });
    const el = chatEl.current;
    if (el) {
      const p = toPx(new THREE.Vector3(car.x, 1.4, car.z), camera, size.width, size.height);
      el.style.opacity = String(p.behind ? 0 : prog(v, 9.25, 0.25) * (1 - prog(v, 9.95, 0.2)));
      const px = clamp(p.x, 116, Math.max(116, size.width - 116));
      const py = Math.max(250, p.y);
      el.style.transform = `translate(${px}px, ${py}px) translate(-50%, -100%)`;
    }
  });
  return (
    <group>
      <Pop x={x} at={5.3} position={[OFFICE.x, 0.06, OFFICE.z]}>
        <mesh position={[0, 0.6, 0]} castShadow><boxGeometry args={[1.3, 1.2, 1.0]} /><Mat color={COL.brand} /></mesh>
        <mesh position={[0, 1.25, 0]} castShadow><boxGeometry args={[1.4, 0.1, 1.1]} /><Mat color={COL.white} /></mesh>
        <mesh position={[0, 0.7, 0.51]}><boxGeometry args={[0.8, 0.3, 0.02]} /><Mat color={COL.sun} /></mesh>
        <mesh position={[0.3, 2.0, 0]}><cylinderGeometry args={[0.03, 0.03, 1.4, 6]} /><Mat color={COL.ink} /></mesh>
        <mesh position={[0.3, 2.75, 0]}><sphereGeometry args={[0.1, 10, 8]} /><Mat color={COL.sun} emissive={COL.sun} /></mesh>
      </Pop>
      {[0, 1, 2].map((i) => (
        <mesh key={i} ref={(m) => { if (m) rings.current[i] = m; }} position={[OFFICE.x + 0.3, 2.75, OFFICE.z]} rotation={[-Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.5, 0.03, 6, 32]} /><meshBasicMaterial color={COL.sun} transparent opacity={0.6} />
        </mesh>
      ))}
      {Array.from({ length: 10 }, (_, i) => (
        <mesh key={i} ref={(m) => { if (m) dots.current[i] = m; }}><sphereGeometry args={[1, 8, 6]} /><meshBasicMaterial color={COL.sun} /></mesh>
      ))}
    </group>
  );
}

function Runway({ x }: { x: MotionValue<number> }) {
  return (
    <Pop x={x} at={4.95} position={[RUNWAY.x, RUNWAY.y, RUNWAY.z]} rotation={[0, -0.6, 0]}>
      <mesh receiveShadow><boxGeometry args={[1.0, 0.04, 3.6]} /><Mat color="#565d70" /></mesh>
      {[-1.2, -0.4, 0.4, 1.2].map((z) => <mesh key={z} position={[0, 0.03, z]}><boxGeometry args={[0.08, 0.01, 0.4]} /><Mat color={COL.white} /></mesh>)}
    </Pop>
  );
}

function Plane({ x }: { x: MotionValue<number> }) {
  const g = useRef<THREE.Group>(null!);
  const path = useMemo(() => new THREE.CatmullRomCurve3([
    new THREE.Vector3(RUNWAY.x - 0.9, 0.35, RUNWAY.z + 1.33),
    new THREE.Vector3(RUNWAY.x + 0.22, 0.35, RUNWAY.z - 0.33),
    new THREE.Vector3(RUNWAY.x + 1.0, 1.3, RUNWAY.z - 1.7),
    new THREE.Vector3(RUNWAY.x + 0.4, 3.4, RUNWAY.z - 4.5),
    new THREE.Vector3(2.4, 5.6, -3.4),
  ]), []);
  const look = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const v = x.get();
    const appear = backOut(prog(v, 9.6, 0.3));
    const k = ease(prog(v, 10.05, 0.93)) * 0.995;
    const p = path.getPointAt(k);
    look.copy(path.getPointAt(Math.min(1, k + 0.005)));
    g.current.position.copy(p);
    g.current.lookAt(look);
    g.current.scale.setScalar(Math.max(tiny, appear));
    g.current.visible = appear > 0.01;
  });
  return (
    <group ref={g}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><capsuleGeometry args={[0.2, 1.4, 6, 12]} /><Mat color={COL.white} rough={0.4} /></mesh>
      <mesh position={[0, 0, 0.1]} castShadow><boxGeometry args={[2.0, 0.05, 0.42]} /><Mat color={COL.white} rough={0.4} /></mesh>
      <mesh position={[0, 0.3, -0.75]} castShadow><boxGeometry args={[0.05, 0.5, 0.35]} /><Mat color={COL.brand} /></mesh>
      <mesh position={[0, 0.05, -0.78]}><boxGeometry args={[0.8, 0.04, 0.24]} /><Mat color={COL.white} /></mesh>
      {[-0.55, 0.55].map((ex) => <mesh key={ex} position={[ex, -0.12, 0.2]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.08, 0.08, 0.32, 10]} /><Mat color="#c5cbe0" /></mesh>)}
      {[-0.3, -0.1, 0.1, 0.3, 0.5].map((z) => <mesh key={z} position={[0.2, 0.06, z]}><sphereGeometry args={[0.035, 6, 4]} /><Mat color={COL.brand} /></mesh>)}
    </group>
  );
}

function Clouds({ x }: { x: MotionValue<number> }) {
  const g = useRef<THREE.Group>(null!);
  // They sit out beyond the island on the far side, so they never pass in front of the camera.
  useFrame(({ clock }) => { g.current.position.x = Math.sin(clock.elapsedTime * 0.08) * 1.5 + x.get() * 0.15; });
  const puffs: [number, number, number, number][] = [[-17, 4.5, -13, 1.5], [-7, 6, -20, 1.9], [-22, 6, -3, 1.7], [7, 5, -21, 1.6], [-14, 8, -24, 2.1], [15, 7, -19, 1.5]];
  return (
    <group ref={g}>
      {puffs.map(([cx, cy, cz, s], i) => (
        <group key={i} position={[cx, cy, cz]} scale={s}>
          {[[0, 0, 0, 0.9], [0.9, -0.1, 0, 0.7], [-0.9, -0.15, 0.1, 0.65], [0.3, 0.45, 0, 0.6]].map(([px, py, pz, r], j) => (
            <mesh key={j} position={[px, py, pz]}><icosahedronGeometry args={[r, 1]} /><meshStandardMaterial color={COL.white} emissive="#dfe9f5" emissiveIntensity={0.45} roughness={1} flatShading /></mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/** Sun goes from morning to sunset across the story. */
function Lights({ x }: { x: MotionValue<number> }) {
  const sun = useRef<THREE.DirectionalLight>(null!);
  const day = useMemo(() => new THREE.Color("#ffffff"), []);
  const dusk = useMemo(() => new THREE.Color("#ffb37a"), []);
  useFrame(() => {
    const k = ease(prog(x.get(), 9.6, 1.2));
    sun.current.color.lerpColors(day, dusk, k);
    sun.current.position.set(8 - k * 4, 14 - k * 7, 6);
  });
  return (
    <>
      <hemisphereLight args={["#ffffff", "#9fb4d8", 0.9]} />
      <directionalLight
        ref={sun}
        position={[8, 14, 6]}
        intensity={1.7}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-11}
        shadow-camera-right={11}
        shadow-camera-top={11}
        shadow-camera-bottom={-11}
        shadow-bias={-0.0005}
      />
    </>
  );
}

export default function Journey3D({ x, images, active, screenEl, chatEl }: { x: MotionValue<number>; images: string[]; active: boolean; screenEl: React.RefObject<HTMLDivElement | null>; chatEl: React.RefObject<HTMLDivElement | null> }) {
  return (
    <Canvas shadows dpr={[1, 1.75]} frameloop={active ? "always" : "never"} camera={{ fov: 34, near: 0.1, far: 200, position: SHOTS[0].p }} gl={{ antialias: true, alpha: true }} aria-hidden>
      <CameraRig x={x} />
      <Lights x={x} />
      <Island x={x} />
      <Clouds x={x} />
      <Phone x={x} screenEl={screenEl} />
      <Hearts x={x} />
      <Suspense fallback={null}><Postcards x={x} images={images} /></Suspense>
      <ChatBubbles x={x} />
      <DayCards x={x} />
      <Terrain x={x} />
      <Road x={x} />
      <Runway x={x} />
      <Car x={x} />
      <Hotel x={x} />
      <Houseboat x={x} />
      <Table x={x} at={7.05} position={[HOTEL.x + 1.35, 0.06, HOTEL.z + 1.45]} />
      <Table x={x} at={7.35} position={[LAKE.x + 1.65, 0.06, LAKE.z + 0.9]} />
      <TeaEstate x={x} />
      <Lighthouse x={x} />
      <SightPins x={x} />
      <OfficeSignal x={x} chatEl={chatEl} />
      <Plane x={x} />
    </Canvas>
  );
}
