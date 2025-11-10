'use client';

import { useMemo, useState } from 'react';
import type { ComponentType, SVGProps } from 'react';
import {
  BoltIcon,
  SignalIcon,
  MapPinIcon,
  CpuChipIcon,
  SunIcon,
  WifiIcon,
} from '@heroicons/react/24/outline';
import type { RoverState } from '@/lib/api';

type StatusLevel = 'nominal' | 'warning' | 'critical' | 'offline';

interface StatusMetric {
  label: string;
  value: string;
  unit?: string;
  status: StatusLevel;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  trend?: string;
  tooltip: string;
}

interface StatusPanelProps {
  roverState: RoverState | null;
  connected: boolean;
}

export default function StatusPanel({ roverState, connected }: StatusPanelProps) {
  const [hoveredMetric, setHoveredMetric] = useState<string | null>(null);

  const metrics = useMemo<StatusMetric[]>(() => {
    if (!roverState) {
      return [
        {
          label: 'Power',
          value: '--',
          unit: '%',
          status: 'offline',
          icon: BoltIcon,
          tooltip: 'Waiting for telemetry...',
        },
        {
          label: 'Signal',
          value: 'Offline',
          status: 'offline',
          icon: SignalIcon,
          tooltip: 'Connecting to rover...',
        },
        {
          label: 'Position',
          value: '--',
          status: 'offline',
          icon: MapPinIcon,
          tooltip: 'Waiting for position data...',
        },
        {
          label: 'Thermal',
          value: '--',
          status: 'offline',
          icon: SunIcon,
          tooltip: 'Waiting for thermal data...',
        },
        {
          label: 'Systems',
          value: 'Offline',
          status: 'offline',
          icon: CpuChipIcon,
          tooltip: 'Connecting...',
        },
        {
          label: 'Comms',
          value: 'Offline',
          status: 'offline',
          icon: WifiIcon,
          tooltip: 'Not connected',
        },
      ];
    }

    const powerLevel = roverState.power.battery_percent;
    const powerStatus: StatusLevel = powerLevel > 40 ? 'nominal' : powerLevel > 20 ? 'warning' : 'critical';
    const systemMode = roverState.mode;
    const systemStatus: StatusLevel = ['Idle', 'Moving'].includes(systemMode) ? 'nominal' : systemMode === 'SafeMode' ? 'critical' : 'warning';

    return [
    {
      label: 'Power',
      value: roverState.power.battery_percent.toFixed(0),
      unit: '%',
      status: powerStatus,
      icon: BoltIcon,
      trend: roverState.power.charging ? '+charging' : '-drain',
      tooltip: `Battery: ${roverState.power.battery_percent.toFixed(1)}% | MMRTG: ${roverState.power.mmrtg_output}W | Consumption: ${roverState.power.consumption.toFixed(0)}W`
    },
    {
      label: 'Signal',
      value: connected ? 'Strong' : 'Offline',
      status: connected ? 'nominal' : 'offline',
      icon: SignalIcon,
      tooltip: connected ? 'Connection: Active | Telemetry: Streaming' : 'Connection: Lost'
    },
    {
      label: 'Position',
      value: `${roverState.position.latitude.toFixed(1)}°N`,
      status: 'nominal',
      icon: MapPinIcon,
      tooltip: `Lat: ${roverState.position.latitude.toFixed(4)}°N | Lon: ${roverState.position.longitude.toFixed(4)}°E | Elevation: ${roverState.position.elevation.toFixed(0)}m | Heading: ${roverState.position.heading.toFixed(0)}°`
    },
    {
      label: 'Thermal',
      value: `${roverState.thermal.external_temp.toFixed(0)}°C`,
      status: 'nominal',
      icon: SunIcon,
      tooltip: `External: ${roverState.thermal.external_temp.toFixed(1)}°C | Internal: ${roverState.thermal.internal_temp.toFixed(1)}°C | Heaters: ${roverState.thermal.heating_active ? 'Active' : 'Standby'}`
    },
    {
      label: 'Systems',
      value: roverState.mode,
      status: systemStatus,
      icon: CpuChipIcon,
      tooltip: `Mode: ${roverState.mode} | Uptime: ${Math.floor(roverState.uptime / 3600)}h ${Math.floor((roverState.uptime % 3600) / 60)}m`
    },
    {
      label: 'Comms',
      value: connected ? 'Active' : 'Offline',
      status: connected ? 'nominal' : 'offline',
      icon: WifiIcon,
      tooltip: connected ? 'WebSocket: Connected | REST: Active' : 'Connection: Offline'
    },
    ];
  }, [connected, roverState]);

  const getStatusColor = (status: StatusLevel) => {
    switch (status) {
      case 'nominal': return 'text-nominal';
      case 'warning': return 'text-warning';
      case 'critical': return 'text-critical';
      case 'offline': return 'text-gray-600';
      default: return 'text-white';
    }
  };

  const getIndicatorColor = (status: StatusLevel) => {
    switch (status) {
      case 'nominal': return 'bg-nominal';
      case 'warning': return 'bg-warning';
      case 'critical': return 'bg-critical';
      case 'offline': return 'bg-gray-600';
      default: return 'bg-gray-600';
    }
  };

  return (
    <div className="bg-bg-secondary border-b border-border">
      <div className="flex items-center justify-between px-4 py-2">
        {metrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <div 
              key={metric.label} 
              className="relative flex items-center gap-2 group cursor-help"
              onMouseEnter={() => setHoveredMetric(metric.label)}
              onMouseLeave={() => setHoveredMetric(null)}
            >
              <Icon className="w-4 h-4 text-gray-600" />
              <span className="text-[10px] text-gray-500 uppercase tracking-wide">{metric.label}</span>
              <span className={`inline-block w-1.5 h-1.5 rounded-full ${getIndicatorColor(metric.status)} ${metric.status === 'nominal' ? 'animate-pulse-glow' : ''}`} />
              <span className={`text-xs font-semibold ${getStatusColor(metric.status)}`}>
                {metric.value}{metric.unit}
              </span>
              {metric.trend && (
                <span className="text-[10px] text-gray-600">{metric.trend}</span>
              )}
              
              {/* Tooltip */}
              {hoveredMetric === metric.label && (
                <div className="absolute top-full left-0 mt-2 z-50 w-64 bg-bg-primary border border-border rounded shadow-2xl p-3">
                  <div className="text-xs text-white font-semibold mb-1">{metric.label} Details</div>
                  <div className="text-[10px] text-gray-400 leading-relaxed">
                    {metric.tooltip}
                  </div>
                  <div className="mt-2 pt-2 border-t border-border">
                    <div className="text-[10px] text-gray-600">
                      Status: <span className={getStatusColor(metric.status)}>{metric.status.toUpperCase()}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
