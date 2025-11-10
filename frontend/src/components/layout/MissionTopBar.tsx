"use client";

import { BellAlertIcon, Bars3Icon, CloudArrowUpIcon, PaperAirplaneIcon, SignalIcon } from "@heroicons/react/24/outline";
import { format } from "date-fns";
import { RoverState } from "@/lib/api";
import clsx from "clsx";

interface MissionTopBarProps {
  missionClock: Date;
  connected: boolean;
  roverState: RoverState | null;
  unreadNotifications: number;
  queueSize: number;
  onToggleSidebar: () => void;
  onOpenNotifications: () => void;
  onQuickCommand: () => void;
}

export default function MissionTopBar({
  missionClock,
  connected,
  roverState,
  unreadNotifications,
  queueSize,
  onToggleSidebar,
  onOpenNotifications,
  onQuickCommand,
}: MissionTopBarProps) {
  const formattedClock = format(missionClock, "MMM d yyyy • HH:mm:ss 'UTC'");
  const missionSol = roverState ? Math.floor((roverState.uptime ?? 0) / 88775) + 1 : 1;
  const menuItems = ["File", "View", "Systems", "Science", "Telemetry", "Logs", "Help"];

  return (
    <div className="space-y-2 bg-bg-secondary/95 px-4 py-3 backdrop-blur lg:px-6">
      <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-[0.35em] text-gray-400">
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="rounded-lg border border-border/60 p-2 text-gray-300 transition hover:border-cyan-400 hover:text-white focus-visible:border-cyan-400 lg:hidden"
            onClick={onToggleSidebar}
            aria-label="Toggle navigation"
            title="Toggle navigation drawer"
          >
            <Bars3Icon className="h-5 w-5" />
          </button>
          <span>Lumen MX-1 // Mars Surface Ops</span>
        </div>
        <nav className="hidden flex-1 items-center justify-end gap-2 md:flex">
          {menuItems.map((item) => (
            <button
              key={item}
              type="button"
              className="rounded-lg border border-transparent px-3 py-1 text-[11px] font-medium uppercase tracking-[0.3em] text-gray-400 transition hover:border-cyan-400/70 hover:text-white"
              title={`Open ${item} menu`}
            >
              {item}
            </button>
          ))}
        </nav>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:items-center">
        <div className="flex items-center gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-gray-400">Mission Control Console</p>
            <p className="text-lg font-semibold text-white">Lumen MX-1 Mission Deck</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-sm text-gray-300 md:justify-center">
          <span
            className={clsx(
              "flex items-center gap-2 rounded-full border px-3 py-1",
              connected ? "border-emerald-500/60 text-emerald-300" : "border-red-500/60 text-red-300",
            )}
            title={connected ? "Deep Space Network link nominal" : "Deep Space Network link lost"}
          >
            <SignalIcon className="h-4 w-4" />
            {connected ? "Deep Space Network: LINKED" : "Deep Space Network: LOST"}
          </span>
          <span
            className="hidden md:inline-flex items-center gap-2 rounded-full border border-border/60 px-3 py-1 text-gray-400"
            title="Current Mars sol derived from rover uptime"
          >
            <CloudArrowUpIcon className="h-4 w-4" />
            {`Sol ${missionSol}`}
          </span>
          <span
            className="hidden md:inline-flex items-center gap-2 rounded-full border border-border/60 px-3 py-1 text-gray-400"
            title="Commands pending uplink"
          >
            Queue: <strong className="font-semibold text-white">{queueSize}</strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 md:justify-end">
          <div className="text-right text-xs text-gray-400">
            <p className="font-mono text-sm text-cyan-300" title="Coordinated Universal Time">{formattedClock}</p>
            <p title="Live cadence: telemetry samples processed every 2 seconds">Telemetry cadence every 2s • Autonomous safety engaged</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="relative rounded-lg border border-border/70 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-gray-200 transition hover:border-cyan-400 hover:text-white"
              onClick={onOpenNotifications}
              title="Open mission alerts drawer"
            >
              <BellAlertIcon className="mr-2 inline h-4 w-4" />
              Alerts
              {unreadNotifications > 0 && (
                <span className="absolute -right-2 -top-2 inline-flex h-5 min-w-[1.5rem] items-center justify-center rounded-full bg-red-500 text-xs font-bold text-white" aria-label={`${unreadNotifications} unread alerts`}>
                  {unreadNotifications > 9 ? "9+" : unreadNotifications}
                </span>
              )}
            </button>

            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-cyan-500/90 to-blue-600/90 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white shadow-lg shadow-cyan-500/20 transition hover:from-cyan-400 hover:to-blue-500"
              onClick={onQuickCommand}
              title="Jump to command panel"
            >
              <PaperAirplaneIcon className="h-4 w-4" />
              Quick Command
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
