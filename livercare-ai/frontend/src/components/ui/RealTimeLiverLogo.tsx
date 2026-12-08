"use client";

import React, { useId } from "react";

export interface RealTimeLiverLogoProps extends React.SVGProps<SVGSVGElement> {
  healthScore?: number;
  alt?: number;
  ast?: number;
  size?: number;
  className?: string;
  showPulseRing?: boolean;
  showStatusDot?: boolean;
  animateHeartbeat?: boolean;
}

/**
 * RealTimeLiverLogo: Medical-Grade Anatomical SVG Telemetry Badge
 * 
 * Replaces cartoon icons with a scientifically accurate dual-lobe anatomical liver silhouette,
 * falciform ligament divider, specular wet-capsule highlight, and an internal glowing
 * hepatic portal vein tree with AI telemetry nodes.
 *
 * Dynamically shifts gradients, vascular glow, pulse rings, and telemetry states
 * based on the patient's live clinical Liver Health Score & transaminase levels.
 */
export default function RealTimeLiverLogo({
  healthScore = 71.5,
  alt = 85,
  ast = 42,
  size,
  className = "w-7 h-7",
  showPulseRing = true,
  showStatusDot = true,
  animateHeartbeat = true,
  ...props
}: RealTimeLiverLogoProps) {
  const uniqueId = useId().replace(/:/g, "_");

  // Determine clinical condition tiers
  // Optimal: Score >= 85 & ALT <= 56
  // Needs Attention: Score 60-84 or ALT > 56
  // High Risk / Fibrosis: Score < 60
  const isOptimal = healthScore >= 85 && alt <= 56;
  const isHighRisk = healthScore < 60;
  const isNeedsAttention = !isOptimal && !isHighRisk;

  // Visual telemetry parameters based on clinical biomarkers
  let organGradientStops = {
    stop0: "#C0392B",  // Deep healthy crimson
    stop35: "#962D22",
    stop70: "#7A1F1F",
    stop100: "#4D1111",
  };
  let telemetryColor = "#10B981";      // Emerald
  let telemetryGlow = "rgba(16, 185, 129, 0.4)";
  let pulseDuration = "2.2s";
  let statusText = "Optimal";

  if (isNeedsAttention) {
    // Steatotic / Elevated ALT warm amber-red infiltration gradient
    organGradientStops = {
      stop0: "#D97706",  // Warm amber-ochre
      stop35: "#B45309",
      stop70: "#9E3B24",
      stop100: "#5A1E11",
    };
    telemetryColor = "#F59E0B";        // Amber
    telemetryGlow = "rgba(245, 158, 11, 0.5)";
    pulseDuration = "1.5s";
    statusText = "Attention";
  } else if (isHighRisk) {
    // Advanced fibrotic dark mottled brown-red
    organGradientStops = {
      stop0: "#7F1D1D",  // Dark distressed crimson
      stop35: "#5C2C24",
      stop70: "#451A14",
      stop100: "#2B0F0B",
    };
    telemetryColor = "#EF4444";        // Crimson
    telemetryGlow = "rgba(239, 68, 68, 0.65)";
    pulseDuration = "0.9s";
    statusText = "High Risk";
  }

  const sizeProps = size ? { width: size, height: size } : {};

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${
        animateHeartbeat ? "animate-liver-pulse" : ""
      }`}
      style={{
        animationDuration: pulseDuration,
      }}
      title={`LiverCare Telemetry: Score ${healthScore.toFixed(1)}/100 • ALT ${alt} U/L (${statusText})`}
    >
      {/* Outer Telemetry Pulse Glow Ring */}
      {showPulseRing && (
        <span
          className="absolute -inset-1 rounded-full opacity-70 animate-ping pointer-events-none"
          style={{
            backgroundColor: telemetryColor,
            animationDuration: pulseDuration,
            opacity: 0.25,
          }}
        />
      )}

      {/* Anatomical SVG Organ Body */}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 100 100"
        fill="none"
        className={`${className} relative z-10 transition-colors duration-500`}
        {...sizeProps}
        {...props}
      >
        <defs>
          {/* Main Anatomical Hepatic Parenchyma Gradient */}
          <linearGradient
            id={`parenchymaGrad_${uniqueId}`}
            x1="12%"
            y1="10%"
            x2="88%"
            y2="90%"
          >
            <stop offset="0%" stopColor={organGradientStops.stop0} />
            <stop offset="35%" stopColor={organGradientStops.stop35} />
            <stop offset="70%" stopColor={organGradientStops.stop70} />
            <stop offset="100%" stopColor={organGradientStops.stop100} />
          </linearGradient>

          {/* Falciform Ligament Divider Shadow */}
          <linearGradient
            id={`falciformFissure_${uniqueId}`}
            x1="50%"
            y1="15%"
            x2="50%"
            y2="85%"
          >
            <stop offset="0%" stopColor="#300B0B" stopOpacity="0.75" />
            <stop offset="50%" stopColor="#220707" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#150404" stopOpacity="0.9" />
          </linearGradient>

          {/* Hepatic Veins / IVC Conduit */}
          <linearGradient
            id={`hepaticIVCGrad_${uniqueId}`}
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
          >
            <stop offset="0%" stopColor="#60A5FA" />
            <stop offset="100%" stopColor="#1E40AF" />
          </linearGradient>

          {/* Gallbladder / Cystic Duct */}
          <linearGradient
            id={`gallbladderGrad_${uniqueId}`}
            x1="20%"
            y1="0%"
            x2="80%"
            y2="100%"
          >
            <stop offset="0%" stopColor="#34D399" />
            <stop offset="60%" stopColor="#059669" />
            <stop offset="100%" stopColor="#064E3B" />
          </linearGradient>

          {/* AI Telemetry Vascular Glow Filter */}
          <filter
            id={`telemetryVascularGlow_${uniqueId}`}
            x="-20%"
            y="-20%"
            width="140%"
            height="140%"
          >
            <feDropShadow
              dx="0"
              dy="0"
              stdDeviation="1.8"
              floodColor={telemetryColor}
              floodOpacity="0.9"
            />
          </filter>

          {/* Specular Capsule Sheen */}
          <linearGradient
            id={`capsuleSheen_${uniqueId}`}
            x1="0%"
            y1="0%"
            x2="100%"
            y2="0%"
          >
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.0" />
            <stop offset="40%" stopColor="#FFFFFF" stopOpacity="0.45" />
            <stop offset="70%" stopColor="#FFFFFF" stopOpacity="0.15" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* 1. Superior Vena Cava / Hepatic Venous Junction (Posterior Top Edge) */}
        <path
          d="M 47 13 C 53 13 58 16 57 23 C 56 28 51 30 46 29 C 41 28 40 23 41 17 C 42 14 45 13 47 13 Z"
          fill={`url(#hepaticIVCGrad_${uniqueId})`}
          opacity="0.95"
        />

        {/* 2. Gallbladder & Cystic Duct (Visceral Inset of Right Lobe) */}
        <path
          d="M 53 66 C 55 64 59 65 61 68 C 63.5 73 61 81 57 82.5 C 53.5 82.5 51 77.5 52 72.5 C 52.5 70 53 67.5 53 66 Z"
          fill={`url(#gallbladderGrad_${uniqueId})`}
        />
        <path
          d="M 54 67 Q 56 61 52 56"
          stroke="#059669"
          strokeWidth="1.6"
          strokeLinecap="round"
          fill="none"
        />

        {/* 3. Primary Dual-Lobe Anatomical Organ Contour */}
        {/* Anatomically correct: Right lobe broad & convex (x: 48-92), Left lobe tapered & elongated (x: 14-48) */}
        <path
          d="M 17 50 C 19 36 32 24 49 22 C 67 20 86 23 91 36 C 94 45 92 57 85 67 C 78 77 66 79 56 76 C 48 73 44 70 37 72 C 27 75 19 68 15 59 C 13 55 15 52 17 50 Z"
          fill={`url(#parenchymaGrad_${uniqueId})`}
          className="transition-colors duration-500"
        />

        {/* 4. Falciform Ligament & Ligamentum Teres Cleft */}
        <path
          d="M 50 22 C 52 35 51 52 46 72"
          stroke={`url(#falciformFissure_${uniqueId})`}
          strokeWidth="2.8"
          strokeLinecap="round"
          fill="none"
          opacity="0.85"
        />

        {/* 5. Glowing Hepatic Portal Vein Tree with AI Telemetry Nodes */}
        {/* Main Portal Trunk */}
        <path
          d="M 48 71 C 49 64 50 58 51 52"
          stroke={telemetryColor}
          strokeWidth="2.2"
          strokeLinecap="round"
          fill="none"
          filter={`url(#telemetryVascularGlow_${uniqueId})`}
          opacity="0.9"
        />
        {/* Right Hepatic Portal Ramus */}
        <path
          d="M 51 52 C 56 48 64 47 73 50"
          stroke={telemetryColor}
          strokeWidth="1.8"
          strokeLinecap="round"
          fill="none"
          filter={`url(#telemetryVascularGlow_${uniqueId})`}
          opacity="0.85"
        />
        {/* Right Superior Sub-branch */}
        <path
          d="M 64 47 C 69 41 77 39 82 41"
          stroke={telemetryColor}
          strokeWidth="1.2"
          strokeLinecap="round"
          fill="none"
          filter={`url(#telemetryVascularGlow_${uniqueId})`}
          opacity="0.75"
        />
        {/* Left Hepatic Portal Ramus */}
        <path
          d="M 51 52 C 43 49 35 48 27 51"
          stroke={telemetryColor}
          strokeWidth="1.6"
          strokeLinecap="round"
          fill="none"
          filter={`url(#telemetryVascularGlow_${uniqueId})`}
          opacity="0.85"
        />
        {/* Left Lateral Segmental Branch */}
        <path
          d="M 35 48 C 30 43 25 43 20 46"
          stroke={telemetryColor}
          strokeWidth="1.1"
          strokeLinecap="round"
          fill="none"
          filter={`url(#telemetryVascularGlow_${uniqueId})`}
          opacity="0.7"
        />

        {/* 6. AI Telemetry Micro-Nodes at Key Sinusoid Junctions */}
        <circle
          cx="51"
          cy="52"
          r="2.4"
          fill="#FFFFFF"
          stroke={telemetryColor}
          strokeWidth="1.2"
        />
        <circle
          cx="64"
          cy="47"
          r="1.7"
          fill="#FFFFFF"
          stroke={telemetryColor}
          strokeWidth="0.9"
        />
        <circle
          cx="73"
          cy="50"
          r="1.8"
          fill="#FFFFFF"
          stroke={telemetryColor}
          strokeWidth="0.9"
        />
        <circle
          cx="35"
          cy="48"
          r="1.6"
          fill="#FFFFFF"
          stroke={telemetryColor}
          strokeWidth="0.9"
        />
        <circle
          cx="27"
          cy="51"
          r="1.4"
          fill="#FFFFFF"
          stroke={telemetryColor}
          strokeWidth="0.8"
        />

        {/* 7. Anatomical Capsule Curvature Highlight (Wet Glisson's Sheen) */}
        <path
          d="M 26 38 C 37 28 64 26 82 35"
          stroke={`url(#capsuleSheen_${uniqueId})`}
          strokeWidth="2.4"
          strokeLinecap="round"
          fill="none"
        />

        {/* 8. Secondary Glisson's Dome Specular Arc */}
        <path
          d="M 55 28 C 68 28 78 32 85 39"
          stroke="#FFFFFF"
          strokeWidth="1.0"
          strokeLinecap="round"
          fill="none"
          opacity="0.4"
        />
      </svg>

      {/* Real-Time Live Status Dot in Top-Right Corner */}
      {showStatusDot && (
        <span className="absolute -top-1 -right-1 flex h-3 w-3 items-center justify-center z-20">
          <span
            className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
            style={{
              backgroundColor: telemetryColor,
              animationDuration: pulseDuration,
            }}
          />
          <span
            className="relative inline-flex rounded-full h-2 w-2 border border-white shadow-xs"
            style={{ backgroundColor: telemetryColor }}
          />
        </span>
      )}
    </div>
  );
}
