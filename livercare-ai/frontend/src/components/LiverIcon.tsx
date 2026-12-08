import React from "react";
import RealTimeLiverLogo, { RealTimeLiverLogoProps } from "./ui/RealTimeLiverLogo";

export interface LiverIconProps extends RealTimeLiverLogoProps {
  className?: string;
  size?: number;
}

/**
 * LiverIcon (Upgraded): Anatomically accurate Medical SVG Telemetry Logo.
 * Defaults to live patient state (Health Score 71.5, ALT 85).
 */
export default function LiverIcon({
  healthScore = 71.5,
  alt = 85,
  ast = 42,
  className = "w-6 h-6",
  size,
  showPulseRing = true,
  showStatusDot = true,
  ...props
}: LiverIconProps) {
  return (
    <RealTimeLiverLogo
      healthScore={healthScore}
      alt={alt}
      ast={ast}
      className={className}
      size={size}
      showPulseRing={showPulseRing}
      showStatusDot={showStatusDot}
      {...props}
    />
  );
}
