'use client';

import { useCallback, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import clsx from 'clsx';
import { formatDistanceToNow } from 'date-fns';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AdjustmentsVerticalIcon,
  ArrowTrendingDownIcon,
  ArrowTrendingUpIcon,
  BellAlertIcon,
  BoltIcon,
  CheckCircleIcon,
  ClockIcon,
  FireIcon,
  GlobeAltIcon,
  MapPinIcon,
  QueueListIcon,
  SunIcon,
  WifiIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';

import { MissionControlProvider, useMissionControl } from '@/contexts/MissionControlContext';
import type { MissionNotification } from '@/contexts/MissionControlContext';
import MissionShell from '@/components/layout/MissionShell';
import MissionTopBar from '@/components/layout/MissionTopBar';
import MissionSidebar, { MissionTabId } from '@/components/layout/MissionSidebar';
import MissionStatusBar from '@/components/layout/MissionStatusBar';
import CommandBuilder from '@/components/CommandBuilder';
import TelemetryStream from '@/components/TelemetryStream';
import Terminal from '@/components/Terminal';
import MapView from '@/components/MapView';
import RoverHealthPanel from '@/components/RoverHealthPanel';
import ToastContainer from '@/components/ToastContainer';
import type {
  AiRecommendation,
  CommandEntry,
  CommandPayload,
  KnowledgeEntry,
  LearningSample,
  RoverState,
  StatusResponse,
  TelemetryMessage,
} from '@/lib/api';

interface PanelProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}

function Panel({ title, subtitle, actions, children, className, bodyClassName }: PanelProps) {
  return (
    <section
      className={clsx(
        'flex flex-col overflow-hidden rounded-2xl border border-border/60 bg-bg-secondary/80 shadow-lg shadow-black/25 backdrop-blur',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3 border-b border-border/60 px-4 py-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-cyan-300">{title}</p>
          {subtitle && <p className="text-xs text-gray-400">{subtitle}</p>}
        </div>
        {actions}
      </div>
      <div className={clsx('flex-1 px-4 py-4', bodyClassName)}>{children}</div>
    </section>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex h-full w-full items-center justify-center rounded-xl border border-dashed border-border/40 bg-bg-primary/60 p-6 text-center text-xs text-gray-500">
      {message}
    </div>
  );
}

function TelemetryChartCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-border/60 bg-bg-primary/60 p-4">
      <p className="text-[11px] uppercase tracking-[0.3em] text-gray-500">{title}</p>
      <div className="mt-3 h-48 w-full">{children}</div>
    </div>
  );
}

const LANDING_SITE = {
  latitude: 18.4451,
  longitude: 77.4509,
};

const MARS_RADIUS_KM = 3389.5;

function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return MARS_RADIUS_KM * c * 1000; // meters
}

