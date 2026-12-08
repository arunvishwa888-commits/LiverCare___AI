"use client";

import React, { useEffect, useRef, useState, useCallback, useMemo } from "react";
import * as THREE from "three";
import {
  RotateCcw,
  Eye,
  ShieldAlert,
  Activity,
  Layers,
  Info,
  HelpCircle,
  Heart,
  Zap,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Maximize2
} from "lucide-react";

export type VisualizationMode = "anatomical" | "functional" | "risk_map" | "health_status";

interface LiverViewer3DProps {
  healthScore?: number;
  altValue?: number;
  astValue?: number;
  condition?: string;
  onSegmentSelect?: (segmentName: string, info: string) => void;
}

interface SegmentData {
  id: string;
  name: string;
  clinicalName: string;
  description: string;
  significance: string;
  patientStatus: string;
  anchorPos: THREE.Vector3;
}

const SEGMENT_DATABASE: Record<string, SegmentData> = {
  right_lobe: {
    id: "right_lobe",
    name: "Right Hepatic Lobe",
    clinicalName: "Lobus dexter hepatis (Couinaud Segments V, VI, VII, VIII)",
    description: "The primary anatomical organ mass, comprising ~65% of total parenchymal volume and metabolic clearance capacity.",
    significance: "Principal site for hepatic lipid synthesis, glycogen storage, transaminase synthesis (ALT/AST), and toxin biotransformation.",
    patientStatus: "Mild steatotic metabolic stress detected, correlating with current elevated ALT of 85 U/L. Low fibrotic risk (FIB-4: 1.12).",
    anchorPos: new THREE.Vector3(1.15, 0.35, 0.45),
  },
  left_lobe: {
    id: "left_lobe",
    name: "Left Hepatic Lobe",
    clinicalName: "Lobus sinister hepatis (Couinaud Segments II, III, IV)",
    description: "Flatter, tapered medial-lateral segment extending toward the left hypochondriac region.",
    significance: "Crucial for continuous serum protein synthesis (albumin), coagulation factors, and physiological functional reserve.",
    patientStatus: "Preserved cellular architecture with normal protein synthesis dynamics and intact microcirculation.",
    anchorPos: new THREE.Vector3(-1.15, 0.15, 0.35),
  },
  caudate_lobe: {
    id: "caudate_lobe",
    name: "Caudate Lobe",
    clinicalName: "Lobus caudatus (Couinaud Segment I)",
    description: "Autonomous posterior anatomical segment positioned directly anterior to the Inferior Vena Cava.",
    significance: "Features independent microvascular supply and direct venous drainage into the IVC, often spared in early steatohepatitis.",
    patientStatus: "Preserved microarchitecture; no nodular remodeling or hypertrophic distortion observed.",
    anchorPos: new THREE.Vector3(-0.05, 0.55, -0.75),
  },
  gallbladder: {
    id: "gallbladder",
    name: "Gallbladder & Cystic Duct",
    clinicalName: "Vesica biliaris & Ductus cysticus",
    description: "Muscular reservoir nestled within the visceral gallbladder fossa along the inferior aspect of the right lobe.",
    significance: "Concentrates and secretes bile acids essential for lipid emulsification and fat-soluble nutrient absorption.",
    patientStatus: "Normal bile flow dynamics; ALP of 78 U/L confirms absence of biliary ductal cholestasis.",
    anchorPos: new THREE.Vector3(0.55, -1.15, 0.65),
  },
  portal_vein: {
    id: "portal_vein",
    name: "Hepatic Portal Vein Tree",
    clinicalName: "Vena portae hepatis & Segmental Rami",
    description: "High-volume vascular channel delivering ~75% of hepatic blood flow directly from the mesenteric and splenic beds.",
    significance: "Serves as the primary metabolic gatekeeper, delivering gut-derived carbohydrates, lipids, and amino acids for hepatic filtration.",
    patientStatus: "Laminar non-turbulent portal flow; no hemodynamic signs of sinusoidal microvascular resistance.",
    anchorPos: new THREE.Vector3(0.08, -0.95, 0.22),
  },
  hepatic_artery: {
    id: "hepatic_artery",
    name: "Proper Hepatic Artery",
    clinicalName: "Arteria hepatica propria & Arterial Rami",
    description: "High-pressure arterial conduit delivering oxygenated blood to biliary epithelium and parenchymal sinusoids.",
    significance: "Supplies 50% of parenchymal oxygen requirements and maintains essential microvascular perfusion pressure.",
    patientStatus: "Normal arterial resistive index with preserved sinusoidal oxygen delivery.",
    anchorPos: new THREE.Vector3(0.28, -0.7, 0.18),
  },
  falciform_ligament: {
    id: "falciform_ligament",
    name: "Falciform Ligament",
    clinicalName: "Ligamentum falciforme hepatis & Lig. teres",
    description: "Peritoneal fold creating the visible anatomical interlobar cleft separating the anatomical right and left lobes.",
    significance: "Suspends the organ to the anterior abdominal wall and carries the round ligament (obliterated umbilical vein).",
    patientStatus: "Anatomically intact; no recanalized collateral flow detected.",
    anchorPos: new THREE.Vector3(-0.12, 0.2, 0.8),
  },
  inferior_vena_cava: {
    id: "inferior_vena_cava",
    name: "Inferior Vena Cava (IVC)",
    clinicalName: "Vena cava inferior & Hepatic Venous Outflow",
    description: "Major retrohepatic venous trunk receiving filtered deoxygenated blood from right, middle, and left hepatic veins.",
    significance: "Returns detoxified blood to the right cardiac atrium.",
    patientStatus: "Normal venous caliber with normal respiratory phasicity.",
    anchorPos: new THREE.Vector3(0.12, 1.25, -0.68),
  },
};

