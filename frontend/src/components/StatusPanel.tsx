'use client';

import { 
  BoltIcon, 
  SignalIcon, 
  MapPinIcon,
  CpuChipIcon,
  SunIcon,
  WifiIcon
} from '@heroicons/react/24/outline';
import { useState } from 'react';

interface StatusMetric {
  label: string;
  value: string;
  unit?: string;
  status: 'nominal' | 'warning' | 'critical' | 'offline';
  icon: any;
  trend?: string;
  tooltip: string;
}

export default function StatusPanel() {
  const [hoveredMetric, setHoveredMetric] = useState<string | null>(null);

  const metrics: StatusMetric[] = [
    {
      label: 'Power',
      value: '67',
      unit: '%',
      status: 'nominal',
      icon: BoltIcon,
      trend: '+2%/hr',
      tooltip: 'Battery: 67% | MMRTG Output: 110W | Consumption: 75W | Net: +35W'
    },
    {
      label: 'Signal',
      value: 'Strong',
      status: 'nominal',
      icon: SignalIcon,
      tooltip: 'UHF Relay: Strong | Next Window: 14:32 UTC | Data Queue: 3.2 MB'
    },
    {
      label: 'Position',
      value: '18.4°N',
      status: 'nominal',
      icon: MapPinIcon,
      tooltip: 'Lat: 18.4451°N | Lon: 77.4509°E | Elevation: -2540m | Heading: 135°'
    },
    {
      label: 'Thermal',
      value: '-45°C',
      status: 'nominal',
      icon: SunIcon,
      tooltip: 'External: -45°C | Internal: 15°C | Heaters: Active | Status: Nominal'
    },
    {
      label: 'Systems',
      value: 'Nominal',
      status: 'nominal',
      icon: CpuChipIcon,
      tooltip: 'CPU: 23% | Memory: 45% | Storage: 62% | All Systems: Operational'
    },
    {
      label: 'Comms',
      value: 'Active',
      status: 'nominal',
      icon: WifiIcon,
      tooltip: 'Link: Active | Bitrate: 256 kbps | Latency: 12m 34s | Quality: Excellent'
    },
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'nominal': return 'text-nominal';
      case 'warning': return 'text-warning';
      case 'critical': return 'text-critical';
      case 'offline': return 'text-gray-600';
      default: return 'text-white';
    }
  };

  const getIndicatorColor = (status: string) => {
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
