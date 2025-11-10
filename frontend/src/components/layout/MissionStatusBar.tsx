"use client";

import { Cog8ToothIcon, CpuChipIcon, FireIcon, SignalIcon, WifiIcon } from "@heroicons/react/24/outline";
import { RoverState, StatusResponse } from "@/lib/api";
import clsx from "clsx";
import type { ComponentType, ReactNode, SVGProps } from "react";

interface MissionStatusBarProps {
  connected: boolean;
  roverState: RoverState | null;
  aiStatus: StatusResponse | null;
  networkStatus: StatusResponse | null;
  firmwareStatus: StatusResponse | null;
}

const StatusPill = ({
  icon: Icon,
  iconNode,
  label,
  value,
  variant = "default",
  tooltip,
}: {
  icon?: ComponentType<SVGProps<SVGSVGElement>>;
  iconNode?: ReactNode;
  label: string;
  value: string;
  variant?: "default" | "warning" | "critical" | "success";
  tooltip?: string;
}) => {
  const palette = {
    default: "border-border/60 bg-bg-secondary text-gray-300",
    warning: "border-amber-500/60 bg-amber-500/10 text-amber-200",
    critical: "border-red-500/60 bg-red-500/10 text-red-200",
    success: "border-emerald-500/60 bg-emerald-500/10 text-emerald-300",
  } as const;

  return (
    <div className={clsx("flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs", palette[variant])} title={tooltip}>
      {iconNode ?? (Icon ? <Icon className="h-4 w-4" /> : null)}
      <span className="font-semibold uppercase tracking-wide">{label}</span>
      <span className="font-mono text-sm text-white">{value}</span>
    </div>
  );
};

function BatteryGlyph({ percent }: { percent: number | null }) {
  if (percent === null) {
    return (
      <svg viewBox="0 0 28 14" className="h-4 w-6 text-gray-400" aria-hidden="true">
        <rect x="1" y="3" width="20" height="8" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <rect x="22" y="6" width="4" height="2" rx="1" fill="currentColor" />
      </svg>
    );
  }

  const clamped = Math.max(0, Math.min(100, percent));
  const fillWidth = (clamped / 100) * 20;
  const fillColour = clamped >= 60 ? "#34d399" : clamped >= 35 ? "#fbbf24" : "#f87171";

  return (
    <svg viewBox="0 0 28 14" className="h-4 w-6" aria-hidden="true">
      <rect x="1" y="3" width="20" height="8" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <rect x="22" y="6" width="4" height="2" rx="1" fill="currentColor" opacity={0.7} />
      <rect x="1.8" y="3.8" width={fillWidth} height="6.4" rx="1.6" fill={fillColour} />
    </svg>
  );
}

export default function MissionStatusBar({ connected, roverState, aiStatus, networkStatus, firmwareStatus }: MissionStatusBarProps) {
  const batteryLevelPercent = roverState ? roverState.power.battery_percent : null;
  const batteryLevel = batteryLevelPercent !== null ? `${batteryLevelPercent.toFixed(0)}%` : "--";
  const tempExternal = roverState
    ? `${roverState.thermal.external_temp.toFixed(0)}°C / ${roverState.thermal.radiator_temp.toFixed(0)}°C`
    : "--";
  const thermalVariant = roverState?.thermal.heating_active ? "warning" : "default";
  const network = networkStatus?.status ?? (connected ? "Online" : "Offline");
  const ai = aiStatus?.status ?? "Ready";
  const firmware = firmwareStatus?.status ?? "Nominal";
  const batteryTooltip = roverState
    ? `Pack ${roverState.power.battery_temp.toFixed(1)}°C • ${roverState.power.charging ? "Charging" : "Discharging"}`
    : "Dynamic state of charge";
  const thermalTooltip = roverState
    ? `Internal ${roverState.thermal.internal_temp.toFixed(1)}°C • Heaters ${roverState.thermal.heating_active ? "active" : "idle"}`
    : "Thermal control telemetry";

  const batteryVariant = (() => {
    if (batteryLevelPercent === null) return "default";
    if (batteryLevelPercent <= 15) return "critical";
    if (batteryLevelPercent <= 35) return "warning";
    return "success";
  })();

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2 text-[11px] sm:text-xs md:px-6">
      <div className="flex flex-wrap items-center gap-2 text-gray-400">
        <StatusPill
          icon={SignalIcon}
          label="Link"
          value={connected ? "CONNECTED" : "OFFLINE"}
          variant={connected ? "success" : "critical"}
          tooltip={connected ? "Deep Space Network link confirmed" : "Awaiting Deep Space Network relay"}
        />
        <StatusPill
          icon={WifiIcon}
          label="Network"
          value={network.toUpperCase()}
          variant="default"
          tooltip="Internal mission control network status"
        />
        <StatusPill
          icon={CpuChipIcon}
          label="AI"
          value={ai.toUpperCase()}
          variant="default"
          tooltip="Autonomy service heartbeat"
        />
        <StatusPill
          iconNode={<BatteryGlyph percent={batteryLevelPercent} />}
          label="Battery"
          value={batteryLevel}
          variant={batteryVariant}
          tooltip={batteryTooltip}
        />
        <StatusPill
          icon={FireIcon}
          label="Thermal"
          value={tempExternal}
          variant={thermalVariant}
          tooltip={thermalTooltip}
        />
        <StatusPill
          icon={Cog8ToothIcon}
          label="Firmware"
          value={firmware.toUpperCase()}
          variant="default"
          tooltip="Latest firmware status report"
        />
      </div>
      <p className="text-gray-500">Mars Explorer Mission Control • Designed for continuous operations</p>
    </div>
  );
}