/**
 * Procedural Bump Map Generator for Liver Tissue Micro-Texture
 * Creates micro lipid accumulation bump texture (Steatosis) or nodular regenerative texture (Cirrhosis)
 */
function createParenchymaBumpTexture(isFibrotic: boolean, isSteatotic: boolean): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);

  // Base neutral 50% gray
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, 512, 512);

  // Micro organic grain
  const imgData = ctx.getImageData(0, 0, 512, 512);
  const data = imgData.data;
  for (let i = 0; i < data.length; i += 4) {
    const grain = (Math.random() - 0.5) * 22;
    data[i] = Math.min(255, Math.max(0, data[i] + grain));
    data[i + 1] = Math.min(255, Math.max(0, data[i + 1] + grain));
    data[i + 2] = Math.min(255, Math.max(0, data[i + 2] + grain));
  }
  ctx.putImageData(imgData, 0, 0);

  // If steatotic, draw micro lipid droplets (smooth raised micro-bumps)
  if (isSteatotic) {
    for (let j = 0; j < 380; j++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const r = 1.5 + Math.random() * 4.5;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, "rgba(220, 220, 220, 0.35)");
      grad.addColorStop(1, "rgba(128, 128, 128, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // If fibrotic, draw nodular regenerative clumps (pronounced irregular bumps)
  if (isFibrotic) {
    for (let k = 0; k < 220; k++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const r = 4 + Math.random() * 12;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, "rgba(255, 255, 255, 0.65)");
      grad.addColorStop(0.7, "rgba(70, 70, 70, 0.4)");
      grad.addColorStop(1, "rgba(128, 128, 128, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(5, 5);
  return texture;
}

export default function LiverViewer3D({
  healthScore = 71.5,
  altValue = 85,
  astValue = 42,
  condition = "MASLD Stage F0-F1",
  onSegmentSelect,
}: LiverViewer3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const organGroupRef = useRef<THREE.Group | null>(null);
  const particleGroupRef = useRef<THREE.Points | null>(null);
  const vesselsGroupRef = useRef<THREE.Group | null>(null);
  const reqIdRef = useRef<number | null>(null);

  // Interaction physics state
  const isDraggingRef = useRef(false);
  const prevMousePosRef = useRef({ x: 0, y: 0 });
  const velocityRef = useRef({ x: 0, y: 0 });

  // 3D HTML Callout Screen Pins State
  const [screenPins, setScreenPins] = useState<Array<{
    id: string;
    name: string;
    clinicalName: string;
    x: number;
    y: number;
    visible: boolean;
  }>>([]);

  const [mode, setMode] = useState<VisualizationMode>("anatomical");
  const [hoveredSegment, setHoveredSegment] = useState<SegmentData | null>(null);
  const [selectedSegment, setSelectedSegment] = useState<SegmentData>(SEGMENT_DATABASE.right_lobe);
  const [is2DMode, setIs2DMode] = useState(false);
  const [webGLSupported, setWebGLSupported] = useState(true);
  const [isLoading, setIsLoading] = useState(true);

  // Clinical state calculations
  const isHealthy = healthScore >= 85 && altValue <= 56;
  const isFibrotic = healthScore < 60 || condition.includes("F2") || condition.includes("F3") || condition.includes("F4");
  const isSteatotic = !isHealthy && !isFibrotic; // e.g. Score 71.5, ALT 85 U/L

  // Procedural micro-texture cache
  const bumpTexture = useMemo(() => {
    return createParenchymaBumpTexture(isFibrotic, isSteatotic);
  }, [isFibrotic, isSteatotic]);

  // Check WebGL availability
  useEffect(() => {
    try {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
      if (!gl) setWebGLSupported(false);
    } catch {
      setWebGLSupported(false);
    }
  }, []);

  // Material builder helper: binds directly to patient's clinical biomarkers & mode
  const getTissueMaterial = useCallback((segmentKey: string, currentMode: VisualizationMode) => {
    let baseColor = new THREE.Color(0x7a1f1f); // Healthy deep reddish-brown
    let roughness = 0.25;
    let clearcoat = 0.90;
    let clearcoatRoughness = 0.15;
    let emissive = new THREE.Color(0x000000);
    let emissiveIntensity = 0.0;
    let transmission = 0.08;
    let opacity = 1.0;
    let transparent = false;

    // Biomarker-driven clinical state
    if (isSteatotic) {
      // Warm yellowish-red fatty infiltration tint (#9e3b24)
      baseColor = new THREE.Color(0x9e3b24);
      // Inflammatory emissive glow (#4a1505) driven by elevated ALT (85 U/L)
      emissive = new THREE.Color(0x4a1505);
      const altElevationFactor = Math.min(Math.max((altValue - 56) / 100, 0.15), 0.65);
      emissiveIntensity = altElevationFactor;
      roughness = 0.45; // Increased parenchymal lipid roughness
      clearcoat = 0.65;
    } else if (isFibrotic) {
      // Dark mottled fibrotic brown (#5c2c24)
      baseColor = new THREE.Color(0x5c2c24);
      roughness = 0.78;
      clearcoat = 0.25;
      emissive = new THREE.Color(0x280e0a);
      emissiveIntensity = 0.2;
    }

    // Mode-specific shader alterations
    if (currentMode === "functional") {
      // Semi-transparent capsule to highlight internal vascular tree & bile ducts
      transmission = 0.68;
      opacity = 0.52;
      transparent = true;
      roughness = 0.16;
      clearcoat = 0.95;
      baseColor = new THREE.Color(0x2d1214);
      emissive = new THREE.Color(0x1e3a8a);
      emissiveIntensity = 0.22;
    } else if (currentMode === "risk_map") {
      if (segmentKey === "right_lobe") {
        // High steatotic stress zone (Amber / Flame red driven by ALT 85)
        baseColor = new THREE.Color(0xd97706);
        emissive = new THREE.Color(0xb45309);
        emissiveIntensity = 0.45;
        roughness = 0.35;
      } else if (segmentKey === "left_lobe") {
        // Controlled metabolic capacity (Teal / Emerald reserve)
        baseColor = new THREE.Color(0x0d9488);
        emissive = new THREE.Color(0x0f766e);
        emissiveIntensity = 0.28;
        roughness = 0.30;
      } else {
        baseColor = new THREE.Color(0x059669);
        emissive = new THREE.Color(0x047857);
        emissiveIntensity = 0.20;
      }
    } else if (currentMode === "health_status") {
      // HUD Telemetry clinical view
      if (segmentKey === "right_lobe") {
        baseColor = new THREE.Color(0xa63a3a);
        emissive = new THREE.Color(0xd97706);
        emissiveIntensity = 0.25;
      } else {
        baseColor = new THREE.Color(0x8a2929);
        emissive = new THREE.Color(0x0d9488);
        emissiveIntensity = 0.15;
      }
    }

    return new THREE.MeshPhysicalMaterial({
      color: baseColor,
      roughness,
      metalness: 0.06,
      clearcoat,
      clearcoatRoughness,
      transmission,
      opacity,
      transparent,
      emissive,
      emissiveIntensity,
      bumpMap: bumpTexture,
      bumpScale: isFibrotic ? 0.045 : isSteatotic ? 0.018 : 0.008,
      side: THREE.DoubleSide,
    });
  }, [isSteatotic, isFibrotic, altValue, bumpTexture]);

  // Main Three.js Scene Setup
  useEffect(() => {
    if (!webGLSupported || is2DMode) return;
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 440;

    // 1. Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(0, 0.4, 6.4);
    cameraRef.current = camera;

    // 3. Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    rendererRef.current = renderer;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // 4. Clinical Laparoscopic & Surgical Illumination
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.75);
    scene.add(ambientLight);

    // Key surgical spotlight
    const keyLight = new THREE.DirectionalLight(0xfff5ea, 1.4);
    keyLight.position.set(4.5, 6, 4.5);
    scene.add(keyLight);

    // Teal chamber rim light
    const tealRim = new THREE.DirectionalLight(0x14b8a6, 0.95);
    tealRim.position.set(-5, 2.5, -3.5);
    scene.add(tealRim);

    // Warm parenchymal fill light
    const organFill = new THREE.DirectionalLight(0xbe123c, 0.65);
    organFill.position.set(1, -4.5, 3.5);
    scene.add(organFill);

    // Inferior specular backlight
    const backGlint = new THREE.PointLight(0x38bdf8, 0.6, 12);
    backGlint.position.set(0, -2, -2);
    scene.add(backGlint);

    // 5. Central Organ Group
    const organGroup = new THREE.Group();
    organGroupRef.current = organGroup;
    scene.add(organGroup);

    // Vascular sub-group
    const vesselsGroup = new THREE.Group();
    vesselsGroupRef.current = vesselsGroup;
    organGroup.add(vesselsGroup);

    // ==========================================
    // PROCEDURAL ANATOMICAL ORGAN MESHES
    // ==========================================

    // 1. Anatomical Right Lobe (Lobus dexter)
    // High subdivision sphere with realistic wedge shaping & visceral slope
    const rightLobeGeo = new THREE.SphereGeometry(1.65, 64, 48);
    const rightPos = rightLobeGeo.attributes.position;
    for (let i = 0; i < rightPos.count; i++) {
      let x = rightPos.getX(i);
      let y = rightPos.getY(i);
      let z = rightPos.getZ(i);

      // Anatomical asymmetric expansion
      x = x * 1.32 + 0.38;
      // Visceral sloping inferiorly
      y = y * 0.88 - (x > 0.4 ? x * 0.16 : 0);
      // Flattened posterior surface, rounded anterior convex dome
      z = z * 0.82 + (y < 0 ? 0.12 : -0.08);

      // Superior diaphragmatic convexity
      if (y > 0) y += Math.sin(x * 1.1) * 0.14;
      // Falciform notch inset near midline
      if (x < 0.25 && x > -0.2) {
        z -= 0.12 * Math.cos((x + 0.05) * Math.PI * 2.5);
      }

      rightPos.setXYZ(i, x, y, z);
    }
    rightLobeGeo.computeVertexNormals();
    const rightMesh = new THREE.Mesh(rightLobeGeo, getTissueMaterial("right_lobe", mode));
    rightMesh.userData = { segmentKey: "right_lobe" };
    organGroup.add(rightMesh);

    // 2. Anatomical Left Lobe (Lobus sinister)
    // Tapered, flatter medial-lateral segment
    const leftLobeGeo = new THREE.SphereGeometry(1.22, 54, 40);
    const leftPos = leftLobeGeo.attributes.position;
    for (let i = 0; i < leftPos.count; i++) {
      let x = leftPos.getX(i);
      let y = leftPos.getY(i);
      let z = leftPos.getZ(i);

      // Elongate laterally toward left hypochondrium
      x = x * 1.25 - 1.22;
      // Flatten superior-inferiorly
      y = y * 0.68 - 0.05;
      // Thin anterior border
      const taper = Math.max(0.3, 1.0 - Math.abs(x + 1.22) * 0.35);
      z = z * 0.58 * taper;

      leftPos.setXYZ(i, x, y, z);
    }
    leftLobeGeo.computeVertexNormals();
    const leftMesh = new THREE.Mesh(leftLobeGeo, getTissueMaterial("left_lobe", mode));
    leftMesh.userData = { segmentKey: "left_lobe" };
    organGroup.add(leftMesh);

    // 3. Anatomical Caudate Lobe (Lobus caudatus - Segment I)
    const caudateGeo = new THREE.SphereGeometry(0.58, 36, 32);
    const caudatePos = caudateGeo.attributes.position;
    for (let i = 0; i < caudatePos.count; i++) {
      let x = caudatePos.getX(i);
      let y = caudatePos.getY(i);
      let z = caudatePos.getZ(i);
      caudatePos.setXYZ(i, x * 0.72 - 0.06, y * 0.85 + 0.48, z * 0.52 - 0.75);
    }
    caudateGeo.computeVertexNormals();
    const caudateMesh = new THREE.Mesh(caudateGeo, getTissueMaterial("caudate_lobe", mode));
    caudateMesh.userData = { segmentKey: "caudate_lobe" };
    organGroup.add(caudateMesh);

    // 4. Falciform Ligament & Ligamentum Teres Cleft
    const ligGeo = new THREE.PlaneGeometry(0.12, 1.95, 2, 16);
    const ligPos = ligGeo.attributes.position;
    for (let i = 0; i < ligPos.count; i++) {
      let py = ligPos.getY(i);
      let pz = ligPos.getZ(i);
      ligPos.setZ(i, pz + Math.cos(py * 1.2) * 0.15);
    }
    ligGeo.computeVertexNormals();
    const ligMat = new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      roughness: 0.5,
      metalness: 0.05,
      clearcoat: 0.4,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
    });
    const ligMesh = new THREE.Mesh(ligGeo, ligMat);
    ligMesh.position.set(-0.16, 0.22, 0.88);
    ligMesh.rotation.y = 0.22;
    ligMesh.userData = { segmentKey: "falciform_ligament" };
    organGroup.add(ligMesh);

    // 5. Gallbladder & Cystic Duct (Vesica biliaris)
    const gbCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.42, -0.62, 0.46),
      new THREE.Vector3(0.49, -0.92, 0.62),
      new THREE.Vector3(0.58, -1.22, 0.72),
      new THREE.Vector3(0.62, -1.35, 0.76), // Pear fundus
    ]);
    const gbGeo = new THREE.TubeGeometry(gbCurve, 32, 0.23, 16, false);
    const gbMat = new THREE.MeshPhysicalMaterial({
      color: 0x10b981,
      roughness: 0.22,
      metalness: 0.12,
      clearcoat: 0.85,
      clearcoatRoughness: 0.15,
      emissive: 0x047857,
      emissiveIntensity: 0.35,
    });
    const gbMesh = new THREE.Mesh(gbGeo, gbMat);
    gbMesh.userData = { segmentKey: "gallbladder" };
    organGroup.add(gbMesh);

    // ==========================================
    // VASCULAR TREE: PORTAL VEIN, ARTERY, IVC
    // ==========================================

    // A. Inferior Vena Cava (IVC)
    const ivcCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.12, -1.8, -0.72),
      new THREE.Vector3(0.12, 0.0, -0.70),
      new THREE.Vector3(0.12, 1.6, -0.68),
    ]);
    const ivcGeo = new THREE.TubeGeometry(ivcCurve, 24, 0.22, 16, false);
    const ivcMat = new THREE.MeshPhysicalMaterial({
      color: 0x1e40af,
      roughness: 0.28,
      metalness: 0.2,
      clearcoat: 0.6,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.3,
    });
    const ivcMesh = new THREE.Mesh(ivcGeo, ivcMat);
    ivcMesh.userData = { segmentKey: "inferior_vena_cava" };
    vesselsGroup.add(ivcMesh);

    // Superior Hepatic Veins draining into IVC
    const rhvCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.15, 0.55, -0.2),
      new THREE.Vector3(0.65, 0.75, -0.45),
      new THREE.Vector3(0.14, 0.98, -0.68),
    ]);
    vesselsGroup.add(new THREE.Mesh(new THREE.TubeGeometry(rhvCurve, 16, 0.12, 10, false), ivcMat));

    const lhvCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.75, 0.42, -0.15),
      new THREE.Vector3(-0.28, 0.68, -0.42),
      new THREE.Vector3(0.10, 1.02, -0.68),
    ]);
    vesselsGroup.add(new THREE.Mesh(new THREE.TubeGeometry(lhvCurve, 16, 0.10, 10, false), ivcMat));

    // B. Hepatic Portal Vein Tree (Blue/Cyan Perfusion Trunk & Rami)
    const pvTrunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.04, -1.85, 0.12),
      new THREE.Vector3(0.06, -1.15, 0.04),
      new THREE.Vector3(0.14, -0.48, -0.12),
    ]);
    const pvMat = new THREE.MeshPhysicalMaterial({
      color: 0x0284c7,
      roughness: 0.26,
      metalness: 0.25,
      clearcoat: 0.65,
      emissive: 0x0369a1,
      emissiveIntensity: 0.4,
    });
    const pvTrunkMesh = new THREE.Mesh(new THREE.TubeGeometry(pvTrunkCurve, 24, 0.17, 14, false), pvMat);
    pvTrunkMesh.userData = { segmentKey: "portal_vein" };
    vesselsGroup.add(pvTrunkMesh);

    // Right Portal Ramus & Sub-branches
    const rpvCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.14, -0.48, -0.12),
      new THREE.Vector3(0.62, -0.32, -0.06),
      new THREE.Vector3(1.05, -0.22, 0.12),
      new THREE.Vector3(1.42, -0.18, 0.24),
    ]);
    const rpvMesh = new THREE.Mesh(new THREE.TubeGeometry(rpvCurve, 20, 0.13, 12, false), pvMat);
    rpvMesh.userData = { segmentKey: "portal_vein" };
    vesselsGroup.add(rpvMesh);

    // Segment VIII Portal Branch (Right Anterosuperior)
    const seg8Curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.62, -0.32, -0.06),
      new THREE.Vector3(0.85, 0.32, -0.02),
      new THREE.Vector3(1.08, 0.72, 0.14),
    ]);
    vesselsGroup.add(new THREE.Mesh(new THREE.TubeGeometry(seg8Curve, 16, 0.08, 10, false), pvMat));

    // Left Portal Ramus & Segment II/III branches
    const lpvCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.14, -0.48, -0.12),
      new THREE.Vector3(-0.38, -0.42, -0.08),
      new THREE.Vector3(-0.88, -0.32, 0.02),
      new THREE.Vector3(-1.35, -0.26, 0.12),
    ]);
    const lpvMesh = new THREE.Mesh(new THREE.TubeGeometry(lpvCurve, 20, 0.11, 12, false), pvMat);
    lpvMesh.userData = { segmentKey: "portal_vein" };
    vesselsGroup.add(lpvMesh);

    // C. Proper Hepatic Artery Tree (Oxygenated Arterial Crimson)
    const haMat = new THREE.MeshPhysicalMaterial({
      color: 0xef4444,
      roughness: 0.24,
      metalness: 0.2,
      clearcoat: 0.7,
      emissive: 0xb91c1c,
      emissiveIntensity: 0.45,
    });

    const haTrunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.24, -1.8, 0.18),
      new THREE.Vector3(0.22, -1.05, 0.10),
      new THREE.Vector3(0.18, -0.44, -0.06),
    ]);
    const haTrunkMesh = new THREE.Mesh(new THREE.TubeGeometry(haTrunkCurve, 20, 0.10, 10, false), haMat);
    haTrunkMesh.userData = { segmentKey: "hepatic_artery" };
    vesselsGroup.add(haTrunkMesh);

    // Right & Left Hepatic Artery Branches
    const rhaCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.18, -0.44, -0.06),
      new THREE.Vector3(0.65, -0.28, -0.02),
      new THREE.Vector3(1.12, -0.16, 0.16),
    ]);
    vesselsGroup.add(new THREE.Mesh(new THREE.TubeGeometry(rhaCurve, 16, 0.07, 8, false), haMat));

    const lhaCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.18, -0.44, -0.06),
      new THREE.Vector3(-0.32, -0.36, -0.04),
      new THREE.Vector3(-0.82, -0.24, 0.06),
    ]);
    vesselsGroup.add(new THREE.Mesh(new THREE.TubeGeometry(lhaCurve, 16, 0.06, 8, false), haMat));

    // ==========================================
    // BIOMARKER PARTICLES (ALT ELEVATION SPARKLES)
    // ==========================================
    // Particle volume: proportional to transaminase elevation
    const particleCount = altValue > 56 ? 160 : 70;
    const particleGeo = new THREE.BufferGeometry();
    const particlePositions = new Float32Array(particleCount * 3);

    for (let p = 0; p < particleCount; p++) {
      // Particles clustered in the right lobe parenchymal volume
      const rx = 0.35 + (Math.random() - 0.2) * 2.2;
      const ry = -0.6 + Math.random() * 1.5;
      const rz = -0.5 + Math.random() * 1.2;

      particlePositions[p * 3] = rx;
      particlePositions[p * 3 + 1] = ry;
      particlePositions[p * 3 + 2] = rz;
    }
    particleGeo.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: altValue > 56 ? 0xf59e0b : 0x14b8a6,
      size: 0.048,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    particleGroupRef.current = particles;
    organGroup.add(particles);

    // ==========================================
    // INTERACTION & RAYCASTING
    // ==========================================
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const handlePointerMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (isDraggingRef.current) {
        const deltaX = e.clientX - prevMousePosRef.current.x;
        const deltaY = e.clientY - prevMousePosRef.current.y;
        prevMousePosRef.current = { x: e.clientX, y: e.clientY };

        velocityRef.current = {
          x: deltaX * 0.0055,
          y: deltaY * 0.0055,
        };

        if (organGroupRef.current) {
          organGroupRef.current.rotation.y += velocityRef.current.x;
          organGroupRef.current.rotation.x += velocityRef.current.y;
        }
      } else {
        raycaster.setFromCamera(mouse, camera);
        const intersects = raycaster.intersectObjects(organGroup.children, true);
        if (intersects.length > 0) {
          const hit = intersects[0].object as THREE.Mesh;
          const segKey = hit.userData?.segmentKey;
          if (segKey && SEGMENT_DATABASE[segKey]) {
            setHoveredSegment(SEGMENT_DATABASE[segKey]);
            container.style.cursor = "pointer";
          }
        } else {
          setHoveredSegment(null);
          container.style.cursor = "grab";
        }
      }
    };

    const handlePointerDown = (e: MouseEvent) => {
      isDraggingRef.current = true;
      prevMousePosRef.current = { x: e.clientX, y: e.clientY };
      velocityRef.current = { x: 0, y: 0 };
      container.style.cursor = "grabbing";
    };

    const handlePointerUp = () => {
      isDraggingRef.current = false;
      container.style.cursor = "grab";

      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(organGroup.children, true);
      if (intersects.length > 0) {
        const hit = intersects[0].object as THREE.Mesh;
        const segKey = hit.userData?.segmentKey;
        if (segKey && SEGMENT_DATABASE[segKey]) {
          setSelectedSegment(SEGMENT_DATABASE[segKey]);
          if (onSegmentSelect) {
            onSegmentSelect(SEGMENT_DATABASE[segKey].name, SEGMENT_DATABASE[segKey].description);
          }
        }
      }
    };

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      camera.position.z = Math.max(3.8, Math.min(8.8, camera.position.z + e.deltaY * 0.0035));
    };

    container.addEventListener("mousemove", handlePointerMove);
    container.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("mouseup", handlePointerUp);
    container.addEventListener("wheel", handleWheel, { passive: false });

    // ==========================================
    // 60 FPS CLINICAL ANIMATION LOOP
    // ==========================================
    let clock = new THREE.Clock();
    const tempVec = new THREE.Vector3();

    const animate = () => {
      const elapsedTime = clock.getElapsedTime();

      // Damped rotation inertia
      if (!isDraggingRef.current && organGroupRef.current) {
        organGroupRef.current.rotation.y += velocityRef.current.x;
        organGroupRef.current.rotation.x += velocityRef.current.y;
        velocityRef.current.x *= 0.92;
        velocityRef.current.y *= 0.92;

        if (Math.abs(velocityRef.current.x) < 0.0001 && Math.abs(velocityRef.current.y) < 0.0001) {
          organGroupRef.current.rotation.y += 0.0018; // Gentle autonomous orbital spin
        }
      }

      // Dynamic Biomarker Perfusion Pulse
      // Healthy = 1.1 Hz, Steatotic = 1.7 Hz, Fibrotic = 2.4 Hz
      const pulseFrequency = isFibrotic ? 2.4 : isSteatotic ? 1.7 : 1.1;
      const breathScale = 1.0 + Math.sin(elapsedTime * pulseFrequency * Math.PI) * 0.016;
      if (organGroupRef.current) {
        organGroupRef.current.scale.set(breathScale, breathScale, breathScale);
      }

      // Functional Mode: Animated vascular perfusion packets
      if (vesselsGroupRef.current) {
        const flowPulse = 0.35 + Math.sin(elapsedTime * 3.5) * 0.25;
        pvMat.emissiveIntensity = mode === "functional" ? flowPulse + 0.3 : 0.3;
        haMat.emissiveIntensity = mode === "functional" ? flowPulse + 0.4 : 0.35;
      }

      // Biomarker particle oscillations
      if (particleGroupRef.current) {
        particleGroupRef.current.rotation.y = elapsedTime * 0.05;
        particleGroupRef.current.rotation.x = Math.sin(elapsedTime * 0.4) * 0.06;
      }

      // Screen-space 3D Callout Pin Projection
      if (cameraRef.current && organGroupRef.current) {
        const w = container.clientWidth || 640;
        const h = container.clientHeight || 440;
        const projectedPins = [
          SEGMENT_DATABASE.right_lobe,
          SEGMENT_DATABASE.left_lobe,
          SEGMENT_DATABASE.portal_vein,
          SEGMENT_DATABASE.hepatic_artery,
          SEGMENT_DATABASE.gallbladder,
          SEGMENT_DATABASE.falciform_ligament,
        ].map((seg) => {
          tempVec.copy(seg.anchorPos);
          tempVec.applyMatrix4(organGroupRef.current!.matrixWorld);
          tempVec.project(cameraRef.current!);

          const px = (tempVec.x * 0.5 + 0.5) * w;
          const py = (-tempVec.y * 0.5 + 0.5) * h;
          const visible = tempVec.z < 1.0;

          return {
            id: seg.id,
            name: seg.name,
            clinicalName: seg.clinicalName,
            x: px,
            y: py,
            visible,
          };
        });
        setScreenPins(projectedPins);
      }

      renderer.render(scene, camera);
      reqIdRef.current = requestAnimationFrame(animate);
    };

    setIsLoading(false);
    animate();

    const handleResize = () => {
      if (!container || !renderer || !camera) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 440;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      if (reqIdRef.current) cancelAnimationFrame(reqIdRef.current);
      container.removeEventListener("mousemove", handlePointerMove);
      container.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("mouseup", handlePointerUp);
      container.removeEventListener("wheel", handleWheel);
      window.removeEventListener("resize", handleResize);
      renderer.dispose();
    };
  }, [webGLSupported, is2DMode, onSegmentSelect, getTissueMaterial, isSteatotic, isFibrotic, altValue, mode]);

  // Update materials when mode or biomarkers change
  useEffect(() => {
    if (!organGroupRef.current) return;
    organGroupRef.current.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        const segKey = child.userData?.segmentKey;
        if (segKey && segKey !== "gallbladder" && segKey !== "falciform_ligament" && segKey !== "portal_vein" && segKey !== "hepatic_artery" && segKey !== "inferior_vena_cava") {
          child.material = getTissueMaterial(segKey, mode);
        }
      }
    });
  }, [mode, getTissueMaterial]);

  // Reset Camera View
  const handleResetView = () => {
    if (!cameraRef.current || !organGroupRef.current) return;
    cameraRef.current.position.set(0, 0.4, 6.4);
    organGroupRef.current.rotation.set(0, 0, 0);
    velocityRef.current = { x: 0, y: 0 };
  };

  return (
    <div className="glass-chamber p-5 sm:p-6 flex flex-col justify-between min-h-[520px]">
      {/* Chamber Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 z-10">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-500/20 text-teal-400 border border-teal-500/30">
            <Layers className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-teal-400">
                Interactive Medical 3D Chamber
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 border border-emerald-500/30">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Live Telemetry: {healthScore.toFixed(1)}/100
              </span>
            </div>
            <h2 className="text-lg font-bold text-white tracking-tight">
              Anatomical Liver & Vascular Tree
            </h2>
          </div>
        </div>

        {/* View Controls: Modes, Reset, 2D Toggle */}
        <div className="flex items-center gap-2">
          {/* Mode Selector */}
          <div className="flex rounded-xl bg-slate-800/80 p-1 border border-slate-700/80 backdrop-blur-sm">
            {(["anatomical", "functional", "risk_map", "health_status"] as VisualizationMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-lg capitalize transition-all ${
                  mode === m
                    ? "bg-teal-500 text-slate-950 shadow-xs font-bold"
                    : "text-slate-300 hover:text-white hover:bg-slate-700/50"
                }`}
              >
                {m.replace("_", " ")}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleResetView}
            title="Reset 3D Camera"
            className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-800/80 border border-slate-700/80 text-xs font-semibold text-slate-200 hover:text-white hover:bg-slate-700 transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>

          <button
            type="button"
            onClick={() => setIs2DMode(!is2DMode)}
            className="px-2.5 py-1 rounded-xl bg-slate-800/80 border border-slate-700/80 text-xs font-semibold text-teal-300 hover:text-teal-200 hover:bg-slate-700 transition-colors"
          >
            {is2DMode ? "Switch to 3D" : "2D Schematic"}
          </button>
        </div>
      </div>

      {/* Main 3D Canvas / 2D Schematic Fallback */}
      <div className="relative flex-1 flex items-center justify-center my-3 min-h-[380px]">
        {/* Loading Spinner */}
        {isLoading && !is2DMode && webGLSupported && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 z-20 bg-slate-900/50 backdrop-blur-sm">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-teal-400 border-t-transparent" />
            <p className="text-xs text-teal-300 font-medium tracking-wide">
              Initializing anatomical 3D geometry & vascular tree...
            </p>
          </div>
        )}

        {/* 3D WebGL Container */}
        {!is2DMode && webGLSupported ? (
          <div className="relative w-full h-[380px] sm:h-[420px] overflow-hidden">
            <div
              ref={containerRef}
              className="w-full h-full cursor-grab active:cursor-grabbing select-none"
              aria-label="3D Interactive Liver Organ Model. Click and drag to rotate, scroll to zoom."
            />

            {/* Mode: ANATOMICAL 3D HTML Callout Pins */}
            {mode === "anatomical" && (
              <div className="pointer-events-none absolute inset-0 overflow-hidden">
                {screenPins.map((pin) => {
                  if (!pin.visible) return null;
                  const isSelected = selectedSegment.id === pin.id;
                  return (
                    <button
                      key={pin.id}
                      type="button"
                      onClick={() => {
                        if (SEGMENT_DATABASE[pin.id]) {
                          setSelectedSegment(SEGMENT_DATABASE[pin.id]);
                          if (onSegmentSelect) {
                            onSegmentSelect(SEGMENT_DATABASE[pin.id].name, SEGMENT_DATABASE[pin.id].description);
                          }
                        }
                      }}
                      className="pointer-events-auto absolute flex items-center gap-1.5 transition-all transform -translate-x-1/2 -translate-y-1/2 group"
                      style={{ left: `${pin.x}px`, top: `${pin.y}px` }}
                      title={`Click to inspect ${pin.name}`}
                    >
                      <span className={`flex h-2.5 w-2.5 rounded-full ${isSelected ? "bg-teal-400 ring-4 ring-teal-500/30 animate-pulse" : "bg-white/80 group-hover:bg-teal-300"}`} />
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md backdrop-blur-md transition-all shadow-md ${
                        isSelected
                          ? "bg-teal-500 text-slate-950 font-black border border-teal-300"
                          : "bg-slate-900/80 text-slate-200 border border-slate-700/80 group-hover:bg-slate-800 group-hover:text-white"
                      }`}>
                        {pin.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Mode: HEALTH STATUS 3D Floating HUD Telemetry Cards */}
            {mode === "health_status" && (
              <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-4 z-20">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="rounded-xl bg-slate-900/85 border border-amber-500/40 p-2.5 backdrop-blur-md shadow-lg pointer-events-auto max-w-[210px]">
                    <div className="flex items-center gap-1.5 text-amber-400 text-[11px] font-bold">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      <span>{condition}</span>
                    </div>
                    <p className="text-[10px] text-slate-300 mt-1">
                      Mild steatotic metabolic stress with intact functional reserve.
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-900/85 border border-teal-500/40 p-2.5 backdrop-blur-md shadow-lg pointer-events-auto text-right">
                    <span className="text-[10px] uppercase font-bold text-teal-400 tracking-wider">
                      Liver Health Score
                    </span>
                    <div className="text-base font-black text-white mt-0.5">
                      {healthScore.toFixed(1)} <span className="text-[10px] text-slate-400 font-normal">/100</span>
                    </div>
                    <span className="text-[10px] font-bold text-amber-400">Needs Attention</span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="rounded-xl bg-slate-900/85 border border-slate-700 p-2 backdrop-blur-md pointer-events-auto text-xs text-slate-300">
                    <span className="text-[10px] text-slate-400 block font-mono">SERUM ENZYMES</span>
                    <span className="text-teal-300 font-bold">ALT: {altValue} U/L</span>
                    <span className="text-slate-400 mx-1">•</span>
                    <span className="text-cyan-300 font-bold">AST: {astValue} U/L</span>
                  </div>

                  <div className="rounded-xl bg-slate-900/85 border border-slate-700 p-2 backdrop-blur-md pointer-events-auto text-xs text-slate-300 flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
                    <span className="font-mono text-[10px] text-emerald-400">PERFUSION: 1.7 Hz (STRESS)</span>
                  </div>
                </div>
              </div>
            )}

            {/* Mode: FUNCTIONAL Mode Vascular Indicator */}
            {mode === "functional" && (
              <div className="pointer-events-none absolute top-4 left-4 z-20 rounded-xl bg-slate-900/85 border border-sky-500/40 p-3 shadow-xl backdrop-blur-md max-w-xs animate-fade-in">
                <div className="flex items-center gap-1.5 text-sky-300 text-xs font-bold">
                  <Zap className="h-3.5 w-3.5 text-sky-400 animate-pulse" />
                  <span>Functional Perfusion & Vascular Tree</span>
                </div>
                <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                  Capsule transparency activated (68% transmission). Displaying internal hepatic portal branching, proper hepatic artery, and biliary ducts with live hemodynamic flow.
                </p>
              </div>
            )}

            {/* Mode: RISK MAP Clinical Heatmap Overlay Legend */}
            {mode === "risk_map" && (
              <div className="pointer-events-none absolute top-4 left-4 z-20 rounded-xl bg-slate-900/85 border border-amber-500/40 p-3 shadow-xl backdrop-blur-md max-w-xs animate-fade-in">
                <div className="flex items-center gap-1.5 text-amber-300 text-xs font-bold">
                  <ShieldAlert className="h-3.5 w-3.5 text-amber-400" />
                  <span>Clinical Risk & Transaminase Heatmap</span>
                </div>
                <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                  Visualizing parenchymal stress zones. Amber/Red highlights focal steatosis and elevated ALT (85 U/L) activity across Right Lobe segments V & VI.
                </p>
                <div className="flex items-center gap-2 mt-2 pt-2 border-t border-slate-700/60 text-[10px]">
                  <span className="flex items-center gap-1 text-teal-400 font-bold">
                    <span className="h-2 w-2 rounded-full bg-teal-500" /> Preserved
                  </span>
                  <span className="flex items-center gap-1 text-amber-400 font-bold">
                    <span className="h-2 w-2 rounded-full bg-amber-500" /> Steatotic
                  </span>
                  <span className="flex items-center gap-1 text-rose-400 font-bold">
                    <span className="h-2 w-2 rounded-full bg-rose-500" /> Inflammatory
                  </span>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Accessible 2D Medical Schematic Fallback */
          <div className="w-full max-w-lg p-6 rounded-2xl bg-slate-800/60 border border-slate-700 text-slate-100 flex flex-col items-center justify-center space-y-4 text-center">
            <div className="flex items-center gap-2 text-teal-400 text-sm font-bold">
              <Eye className="h-4 w-4" />
              <span>Anatomical 2D Medical Schematic (High Accessibility Mode)</span>
            </div>
            <p className="text-xs text-slate-300 max-w-md">
              A high-contrast schematic rendering showing standard physiological divisions for hospital and screen-reader workflows.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 w-full pt-2">
              {Object.values(SEGMENT_DATABASE).map((seg) => (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() => setSelectedSegment(seg)}
                  className={`p-2.5 rounded-xl border text-left text-xs transition-all ${
                    selectedSegment.id === seg.id
                      ? "bg-teal-500/20 border-teal-400 text-white font-bold"
                      : "bg-slate-900/60 border-slate-700 text-slate-300 hover:border-slate-500"
                  }`}
                >
                  <div className="font-semibold text-teal-300">{seg.name}</div>
                  <div className="text-[10px] text-slate-400 truncate">{seg.clinicalName}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Floating Tooltip during 3D Hover */}
        {hoveredSegment && !is2DMode && (
          <div className="pointer-events-none absolute bottom-4 left-4 z-20 rounded-xl bg-slate-900/90 border border-teal-500/40 p-3 shadow-xl backdrop-blur-md max-w-xs animate-fade-in">
            <div className="flex items-center gap-1.5 text-teal-300 text-xs font-bold">
              <Info className="h-3.5 w-3.5" />
              <span>{hoveredSegment.name}</span>
            </div>
            <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
              {hoveredSegment.description}
            </p>
            <span className="text-[10px] text-teal-400/90 font-mono mt-1 block">
              Click to inspect clinical telemetry →
            </span>
          </div>
        )}
      </div>

      {/* Selected Segment Contextual Floating Drawer */}
      <div className="rounded-2xl bg-slate-800/80 border border-slate-700/80 p-3.5 sm:p-4 backdrop-blur-md z-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-700/60 pb-2.5 mb-2.5">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-teal-400 font-mono">
              Anatomical Information Layer • {selectedSegment.clinicalName}
            </span>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <span>{selectedSegment.name}</span>
              {mode === "risk_map" && selectedSegment.id === "right_lobe" && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  <ShieldAlert className="h-3 w-3" /> Metabolic Risk Zone
                </span>
              )}
            </h3>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <div className="flex items-center gap-1.5 text-slate-300">
              <span className="h-2 w-2 rounded-full bg-teal-400" />
              <span>ALT: <strong>{altValue} U/L (Elevated)</strong></span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-300">
              <span className="h-2 w-2 rounded-full bg-cyan-400" />
              <span>AST: <strong>{astValue} U/L (Normal)</strong></span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs leading-relaxed">
          <div>
            <span className="text-slate-400 block text-[10px] font-bold uppercase tracking-wider">
              Physiological Significance
            </span>
            <p className="text-slate-200 mt-0.5">{selectedSegment.significance}</p>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px] font-bold uppercase tracking-wider">
              Patient Biomarker Correlation
            </span>
            <p className="text-teal-200/95 font-medium mt-0.5">{selectedSegment.patientStatus}</p>
          </div>
        </div>

        {/* Clinical Disclaimer Bar */}
        <div className="mt-3 pt-2 border-t border-slate-700/50 flex items-center justify-between text-[10px] text-slate-400">
          <span className="flex items-center gap-1">
            <HelpCircle className="h-3 w-3 text-teal-400" />
            <span>Interactive anatomical 3D rendering for patient education and clinical orientation.</span>
          </span>
          <span className="hidden sm:inline font-mono text-slate-500">
            Couinaud Functional Anatomy Standard
          </span>
        </div>
      </div>
    </div>
  );
}