function formatDistance(meters: number) {
  if (!Number.isFinite(meters)) return 'No Data';
  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(2)} km`;
  }
  return `${meters.toFixed(0)} m`;
}

interface MissionMetricsProps {
  roverState: RoverState;
  connected: boolean;
  queueSize: number;
}

function MissionMetrics({ roverState, connected, queueSize }: MissionMetricsProps) {
  const sol = Math.max(1, Math.floor((roverState.uptime ?? 0) / 88775) + 1);
  const battery = roverState.power.battery_percent;
  const batteryTemp = roverState.power.battery_temp;
  const charging = roverState.power.charging;
  const netPower = roverState.power.mmrtg_output - roverState.power.consumption;
  const batteryTone = battery >= 60 ? 'text-emerald-300' : battery >= 35 ? 'text-amber-300' : 'text-red-300';
  const externalTemp = roverState.thermal.external_temp;
  const radiatorTemp = roverState.thermal.radiator_temp;
  const heatingActive = roverState.thermal.heating_active;
  const externalTempTone = externalTemp <= 20 ? 'text-emerald-300' : externalTemp <= 40 ? 'text-amber-300' : 'text-red-300';
  const lastContact = formatRelativeTime(roverState.timestamp);

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      <div className="rounded-xl border border-border/60 bg-bg-primary/60 p-4">
        <p className="text-[10px] uppercase tracking-[0.35em] text-gray-500">Battery</p>
        <p className={clsx('mt-3 text-3xl font-semibold', batteryTone)}>{battery.toFixed(0)}%</p>
        <p className="mt-2 text-xs text-gray-400">
          {charging ? 'Charging' : 'Discharging'} • Net {netPower >= 0 ? '+' : ''}{netPower.toFixed(0)} W
        </p>
        <p className="mt-1 text-xs text-gray-500">Pack temp {batteryTemp.toFixed(1)}°C • MMRTG {roverState.power.mmrtg_output.toFixed(1)} kW</p>
      </div>
      <div className="rounded-xl border border-border/60 bg-bg-primary/60 p-4">
        <p className="text-[10px] uppercase tracking-[0.35em] text-gray-500">Position</p>
        <p className="mt-3 font-mono text-lg text-cyan-200">
          {roverState.position.latitude.toFixed(3)}°, {roverState.position.longitude.toFixed(3)}°
        </p>
        <p className="mt-2 text-xs text-gray-400">Heading {roverState.position.heading.toFixed(0)}° • Elev {roverState.position.elevation.toFixed(1)}m</p>
      </div>
      <div className="rounded-xl border border-border/60 bg-bg-primary/60 p-4">
        <p className="text-[10px] uppercase tracking-[0.35em] text-gray-500">Thermal Systems</p>
        <p className={clsx('mt-3 text-3xl font-semibold', externalTempTone)}>{externalTemp.toFixed(1)}°C</p>
        <p className="mt-2 text-xs text-gray-400">Internal {roverState.thermal.internal_temp.toFixed(1)}°C</p>
        <p className="mt-1 text-xs text-gray-500">Radiator {radiatorTemp.toFixed(1)}°C • {heatingActive ? 'Heaters active' : 'Heaters idle'}</p>
      </div>
      <div className="rounded-xl border border-border/60 bg-bg-primary/60 p-4">
        <p className="text-[10px] uppercase tracking-[0.35em] text-gray-500">Rover Mode</p>
        <p className="mt-3 text-2xl font-semibold text-white">{roverState.mode.replaceAll('_', ' ')}</p>
        <p className="mt-2 text-xs text-gray-400">Last command {roverState.last_command ?? 'N/A'}</p>
      </div>
      <div className="rounded-xl border border-border/60 bg-bg-primary/60 p-4">
        <p className="text-[10px] uppercase tracking-[0.35em] text-gray-500">Deep Space Link</p>
        <p className={clsx('mt-3 text-2xl font-semibold', connected ? 'text-emerald-300' : 'text-red-300')}>
          {connected ? 'ONLINE' : 'OFFLINE'}
        </p>
        <p className="mt-2 text-xs text-gray-400">Command queue: {queueSize}</p>
        <p className="mt-1 text-xs text-gray-500">Last contact {lastContact}</p>
      </div>
      <div className="rounded-xl border border-border/60 bg-bg-primary/60 p-4">
        <p className="text-[10px] uppercase tracking-[0.35em] text-gray-500">Mission Sol</p>
        <p className="mt-3 text-3xl font-semibold text-white">{sol}</p>
        <p className="mt-2 text-xs text-gray-400">Uptime {(roverState.uptime / 3600).toFixed(1)} hrs</p>
      </div>
    </div>
  );
}

interface MissionVitalsBarProps {
  roverState: RoverState;
  connected: boolean;
  queueSize: number;
  missionClock: Date;
  networkStatus: StatusResponse | null;
  batterySeries: ChartPoint[];
}

function MissionVitalsBar({ roverState, connected, queueSize, missionClock, networkStatus, batterySeries }: MissionVitalsBarProps) {
  const battery = roverState.power.battery_percent;
  const batteryTemp = roverState.power.battery_temp;
  const charging = roverState.power.charging;
  const netPower = roverState.power.mmrtg_output - roverState.power.consumption;
  const capacityWh = 500;
  const radiatorTemp = roverState.thermal.radiator_temp;
  const heatingActive = roverState.thermal.heating_active;
  const latestBattery = batterySeries.length > 0 ? batterySeries[batterySeries.length - 1] : undefined;
  const previousBattery = batterySeries.length > 1 ? batterySeries[batterySeries.length - 2] : undefined;
  const batteryTrend = latestBattery && previousBattery && Number.isFinite(latestBattery.value) && Number.isFinite(previousBattery.value)
    ? latestBattery.value - previousBattery.value
    : null;
  const TrendIcon = batteryTrend !== null && batteryTrend < 0 ? ArrowTrendingDownIcon : ArrowTrendingUpIcon;
  const trendTone = batteryTrend === null ? 'text-gray-500' : batteryTrend >= 0 ? 'text-emerald-300' : 'text-red-300';

  const timeRemaining = (() => {
    if (netPower >= 0) return 'Charging';
    const availableWh = (battery / 100) * capacityWh;
    const hours = availableWh / Math.abs(netPower);
    if (!Number.isFinite(hours) || hours <= 0) return '<5 min';
    if (hours >= 1) return `${hours.toFixed(1)} h`;
    return `${Math.max(1, Math.round(hours * 60))} min`;
  })();

  const distance = haversineDistance(
    LANDING_SITE.latitude,
    LANDING_SITE.longitude,
    roverState.position.latitude,
    roverState.position.longitude,
  );

  const sol = Math.max(1, Math.floor((roverState.uptime ?? 0) / 88775) + 1);
  const earthTime = missionClock.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const connectionStatus = networkStatus?.status ?? (connected ? 'ONLINE' : 'OFFLINE');
  const connectionTone = connected ? 'text-emerald-300' : 'text-red-300';
  const lastContactRelative = formatRelativeTime(roverState.timestamp);
  const telemetryAge = (() => {
    if (!roverState.timestamp) {
      return '—';
    }
    const parsed = Date.parse(roverState.timestamp);
    if (Number.isNaN(parsed)) {
      return '—';
    }
    const diffSeconds = Math.max(0, Math.round((missionClock.getTime() - parsed) / 1000));
    if (diffSeconds < 60) {
      return `${diffSeconds}s`;
    }
    if (diffSeconds < 3600) {
      const minutes = Math.floor(diffSeconds / 60);
      const seconds = diffSeconds % 60;
      return `${minutes}m ${seconds.toString().padStart(2, '0')}s`;
    }
    const hours = Math.floor(diffSeconds / 3600);
    const minutes = Math.floor((diffSeconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  })();

  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      <div className="rounded-xl border border-border/60 bg-bg-primary/70 p-4">
        <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.35em] text-gray-500">
          <span>Battery</span>
          <TrendIcon className={clsx('h-4 w-4', trendTone)} />
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-3xl font-semibold text-white">{battery.toFixed(0)}%</span>
          <span className={clsx('text-xs', trendTone)}>
            {batteryTrend === null ? '—' : `${batteryTrend >= 0 ? '+' : ''}${batteryTrend.toFixed(1)}%`}
          </span>
        </div>
        <p className="mt-2 flex items-center gap-1 text-xs text-gray-400">
          <BoltIcon className="h-3.5 w-3.5 text-warning" />
          {charging ? 'Charging' : 'Discharging'} • Net {netPower >= 0 ? '+' : ''}{netPower.toFixed(0)} W
        </p>
        <p className="mt-1 flex items-center gap-1 text-xs text-gray-500">
          <ClockIcon className="h-3.5 w-3.5 text-cyan-300" />
          Reserve {timeRemaining} • Cell {batteryTemp.toFixed(1)}°C
        </p>
      </div>

      <div className="rounded-xl border border-border/60 bg-bg-primary/70 p-4">
        <p className="text-[10px] uppercase tracking-[0.35em] text-gray-500">Position</p>
        <div className="mt-2 flex flex-col gap-1">
          <span className="font-mono text-sm text-cyan-200">
            {roverState.position.latitude.toFixed(4)}°, {roverState.position.longitude.toFixed(4)}°
          </span>
          <span className="text-xs text-gray-400">Distance from landing {formatDistance(distance)}</span>
        </div>
        <p className="mt-2 flex items-center gap-1 text-[11px] text-gray-500">
          <MapPinIcon className="h-3.5 w-3.5 text-cyan-300" />
          Heading {roverState.position.heading.toFixed(0)}° • Elev {roverState.position.elevation.toFixed(0)} m
        </p>
      </div>

      <div className="rounded-xl border border-border/60 bg-bg-primary/70 p-4">
        <p className="text-[10px] uppercase tracking-[0.35em] text-gray-500">Thermal Envelope</p>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-3xl font-semibold text-white">{roverState.thermal.internal_temp.toFixed(1)}°C</span>
          <span className="text-xs text-gray-400">Δ {Math.abs(roverState.thermal.internal_temp - roverState.thermal.external_temp).toFixed(1)}°C</span>
        </div>
        <p className="mt-2 flex items-center gap-1 text-xs text-gray-400">
          <SunIcon className="h-3.5 w-3.5 text-amber-300" />
          External {roverState.thermal.external_temp.toFixed(1)}°C
        </p>
        <p className="mt-1 flex items-center gap-1 text-xs text-gray-400">
          <FireIcon className="h-3.5 w-3.5 text-rose-300" />
          Radiator {radiatorTemp.toFixed(1)}°C • {heatingActive ? 'Heaters active' : 'Heaters idle'}
        </p>
      </div>

      <div className="rounded-xl border border-border/60 bg-bg-primary/70 p-4">
        <p className="text-[10px] uppercase tracking-[0.35em] text-gray-500">Mode</p>
        <div className="mt-2 flex items-center gap-2">
          <AdjustmentsVerticalIcon className="h-5 w-5 text-cyan-300" />
          <span className="text-xl font-semibold text-white">{roverState.mode.replaceAll('_', ' ')}</span>
        </div>
        <p className="mt-2 text-xs text-gray-400">Last command {roverState.last_command ?? 'N/A'}</p>
      </div>

      <div className="rounded-xl border border-border/60 bg-bg-primary/70 p-4">
        <p className="text-[10px] uppercase tracking-[0.35em] text-gray-500">Link</p>
        <div className="mt-2 flex items-center gap-2">
          <WifiIcon className={clsx('h-5 w-5', connectionTone)} />
          <span className={clsx('text-xl font-semibold', connectionTone)}>{connectionStatus}</span>
        </div>
        <p className="mt-2 text-xs text-gray-400">Last contact {lastContactRelative}</p>
        <p className="mt-1 text-xs text-gray-500">Telemetry age {telemetryAge} • Queue {queueSize}</p>
      </div>

      <div className="rounded-xl border border-border/60 bg-bg-primary/70 p-4">
        <p className="text-[10px] uppercase tracking-[0.35em] text-gray-500">Mission Time</p>
        <div className="mt-2 flex items-center gap-2">
          <GlobeAltIcon className="h-5 w-5 text-cyan-300" />
          <span className="text-xl font-semibold text-white">Sol {sol}</span>
        </div>
        <p className="mt-2 text-xs text-gray-400">Earth {earthTime}</p>
      </div>
    </div>
  );
}

function formatRelativeTime(timestamp?: string | null) {
  if (!timestamp) return '—';
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return '—';
  return formatDistanceToNow(date, { addSuffix: true });
}

function describeCommand(command: CommandPayload): string {
  if (command.command === 'MOVE') {
    return `Move to ${command.latitude.toFixed(3)}°, ${command.longitude.toFixed(3)}°`;
  }
  if (command.command === 'MOVE_RELATIVE') {
    return `Traverse ${command.distance.toFixed(1)}m heading ${command.heading.toFixed(0)}°`;
  }
  if (command.command === 'TURN') {
    return `Rotate ${command.degrees.toFixed(0)}°`;
  }
  if (command.command === 'CAPTURE_PHOTO') {
    return `Capture photo${command.direction ? ` • ${command.direction}` : ''}`;
  }
  if (command.command === 'UPDATE_FIRMWARE') {
    return `Update firmware • ${command.component}`;
  }
  return command.command.replaceAll('_', ' ');
}

interface CommandQueueListProps {
  commands: CommandEntry[];
}

function CommandQueueList({ commands }: CommandQueueListProps) {
  const activeCommands = commands
    .filter((command) => command.status === 'queued' || command.status === 'executing')
    .sort((a, b) => {
      const priority = (status: CommandEntry['status']) => {
        switch (status) {
          case 'executing':
            return 0;
          case 'queued':
            return 1;
          case 'failed':
            return 2;
          case 'completed':
            return 3;
          case 'cancelled':
            return 4;
          default:
            return 5;
        }
      };
      const delta = priority(a.status) - priority(b.status);
      if (delta !== 0) return delta;
      return new Date(a.queued_at).getTime() - new Date(b.queued_at).getTime();
    });

  if (!activeCommands.length) {
    return <EmptyState message="Queue is clear. Awaiting next command uplink." />;
  }

  return (
    <div className="space-y-3">
      {activeCommands.map((command) => {
        const label = describeCommand(command.command);
        const statusTone = command.status === 'executing' ? 'text-blue-300' : 'text-cyan-200';
        const statusBorder = command.status === 'executing' ? 'border-blue-500/40 bg-blue-500/10' : 'border-cyan-500/40 bg-cyan-500/10';

        return (
          <article key={command.id} className="rounded-xl border border-border/60 bg-bg-primary/60 p-4">
            <header className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-mono text-white">{label}</p>
                <p className="text-[11px] uppercase tracking-wide text-gray-500">
                  Queued {formatRelativeTime(command.queued_at)}
                </p>
              </div>
              <span className={clsx('inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] uppercase tracking-wide', statusBorder, statusTone)}>
                <QueueListIcon className="h-3.5 w-3.5" />
                {command.status}
              </span>
            </header>

            <dl className="mt-3 grid grid-cols-2 gap-3 text-[11px] text-gray-400">
              <div>
                <dt className="uppercase tracking-wide text-gray-500">Started</dt>
                <dd>{command.started_at ? formatRelativeTime(command.started_at) : 'Pending window'}</dd>
              </div>
              <div>
                <dt className="uppercase tracking-wide text-gray-500">Result</dt>
                <dd>{command.result ?? 'Awaiting execution'}</dd>
              </div>
            </dl>

            <div className="mt-3 flex items-center justify-between text-[11px] text-gray-500">
              <span>ID {command.id}</span>
              <button
                type="button"
                className="rounded-full border border-border/60 px-3 py-1 tracking-wide text-gray-500 transition-colors hover:border-gray-400 disabled:opacity-40"
                disabled
                title="Cancel uplink (backend support required)"
              >
                Cancel
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}

interface CommandHistoryListProps {
  commands: CommandEntry[];
  limit?: number;
}

function CommandHistoryList({ commands, limit = 20 }: CommandHistoryListProps) {
  const history = commands
    .filter((entry) => entry.status === 'completed' || entry.status === 'failed' || entry.status === 'cancelled')
    .sort((a, b) => {
      const timeA = new Date(a.completed_at ?? a.started_at ?? a.queued_at).getTime();
      const timeB = new Date(b.completed_at ?? b.started_at ?? b.queued_at).getTime();
      return timeB - timeA;
    })
    .slice(0, limit);

  if (!history.length) {
    return <EmptyState message="No executed commands yet." />;
  }

  return (
    <div className="space-y-3">
      {history.map((entry) => {
        let statusColor = 'text-emerald-300';
        let icon = <CheckCircleIcon className="h-4 w-4" />;
        if (entry.status === 'failed') {
          statusColor = 'text-red-300';
          icon = <XMarkIcon className="h-4 w-4" />;
        } else if (entry.status === 'cancelled') {
          statusColor = 'text-amber-300';
          icon = <ClockIcon className="h-4 w-4" />;
        }

        return (
          <article key={entry.id} className="rounded-xl border border-border/60 bg-bg-primary/60 p-4">
            <header className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-mono text-white">{describeCommand(entry.command)}</p>
                <p className="text-[11px] uppercase tracking-wide text-gray-500">Completed {formatRelativeTime(entry.completed_at ?? entry.started_at)}</p>
              </div>
              <span className={clsx('inline-flex items-center gap-2 rounded-full border border-border/60 px-3 py-1 text-[11px] uppercase tracking-wide', statusColor)}>
                {icon}
                {entry.status}
              </span>
            </header>
            {(entry.result || entry.error) && (
              <p className={clsx('mt-2 text-xs', entry.error ? 'text-red-300' : 'text-emerald-200')}>
                {entry.error ?? entry.result}
              </p>
            )}
            <p className="mt-2 text-[10px] uppercase tracking-wide text-gray-500">Queued {formatRelativeTime(entry.queued_at)}</p>
          </article>
        );
      })}
    </div>
  );
}

function KnowledgeList({ entries }: { entries: KnowledgeEntry[] }) {
  if (!entries.length) {
    return <EmptyState message="Knowledge base warming up. Recent insights will appear here." />;
  }

  return (
    <div className="space-y-3">
      {entries.slice(0, 5).map((entry) => (
        <article key={entry.id} className="rounded-xl border border-border/60 bg-bg-primary/60 p-4">
          <p className="text-xs font-semibold text-white">{entry.query}</p>
          <p className="mt-2 text-xs text-gray-300 line-clamp-3">{entry.answer}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-[10px] text-gray-500">
            <span className="rounded-full border border-border/50 px-2 py-0.5">Confidence {Math.round((entry.confidence ?? 0.8) * 100)}%</span>
            {entry.tags.map((tag) => (
              <span key={tag} className="rounded-full border border-border/40 bg-bg-secondary/60 px-2 py-0.5">{tag}</span>
            ))}
            <span>{formatRelativeTime(entry.created_at)}</span>
          </div>
        </article>
      ))}
    </div>
  );
}

function LearningSamplesList({ samples }: { samples: LearningSample[] }) {
  if (!samples.length) {
    return <EmptyState message="Learning samples will populate as missions progress." />;
  }

  return (
    <div className="space-y-3">
      {samples.slice(0, 5).map((sample) => (
        <article key={sample.id} className="rounded-xl border border-border/60 bg-bg-primary/60 p-4">
          <p className="text-xs font-semibold text-white">{sample.summary}</p>
          <div className="mt-2 text-xs text-gray-400">Source: {sample.source}</div>
          <div className="mt-2 flex items-center justify-between text-[10px] text-gray-500">
            <span>{sample.processed ? 'Processed' : 'Pending analysis'}</span>
            <span>{formatRelativeTime(sample.created_at)}</span>
          </div>
        </article>
      ))}
    </div>
  );
}

interface ScienceDataPanelProps {
  knowledgeEntries: KnowledgeEntry[];
  learningSamples: LearningSample[];
}

function ScienceDataPanel({ knowledgeEntries, learningSamples }: ScienceDataPanelProps) {
  const recentKnowledge = knowledgeEntries.slice(0, 3);
  const recentSamples = learningSamples.slice(0, 3);

  if (!recentKnowledge.length && !recentSamples.length) {
    return <EmptyState message="No science telemetry received." />;
  }

  return (
    <div className="space-y-4">
      {recentKnowledge.length > 0 && (
        <section>
          <header className="mb-2 flex items-center justify-between text-[11px] uppercase tracking-wide text-gray-500">
            <span>Knowledge Highlights</span>
          </header>
          <div className="space-y-2">
            {recentKnowledge.map((entry) => (
              <article key={entry.id} className="rounded-lg border border-border/50 bg-bg-primary/60 p-3">
                <p className="text-xs font-semibold text-white line-clamp-2" title={entry.query}>{entry.query}</p>
                <p className="mt-1 text-[11px] text-gray-400 line-clamp-2">{entry.answer}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] text-gray-500">
                  <span>{formatRelativeTime(entry.created_at)}</span>
                  {entry.tags.slice(0, 2).map((tag) => (
                    <span key={tag} className="rounded-full border border-border/40 px-2 py-0.5">{tag}</span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {recentSamples.length > 0 && (
        <section>
          <header className="mb-2 flex items-center justify-between text-[11px] uppercase tracking-wide text-gray-500">
            <span>Laboratory Queue</span>
          </header>
          <div className="space-y-2">
            {recentSamples.map((sample) => (
              <article key={sample.id} className="rounded-lg border border-border/50 bg-bg-primary/60 p-3">
                <p className="text-xs font-semibold text-white line-clamp-2">{sample.summary}</p>
                <div className="mt-1 flex items-center justify-between text-[11px] text-gray-400">
                  <span>{sample.source}</span>
                  <span>{sample.processed ? 'Processed' : 'Pending'}</span>
                </div>
                <p className="mt-1 text-[10px] uppercase tracking-wide text-gray-500">Captured {formatRelativeTime(sample.created_at)}</p>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function AiRecommendationsList({ recommendations }: { recommendations: AiRecommendation[] }) {
  if (!recommendations.length) {
    return <EmptyState message="AI autonomy recommendations will surface once available." />;
  }

  return (
    <div className="space-y-3">
      {recommendations.slice(0, 5).map((item) => (
        <article key={item.id} className="rounded-xl border border-border/60 bg-bg-primary/60 p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-white">{item.recommendation}</p>
              <p className="mt-1 text-xs text-gray-400">{item.context}</p>
            </div>
            <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-[11px] uppercase tracking-wide text-emerald-200">
              {item.status}
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between text-[10px] text-gray-500">
            <span>Confidence {Math.round((item.confidence ?? 0.75) * 100)}%</span>
            <span>{formatRelativeTime(item.created_at)}</span>
          </div>
          <p className="mt-2 text-xs text-cyan-200">Suggested action: {item.action}</p>
        </article>
      ))}
    </div>
  );
}

interface ChartPoint {
  label: string;
  value: number;
}

interface PositionChartPoint {
  label: string;
  lat: number;
  lon: number;
}

interface TemperatureChartPoint {
  label: string;
  internal: number | null;
  external: number | null;
  radiator: number | null;
  battery: number | null;
}

interface PowerChartPoint {
  label: string;
  generation: number | null;
  consumption: number | null;
  net: number | null;
}

interface RoverTrackPoint {
  lat: number;
  lon: number;
  timestamp?: string;
}

interface TelemetryChartsProps {
  batterySeries: ChartPoint[];
  temperatureSeries: TemperatureChartPoint[];
  powerSeries: PowerChartPoint[];
  positionSeries: PositionChartPoint[];
}

function TelemetryCharts({ batterySeries, temperatureSeries, powerSeries, positionSeries }: TelemetryChartsProps) {
  const hasBattery = batterySeries.length > 1;
  const hasTemperature = temperatureSeries.length > 1;
  const hasPower = powerSeries.length > 1;
  const hasPosition = positionSeries.length > 1;

  if (!hasBattery && !hasTemperature && !hasPower && !hasPosition) {
    return <EmptyState message="Telemetry history is collecting. Charts will populate shortly." />;
  }

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      {hasBattery && (
        <TelemetryChartCard title="Battery State">
          <ResponsiveContainer>
            <AreaChart data={batterySeries} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="batteryGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2dd4bf" stopOpacity={0.7} />
                  <stop offset="95%" stopColor="#2dd4bf" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.2)" />
              <XAxis dataKey="label" stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} minTickGap={24} />
              <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} width={36} domain={[0, 100]} />
              <Tooltip contentStyle={{ background: '#0f172a', borderRadius: 12, border: '1px solid rgba(45,212,191,0.4)', color: '#e2e8f0' }} />
              <Area type="monotone" dataKey="value" stroke="#2dd4bf" fillOpacity={1} fill="url(#batteryGradient)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </TelemetryChartCard>
      )}

      {hasTemperature && (
        <TelemetryChartCard title="Thermal Envelope">
          <ResponsiveContainer>
            <LineChart data={temperatureSeries} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.2)" />
              <XAxis dataKey="label" stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} minTickGap={24} />
              <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} width={42} />
              <Tooltip
                contentStyle={{ background: '#0f172a', borderRadius: 12, border: '1px solid rgba(56,189,248,0.4)', color: '#e2e8f0' }}
              />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Line type="monotone" dataKey="internal" stroke="#38bdf8" strokeWidth={2} dot={false} name="Internal" />
              <Line type="monotone" dataKey="external" stroke="#f97316" strokeWidth={2} dot={false} name="External" />
              <Line type="monotone" dataKey="radiator" stroke="#a855f7" strokeWidth={2} dot={false} name="Radiator" />
              <Line type="monotone" dataKey="battery" stroke="#facc15" strokeWidth={2} dot={false} name="Battery Pack" />
            </LineChart>
          </ResponsiveContainer>
        </TelemetryChartCard>
      )}

      {hasPower && (
        <TelemetryChartCard title="Power Flow">
          <ResponsiveContainer>
            <ComposedChart data={powerSeries} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="generationGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22c55e" stopOpacity={0.6} />
                  <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="consumptionGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f97316" stopOpacity={0.6} />
                  <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.2)" />
              <XAxis dataKey="label" stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} minTickGap={24} />
              <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} width={48} />
              <Tooltip
                contentStyle={{ background: '#0f172a', borderRadius: 12, border: '1px solid rgba(34,197,94,0.4)', color: '#e2e8f0' }}
              />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Area type="monotone" dataKey="generation" stroke="#22c55e" fill="url(#generationGradient)" name="Generation" strokeWidth={2} />
              <Area type="monotone" dataKey="consumption" stroke="#f97316" fill="url(#consumptionGradient)" name="Consumption" strokeWidth={2} />
              <Line type="monotone" dataKey="net" stroke="#38bdf8" strokeWidth={2} dot={false} name="Net" />
            </ComposedChart>
          </ResponsiveContainer>
        </TelemetryChartCard>
      )}

      {hasPosition && (
        <TelemetryChartCard title="Position Drift">
          <ResponsiveContainer>
            <ScatterChart margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.2)" />
              <XAxis
                type="number"
                dataKey="lon"
                name="Longitude"
                stroke="#64748b"
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                type="number"
                dataKey="lat"
                name="Latitude"
                stroke="#64748b"
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                cursor={{ strokeDasharray: '3 3' }}
                formatter={(_, __, item) => [
                  `Lat ${item.payload.lat.toFixed(4)}°, Lon ${item.payload.lon.toFixed(4)}°`,
                  item.payload.label,
                ]}
              />
              <Scatter data={positionSeries} fill="#22d3ee" line name="Rover Track" />
            </ScatterChart>
          </ResponsiveContainer>
        </TelemetryChartCard>
      )}
    </div>
  );
}

interface NotificationsDrawerProps {
  notifications: MissionNotification[];
  onClose: () => void;
  onAcknowledge: (id: string) => void;
  onAcknowledgeAll: () => void;
}

function NotificationsDrawer({ notifications, onClose, onAcknowledge, onAcknowledgeAll }: NotificationsDrawerProps) {
  const severityPalette: Record<MissionNotification['severity'], string> = {
    info: 'border-cyan-500/40 bg-cyan-500/10 text-cyan-100',
    warning: 'border-amber-500/50 bg-amber-500/10 text-amber-100',
    critical: 'border-red-500/60 bg-red-500/10 text-red-100',
    success: 'border-emerald-500/60 bg-emerald-500/10 text-emerald-100',
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-xl flex-col border-l border-cyan-500/20 bg-bg-secondary/95 shadow-2xl shadow-cyan-500/20">
        <div className="flex items-center justify-between gap-4 border-b border-border/60 px-6 py-4">
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold text-white">
              <BellAlertIcon className="h-5 w-5 text-cyan-300" /> Mission Alerts
            </p>
            <p className="text-xs text-gray-400">Live notifications from telemetry, AI autonomy, and command uplink</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onAcknowledgeAll}
              className="rounded-lg border border-border/60 px-3 py-1 text-[11px] uppercase tracking-wide text-gray-300 transition hover:border-emerald-400 hover:text-white"
            >
              Acknowledge All
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-border/60 p-2 text-gray-300 transition hover:border-red-400 hover:text-white"
              aria-label="Close alerts"
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          {notifications.length === 0 ? (
            <EmptyState message="All systems nominal. No active notifications." />
          ) : (
            <div className="space-y-4">
              {notifications.map((notification) => (
                <article
                  key={notification.id}
                  className={clsx(
                    'rounded-2xl border px-4 py-4 text-sm transition',
                    severityPalette[notification.severity],
                    notification.acknowledged ? 'opacity-60' : 'opacity-100',
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide">{notification.title}</p>
                      <p className="mt-1 text-xs text-gray-200">{notification.description}</p>
                    </div>
                    {notification.acknowledged ? (
                      <CheckCircleIcon className="h-4 w-4 text-emerald-300" />
                    ) : (
                      <button
                        type="button"
                        onClick={() => onAcknowledge(notification.id)}
                        className="rounded-full border border-white/30 px-3 py-1 text-[10px] uppercase tracking-wide text-white/80 transition hover:border-white hover:text-white"
                      >
                        Ack
                      </button>
                    )}
                  </div>
                  <div className="mt-3 flex items-center justify-between text-[11px] text-gray-200/70">
                    <span>{notification.source.toUpperCase()}</span>
                    <span>{formatRelativeTime(notification.timestamp)}</span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function SidebarHeader({ roverState, connected }: { roverState: RoverState | null; connected: boolean }) {
  const lastContact = roverState ? formatRelativeTime(roverState.timestamp) : 'awaiting link...';

  return (
    <div className="rounded-2xl border border-border/60 bg-bg-primary/70 p-4 text-xs text-gray-400">
      <p className="text-[10px] uppercase tracking-[0.35em] text-gray-500">Mission status</p>
      <p className="mt-2 text-sm font-semibold text-white">Lumen MX-1</p>
      <div className="mt-3 flex items-center gap-2">
        <span
          className={clsx(
            'inline-flex items-center rounded-full px-3 py-1 text-[10px] uppercase tracking-wide',
            connected ? 'bg-emerald-500/10 text-emerald-200' : 'bg-red-500/10 text-red-200',
          )}
        >
          {connected ? 'Connected' : 'Offline'}
        </span>
        <span className="text-[10px] uppercase tracking-wide text-gray-500">Last contact {lastContact}</span>
      </div>
    </div>
  );
}

interface DashboardViewProps {
  roverState: RoverState;
  connected: boolean;
  queueSize: number;
  telemetryMessages: TelemetryMessage[];
  batterySeries: ChartPoint[];
  temperatureSeries: TemperatureChartPoint[];
  powerSeries: PowerChartPoint[];
  positionSeries: PositionChartPoint[];
  track: RoverTrackPoint[];
  commandQueue: CommandEntry[];
  knowledgeEntries: KnowledgeEntry[];
  learningSamples: LearningSample[];
  aiRecommendations: AiRecommendation[];
  onSendCommand: (command: CommandPayload) => Promise<void>;
  sendDisabled: boolean;
}

function DashboardView({
  roverState,
  connected,
  queueSize,
  telemetryMessages,
  batterySeries,
  temperatureSeries,
  powerSeries,
  positionSeries,
  commandQueue,
  knowledgeEntries,
  learningSamples,
  aiRecommendations,
  onSendCommand,
  sendDisabled,
  track,
}: DashboardViewProps) {
  return (
    <div className="grid gap-6 xl:grid-cols-[360px_1fr_360px]">
      <div className="space-y-6">
        <Panel title="Command Builder" subtitle="Craft uplink sequences and submit to queue" bodyClassName="space-y-4">
          <CommandBuilder onSubmit={onSendCommand} disabled={sendDisabled} />
        </Panel>
        <Panel title="Active Command Queue" subtitle="Real-time uplink pipeline" bodyClassName="max-h-[360px] overflow-y-auto pr-1">
          <CommandQueueList commands={commandQueue} />
        </Panel>
        <Panel title="Knowledge Feed" subtitle="Latest retrieved mission knowledge" bodyClassName="space-y-3">
          <KnowledgeList entries={knowledgeEntries} />
        </Panel>
      </div>

      <div className="space-y-6">
        <Panel title="Mission Metrics" subtitle="Current rover vitals and link status" bodyClassName="space-y-4">
          <MissionMetrics roverState={roverState} connected={connected} queueSize={queueSize} />
        </Panel>
        <Panel title="Telemetry Analytics" subtitle="Rolling 3-minute window" bodyClassName="space-y-4">
          <TelemetryCharts
            batterySeries={batterySeries}
            temperatureSeries={temperatureSeries}
            powerSeries={powerSeries}
            positionSeries={positionSeries}
          />
        </Panel>
        <Panel title="Telemetry Stream" subtitle="Live feed from Lumen MX-1" bodyClassName="h-72 overflow-hidden">
          <div className="h-full overflow-y-auto pr-1">
            <TelemetryStream messages={telemetryMessages} />
          </div>
        </Panel>
      </div>

      <div className="space-y-6">
        <Panel title="Mars Surface Map" subtitle="Interactive orbital basemap" bodyClassName="h-[320px] overflow-hidden rounded-xl border border-border/40 bg-black/40 p-0">
          <MapView roverState={roverState} track={track} disableInteractivity />
        </Panel>
        <Panel title="Rover Health" subtitle="Subsystem diagnostics" bodyClassName="space-y-3 overflow-y-auto pr-1">
          <RoverHealthPanel roverState={roverState} />
        </Panel>
        <Panel title="AI Autonomy" subtitle="Top recommendations" bodyClassName="space-y-3">
          <AiRecommendationsList recommendations={aiRecommendations} />
        </Panel>
        <Panel title="Learning Samples" subtitle="Mission memory assimilation" bodyClassName="space-y-3">
          <LearningSamplesList samples={learningSamples} />
        </Panel>
      </div>
    </div>
  );
}

interface OperationsViewProps {
  roverState: RoverState;
  connected: boolean;
  queueSize: number;
  commandQueue: CommandEntry[];
  telemetryMessages: TelemetryMessage[];
  batterySeries: ChartPoint[];
  temperatureSeries: TemperatureChartPoint[];
  powerSeries: PowerChartPoint[];
  positionSeries: PositionChartPoint[];
  track: RoverTrackPoint[];
  missionClock: Date;
  networkStatus: StatusResponse | null;
  knowledgeEntries: KnowledgeEntry[];
  learningSamples: LearningSample[];
  onSendCommand: (command: CommandPayload) => Promise<void>;
  sendDisabled: boolean;
  onTerminalCommand: (command: string) => void;
}

function OperationsView({
  roverState,
  connected,
  queueSize,
  commandQueue,
  telemetryMessages,
  batterySeries,
  temperatureSeries,
  powerSeries,
  positionSeries,
  track,
  missionClock,
  networkStatus,
  knowledgeEntries,
  learningSamples,
  onSendCommand,
  sendDisabled,
  onTerminalCommand,
}: OperationsViewProps) {
  return (
    <div className="grid h-full min-h-0 gap-4 xl:grid-cols-[minmax(320px,360px)_minmax(0,1fr)_minmax(320px,360px)]">
      <div className="flex h-full flex-col gap-4 overflow-hidden">
        <Panel
          title="Command Builder"
          subtitle="Construct and uplink commands"
          className="flex-[1.6] min-h-0"
          bodyClassName="flex h-full flex-col"
        >
          <CommandBuilder onSubmit={onSendCommand} disabled={sendDisabled} />
        </Panel>

        <Panel
          title="Active Command Queue"
          subtitle="Deep-space uplink pipeline"
          className="flex-1 min-h-0"
          bodyClassName="h-full overflow-y-auto pr-1"
        >
          <CommandQueueList commands={commandQueue} />
        </Panel>

        <Panel
          title="Command History"
          subtitle="Executed uplink log"
          className="flex-[0.9] min-h-0"
          actions={(
            <button
              type="button"
              className="rounded-full border border-border/60 px-3 py-1 text-[11px] uppercase tracking-wide text-gray-500 transition-colors hover:border-gray-400 disabled:opacity-40"
              disabled
              title="Export disabled until backend endpoint is available"
            >
              Export Log
            </button>
          )}
          bodyClassName="h-full overflow-y-auto pr-1"
        >
          <CommandHistoryList commands={commandQueue} />
        </Panel>
      </div>

      <div className="flex h-full flex-col gap-4 overflow-hidden">
        <Panel
          title="Critical Metrics"
          subtitle="Live rover vitals"
          className="min-h-0"
          bodyClassName="space-y-3"
        >
          <MissionVitalsBar
            roverState={roverState}
            connected={connected}
            queueSize={queueSize}
            missionClock={missionClock}
            networkStatus={networkStatus}
            batterySeries={batterySeries}
          />
        </Panel>

        <Panel
          title="Realtime Telemetry"
          subtitle="Power • Thermal • Position"
          className="flex-[1.3] min-h-0"
          bodyClassName="h-full overflow-hidden"
        >
          <TelemetryCharts
            batterySeries={batterySeries}
            temperatureSeries={temperatureSeries}
            powerSeries={powerSeries}
            positionSeries={positionSeries}
          />
        </Panel>

        <Panel
          title="Telemetry Stream"
          subtitle="Live DSN feed"
          className="flex-1 min-h-0"
          bodyClassName="flex h-full flex-col overflow-hidden"
        >
          <div className="flex-1 overflow-y-auto pr-1">
            <TelemetryStream messages={telemetryMessages} />
          </div>
        </Panel>
      </div>

      <div className="flex h-full flex-col gap-4 overflow-hidden">
        <Panel
          title="Mars Surface Map"
          subtitle="Orbital basemap with rover track"
          className="flex-[1.4] min-h-0"
          bodyClassName="h-full overflow-hidden p-0"
        >
          <MapView roverState={roverState} track={track} />
        </Panel>

        <Panel
          title="Subsystem Diagnostics"
          subtitle="Power • Thermal • Mobility"
          className="flex-1 min-h-0"
          bodyClassName="h-full overflow-hidden p-0"
        >
          <RoverHealthPanel roverState={roverState} />
        </Panel>

        <Panel
          title="Mission Terminal"
          subtitle="Engineering console"
          className="flex-[0.9] min-h-0"
          bodyClassName="flex h-full flex-col"
        >
          <Terminal onCommand={onTerminalCommand} />
        </Panel>

        <Panel
          title="Science Data"
          subtitle="Sample analyses & knowledge"
          className="flex-[0.9] min-h-0"
          bodyClassName="h-full overflow-y-auto pr-1"
        >
          <ScienceDataPanel knowledgeEntries={knowledgeEntries} learningSamples={learningSamples} />
        </Panel>
      </div>
    </div>
  );
}

interface ScienceViewProps {
  knowledgeEntries: KnowledgeEntry[];
  learningSamples: LearningSample[];
  roverState: RoverState;
  track: RoverTrackPoint[];
}

function ScienceView({ knowledgeEntries, learningSamples, roverState, track }: ScienceViewProps) {
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
      <div className="space-y-6">
        <Panel title="Knowledge Base" subtitle="Research-grade responses" bodyClassName="space-y-3">
          <KnowledgeList entries={knowledgeEntries} />
        </Panel>
        <Panel title="Learning Samples" subtitle="Context harvested for AI" bodyClassName="space-y-3">
          <LearningSamplesList samples={learningSamples} />
        </Panel>
      </div>
      <div className="space-y-6">
        <Panel title="Surface Map" subtitle="Science overlays" bodyClassName="h-[360px] overflow-hidden rounded-xl border border-border/40 bg-black/40 p-0">
          <MapView roverState={roverState} track={track} />
        </Panel>
      </div>
    </div>
  );
}

interface InsightsViewProps {
  aiRecommendations: AiRecommendation[];
  batterySeries: ChartPoint[];
  temperatureSeries: TemperatureChartPoint[];
  powerSeries: PowerChartPoint[];
  positionSeries: PositionChartPoint[];
}

function InsightsView({ aiRecommendations, batterySeries, temperatureSeries, powerSeries, positionSeries }: InsightsViewProps) {
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
      <div className="space-y-6">
        <Panel title="AI Mission Recommendations" subtitle="Autonomy assistance" bodyClassName="space-y-3">
          <AiRecommendationsList recommendations={aiRecommendations} />
        </Panel>
      </div>
      <div className="space-y-6">
        <Panel title="Telemetry Analytics" subtitle="Patterns and trends" bodyClassName="space-y-4">
          <TelemetryCharts
            batterySeries={batterySeries}
            temperatureSeries={temperatureSeries}
            powerSeries={powerSeries}
            positionSeries={positionSeries}
          />
        </Panel>
      </div>
    </div>
  );
}

function ReportsView() {
  return (
    <Panel
      title="Mission Logs"
      subtitle="Daily reports, anomalies, and exports"
      bodyClassName="space-y-4"
    >
      <EmptyState message="Automated report generation pipeline in progress. Export tools arriving soon." />
    </Panel>
  );
}

function LoadingState() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center rounded-2xl border border-dashed border-cyan-400/40 bg-bg-secondary/50 text-center">
      <div>
        <p className="text-sm font-semibold text-cyan-200">Initializing Mission Control…</p>
        <p className="mt-2 text-xs text-gray-400">Establishing link with Lumen MX-1 and synchronizing telemetry</p>
      </div>
    </div>
  );
}

function MissionControlWorkspace() {
  const {
    roverState,
    missionClock,
    connected,
    telemetryMessages,
    telemetryHistory,
    commandQueue,
    queueSize,
    knowledgeEntries,
    learningSamples,
    aiRecommendations,
    aiStatus,
    networkStatus,
    firmwareStatus,
    notifications,
    unreadNotificationCount,
    sendCommand,
    pushNotification,
    acknowledgeNotification,
    acknowledgeAll,
  } = useMissionControl();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<MissionTabId>('dashboard');
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const batterySeries = useMemo<ChartPoint[]>(() => {
    return telemetryHistory.battery.map((point) => ({
      label: new Date(point.time).toLocaleTimeString('en-US', { hour12: false, minute: '2-digit', second: '2-digit' }),
      value: Number.parseFloat(point.value.toFixed(2)),
    }));
  }, [telemetryHistory.battery]);

  const temperatureSeries = useMemo<TemperatureChartPoint[]>(() => {
    return telemetryHistory.internalTemperature.map((internalPoint, index) => {
      const label = new Date(internalPoint.time).toLocaleTimeString('en-US', { hour12: false, minute: '2-digit', second: '2-digit' });
      const externalPoint = telemetryHistory.externalTemperature[index];
      const radiatorPoint = telemetryHistory.radiatorTemperature[index];
      const batteryPoint = telemetryHistory.batteryTemperature[index];

      const internalValue = Number.isFinite(internalPoint.value)
        ? Number.parseFloat(internalPoint.value.toFixed(2))
        : null;
      const externalValue = externalPoint && Number.isFinite(externalPoint.value)
        ? Number.parseFloat(externalPoint.value.toFixed(2))
        : null;
      const radiatorValue = radiatorPoint && Number.isFinite(radiatorPoint.value)
        ? Number.parseFloat(radiatorPoint.value.toFixed(2))
        : null;
      const batteryValue = batteryPoint && Number.isFinite(batteryPoint.value)
        ? Number.parseFloat(batteryPoint.value.toFixed(2))
        : null;

      return {
        label,
        internal: internalValue,
        external: externalValue,
        radiator: radiatorValue,
        battery: batteryValue,
      };
    });
  }, [
    telemetryHistory.internalTemperature,
    telemetryHistory.externalTemperature,
    telemetryHistory.radiatorTemperature,
    telemetryHistory.batteryTemperature,
  ]);

  const powerSeries = useMemo<PowerChartPoint[]>(() => {
    return telemetryHistory.powerGeneration.map((generationPoint, index) => {
      const label = new Date(generationPoint.time).toLocaleTimeString('en-US', { hour12: false, minute: '2-digit', second: '2-digit' });
      const consumptionPoint = telemetryHistory.powerConsumption[index];
      const generation = Number.isFinite(generationPoint.value)
        ? Number.parseFloat(generationPoint.value.toFixed(2))
        : null;
      const consumption = consumptionPoint && Number.isFinite(consumptionPoint.value)
        ? Number.parseFloat(consumptionPoint.value.toFixed(2))
        : null;
      const net = generation !== null && consumption !== null
        ? Number.parseFloat((generation - consumption).toFixed(2))
        : null;
      return { label, generation, consumption, net };
    });
  }, [telemetryHistory.powerGeneration, telemetryHistory.powerConsumption]);

  const positionSeries = useMemo<PositionChartPoint[]>(() => {
    return telemetryHistory.position.map((point) => ({
      label: new Date(point.time).toLocaleTimeString('en-US', { hour12: false, minute: '2-digit', second: '2-digit' }),
      lat: Number.parseFloat(point.lat.toFixed(4)),
      lon: Number.parseFloat(point.lon.toFixed(4)),
    }));
  }, [telemetryHistory.position]);

  const roverTrack = useMemo<RoverTrackPoint[]>(() => {
    return telemetryHistory.position.map((point) => ({
      lat: point.lat,
      lon: point.lon,
      timestamp: new Date(point.time).toISOString(),
    }));
  }, [telemetryHistory.position]);

  const handleTerminalCommand = useCallback(
    (commandLine: string) => {
      pushNotification({
        id: crypto.randomUUID(),
        title: 'Terminal input received',
        description: commandLine,
        severity: 'info',
        timestamp: new Date().toISOString(),
        source: 'command',
        acknowledged: false,
      });
    },
    [pushNotification],
  );

  const topBar = (
    <MissionTopBar
      missionClock={missionClock}
      connected={connected}
      roverState={roverState}
      unreadNotifications={unreadNotificationCount}
      queueSize={queueSize}
      onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
      onOpenNotifications={() => setNotificationsOpen(true)}
      onQuickCommand={() => {
        setActiveTab('operations');
        setSidebarOpen(true);
      }}
    />
  );

  const sidebar = (
    <MissionSidebar
      activeTab={activeTab}
      onSelectTab={(tab) => {
        setActiveTab(tab);
        setSidebarOpen(false);
      }}
      header={<SidebarHeader roverState={roverState} connected={connected} />}
    />
  );

  const footer = (
    <MissionStatusBar
      connected={connected}
      roverState={roverState}
      aiStatus={aiStatus}
      networkStatus={networkStatus}
      firmwareStatus={firmwareStatus}
    />
  );

  const content = !roverState
    ? <LoadingState />
    : (() => {
        switch (activeTab) {
          case 'dashboard':
            return (
              <DashboardView
                roverState={roverState}
                connected={connected}
                queueSize={queueSize}
                telemetryMessages={telemetryMessages}
                batterySeries={batterySeries}
                temperatureSeries={temperatureSeries}
                powerSeries={powerSeries}
                positionSeries={positionSeries}
                track={roverTrack}
                commandQueue={commandQueue}
                knowledgeEntries={knowledgeEntries}
                learningSamples={learningSamples}
                aiRecommendations={aiRecommendations}
                onSendCommand={sendCommand}
                sendDisabled={!connected}
              />
            );
          case 'operations':
            return (
              <OperationsView
                roverState={roverState}
                connected={connected}
                queueSize={queueSize}
                commandQueue={commandQueue}
                telemetryMessages={telemetryMessages}
                batterySeries={batterySeries}
                temperatureSeries={temperatureSeries}
                powerSeries={powerSeries}
                positionSeries={positionSeries}
                track={roverTrack}
                missionClock={missionClock}
                networkStatus={networkStatus}
                knowledgeEntries={knowledgeEntries}
                learningSamples={learningSamples}
                onSendCommand={sendCommand}
                sendDisabled={!connected}
                onTerminalCommand={handleTerminalCommand}
              />
            );
          case 'science':
            return (
              <ScienceView
                knowledgeEntries={knowledgeEntries}
                learningSamples={learningSamples}
                roverState={roverState}
                track={roverTrack}
              />
            );
          case 'insights':
            return (
              <InsightsView
                aiRecommendations={aiRecommendations}
                batterySeries={batterySeries}
                temperatureSeries={temperatureSeries}
                powerSeries={powerSeries}
                positionSeries={positionSeries}
              />
            );
          case 'reports':
            return <ReportsView />;
          default:
            return <LoadingState />;
        }
      })();

  return (
    <MissionShell
      topBar={topBar}
      sidebar={sidebar}
      footer={footer}
      overlays={
        <>
          <ToastContainer />
          {notificationsOpen && (
            <NotificationsDrawer
              notifications={notifications}
              onClose={() => setNotificationsOpen(false)}
              onAcknowledge={acknowledgeNotification}
              onAcknowledgeAll={acknowledgeAll}
            />
          )}
        </>
      }
      isSidebarOpen={sidebarOpen}
      onSidebarToggle={() => setSidebarOpen((prev) => !prev)}
    >
      {content}
    </MissionShell>
  );
}

export default function Home() {
  return (
    <MissionControlProvider>
      <MissionControlWorkspace />
    </MissionControlProvider>
  );
}
export { MissionMetrics, MissionVitalsBar };
