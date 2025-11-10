"use client";

import { ReactNode, useMemo, useState } from "react";
import {
  ChartBarIcon,
  Cog6ToothIcon,
  CommandLineIcon,
  CursorArrowRippleIcon,
  MapIcon,
} from "@heroicons/react/24/outline";
import clsx from "clsx";

export type MissionTabId = "dashboard" | "operations" | "science" | "insights" | "reports";

interface SidebarTab {
  id: MissionTabId;
  label: string;
  description: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
}

interface MissionSidebarProps {
  activeTab: MissionTabId;
  onSelectTab: (id: MissionTabId) => void;
  header?: ReactNode;
}

const DEFAULT_TABS: SidebarTab[] = [
  { id: "dashboard", label: "Mission Overview", description: "Live telemetry, map overlays, and system vitals", icon: ChartBarIcon },
  { id: "operations", label: "Operations", description: "Command queue, terminal access, and uplink tasks", icon: CommandLineIcon },
  { id: "science", label: "Science & Memory", description: "Knowledge entries, learning samples, and AI memory", icon: MapIcon },
  { id: "insights", label: "AI Insights", description: "Autonomy recommendations and analytics", icon: CursorArrowRippleIcon },
  { id: "reports", label: "Mission Logs", description: "Daily reports, anomalies, and export tools", icon: Cog6ToothIcon },
];

export default function MissionSidebar({ activeTab, onSelectTab, header }: MissionSidebarProps) {
  const [telemetryFilters, setTelemetryFilters] = useState({
    power: true,
    thermal: true,
    navigation: true,
    communications: true,
  });
  const [mapOverlay, setMapOverlay] = useState<"topography" | "hazards" | "science">("topography");
  const [autoAck, setAutoAck] = useState(true);

  const tabs = useMemo(() => DEFAULT_TABS, []);

  return (
    <div className="flex h-full flex-col gap-6 p-6 text-sm text-gray-200">
      <div className="space-y-2">
        {header}
        <p className="text-xs uppercase tracking-[0.3em] text-gray-500">Navigation</p>
        <nav className="space-y-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={clsx(
                  "group flex w-full flex-col gap-1 rounded-lg border px-3 py-3 text-left transition",
                  isActive
                    ? "border-cyan-500/80 bg-cyan-500/10 text-white"
                    : "border-transparent bg-bg-primary/40 text-gray-300 hover:border-cyan-500/40 hover:bg-cyan-500/5",
                )}
              >
                <span className="flex items-center gap-2 text-sm font-semibold">
                  <Icon className="h-5 w-5 text-cyan-300 group-hover:text-cyan-200" />
                  {tab.label}
                </span>
                <span className="text-xs text-gray-500 group-hover:text-gray-300">
                  {tab.description}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-4 rounded-lg border border-border/60 bg-bg-primary/70 p-4">
        <h3 className="text-xs font-semibold uppercase tracking-[0.3em] text-gray-400">Telemetry Filters</h3>
        <div className="space-y-3 text-xs">
          {Object.entries(telemetryFilters).map(([key, value]) => (
            <label key={key} className="flex items-center justify-between gap-2">
              <span className="capitalize text-gray-300">{key}</span>
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-border/70 bg-bg-primary text-cyan-400 focus:ring-cyan-500"
                checked={value}
                onChange={(event) =>
                  setTelemetryFilters((prev) => ({
                    ...prev,
                    [key]: event.target.checked,
                  }))
                }
              />
            </label>
          ))}
        </div>
      </div>

      <div className="space-y-4 rounded-lg border border-border/60 bg-bg-primary/70 p-4">
        <h3 className="text-xs font-semibold uppercase tracking-[0.3em] text-gray-400">Map Overlays</h3>
        <div className="grid gap-2 text-xs text-gray-300">
          {[
            { value: "topography", label: "Elevation & terrain" },
            { value: "hazards", label: "Hazard detection" },
            { value: "science", label: "Science targets" },
          ].map((option) => (
            <label key={option.value} className="flex items-center gap-2 rounded border border-transparent px-2 py-1 hover:border-cyan-500/40">
              <input
                type="radio"
                name="map-overlay"
                value={option.value}
                checked={mapOverlay === option.value}
                onChange={() => setMapOverlay(option.value as typeof mapOverlay)}
                className="h-3.5 w-3.5 text-cyan-400 focus:ring-cyan-500"
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="mt-auto space-y-4 rounded-lg border border-border/60 bg-bg-primary/70 p-4 text-xs text-gray-400">
        <div className="flex items-center justify-between gap-2">
          <span>Auto-acknowledge nominal events</span>
          <button
            type="button"
            className={clsx(
              "relative h-5 w-10 rounded-full border border-border/60 transition", 
              autoAck ? "bg-cyan-500/70" : "bg-bg-secondary",
            )}
            onClick={() => setAutoAck((prev) => !prev)}
            aria-pressed={autoAck}
          >
            <span
              className={clsx(
                "absolute top-0.5 h-4 w-4 rounded-full bg-white transition-transform",
                autoAck ? "translate-x-5" : "translate-x-0.5",
              )}
            />
          </button>
        </div>
        <p className="text-[11px] text-gray-500">
          Mission Control UI • JPL-inspired design • Tailwind responsive grid. Built for continuous operations.
        </p>
      </div>
    </div>
  );
}
