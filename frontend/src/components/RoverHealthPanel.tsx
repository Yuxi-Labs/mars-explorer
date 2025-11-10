'use client';

import { ChevronDownIcon, ChevronUpIcon } from '@heroicons/react/24/outline';
import { useState } from 'react';

interface PowerSystem {
  battery_percent: number;
  mmrtg_output: number;
  consumption: number;
  battery_temp: number;
  charging: boolean;
}

interface ThermalSystem {
  internal_temp: number;
  external_temp: number;
  radiator_temp: number;
  heating_active: boolean;
}

interface RoverPosition {
  latitude: number;
  longitude: number;
  elevation: number;
  heading: number;
}

interface RoverState {
  position: RoverPosition;
  power: PowerSystem;
  thermal: ThermalSystem;
  mode: string;
  uptime: number;
  last_command: string | null;
  timestamp: string;
}

interface RoverHealthPanelProps {
  roverState: RoverState | null;
}

interface HealthMetric {
  name: string;
  value: string | number;
  unit?: string;
  status: 'nominal' | 'warning' | 'critical';
  min?: number;
  max?: number;
  current?: number;
}

interface HealthSection {
  title: string;
  metrics: HealthMetric[];
}

export default function RoverHealthPanel({ roverState }: RoverHealthPanelProps) {
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['Power', 'Thermal']));

  // Calculate metrics from real rover state
  const sections: HealthSection[] = roverState ? [
    {
      title: 'Power',
      metrics: [
        { 
          name: 'Battery Level', 
          value: Math.round(roverState.power.battery_percent), 
          unit: '%', 
          status: roverState.power.battery_percent > 40 ? 'nominal' : roverState.power.battery_percent > 20 ? 'warning' : 'critical', 
          min: 0, 
          max: 100, 
          current: roverState.power.battery_percent 
        },
        { 
          name: 'MMRTG Output', 
          value: Math.round(roverState.power.mmrtg_output), 
          unit: 'W', 
          status: 'nominal', 
          min: 0, 
          max: 125, 
          current: roverState.power.mmrtg_output 
        },
        { 
          name: 'Power Consumption', 
          value: Math.round(roverState.power.consumption), 
          unit: 'W', 
          status: 'nominal', 
          min: 0, 
          max: 125, 
          current: roverState.power.consumption 
        },
        { 
          name: 'Net Power', 
          value: `${roverState.power.mmrtg_output - roverState.power.consumption > 0 ? '+' : ''}${Math.round(roverState.power.mmrtg_output - roverState.power.consumption)}`, 
          unit: 'W', 
          status: roverState.power.mmrtg_output - roverState.power.consumption > 0 ? 'nominal' : 'warning' 
        },
        {
          name: 'Battery Temp',
          value: Math.round(roverState.power.battery_temp),
          unit: '°C',
          status: roverState.power.battery_temp > 35 ? 'warning' : roverState.power.battery_temp < -10 ? 'critical' : 'nominal',
          min: -20,
          max: 45,
          current: roverState.power.battery_temp
        },
        {
          name: 'Charging',
          value: roverState.power.charging ? 'Active' : 'Idle',
          status: 'nominal'
        },
      ]
    },
    {
      title: 'Thermal',
      metrics: [
        { 
          name: 'External Temp', 
          value: Math.round(roverState.thermal.external_temp), 
          unit: '°C', 
          status: 'nominal' 
        },
        { 
          name: 'Internal Temp', 
          value: Math.round(roverState.thermal.internal_temp), 
          unit: '°C', 
          status: roverState.thermal.internal_temp > 30 ? 'warning' : roverState.thermal.internal_temp < -10 ? 'critical' : 'nominal', 
          min: -20, 
          max: 50, 
          current: roverState.thermal.internal_temp 
        },
        {
          name: 'Radiator Temp',
          value: Math.round(roverState.thermal.radiator_temp),
          unit: '°C',
          status: 'nominal',
          min: -50,
          max: 30,
          current: roverState.thermal.radiator_temp
        },
        { 
          name: 'Heating', 
          value: roverState.thermal.heating_active ? 'Active' : 'Idle',
          status: 'nominal' 
        },
      ]
    },
    {
      title: 'Mobility',
      metrics: [
        { name: 'Wheel FL', value: 'Nominal', status: 'nominal' },
        { name: 'Wheel FR', value: 'Nominal', status: 'nominal' },
        { name: 'Wheel ML', value: 'Nominal', status: 'nominal' },
        { name: 'Wheel MR', value: 'Nominal', status: 'nominal' },
        { name: 'Wheel RL', value: 'Nominal', status: 'nominal' },
        { name: 'Wheel RR', value: 'Nominal', status: 'nominal' },
      ]
    },
    {
      title: 'Communications',
      metrics: [
        { name: 'UHF Link', value: 'Strong', status: 'nominal' },
        { name: 'Bitrate', value: 256, unit: 'kbps', status: 'nominal' },
        { name: 'Signal Quality', value: 98, unit: '%', status: 'nominal', min: 0, max: 100, current: 98 },
        { name: 'Data Queue', value: 3.2, unit: 'MB', status: 'nominal' },
      ]
    },
  ] : [
    {
      title: 'Power',
      metrics: [
        { name: 'Battery Level', value: '--', unit: '%', status: 'warning' },
        { name: 'MMRTG Output', value: '--', unit: 'W', status: 'warning' },
        { name: 'Power Consumption', value: '--', unit: 'W', status: 'warning' },
        { name: 'Net Power', value: '--', unit: 'W', status: 'warning' },
      ]
    },
    {
      title: 'Thermal',
      metrics: [
        { name: 'External Temp', value: '--', unit: '°C', status: 'warning' },
        { name: 'Internal Temp', value: '--', unit: '°C', status: 'warning' },
        { name: 'Heater Status', value: '--', status: 'warning' },
      ]
    },
  ];


  const toggleSection = (title: string) => {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      if (next.has(title)) {
        next.delete(title);
      } else {
        next.add(title);
      }
      return next;
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'nominal': return 'text-nominal';
      case 'warning': return 'text-warning';
      case 'critical': return 'text-critical';
      default: return 'text-gray-400';
    }
  };

  const getBarColor = (status: string) => {
    switch (status) {
      case 'nominal': return 'bg-nominal';
      case 'warning': return 'bg-warning';
      case 'critical': return 'bg-critical';
      default: return 'bg-gray-600';
    }
  };

  return (
    <div className="h-full bg-bg-primary flex flex-col">
      <div className="px-4 py-3 border-b border-border">
        <h3 className="text-xs font-semibold text-white uppercase tracking-wide">Rover Health</h3>
      </div>
      
      <div className="flex-1 overflow-y-auto">
        {sections.map((section) => (
          <div key={section.title} className="border-b border-border">
            <button
              onClick={() => toggleSection(section.title)}
              className="w-full px-4 py-2 flex items-center justify-between hover:bg-bg-secondary transition-colors"
            >
              <span className="text-xs font-semibold text-white">{section.title}</span>
              {expandedSections.has(section.title) ? (
                <ChevronUpIcon className="w-4 h-4 text-gray-500" />
              ) : (
                <ChevronDownIcon className="w-4 h-4 text-gray-500" />
              )}
            </button>
            
            {expandedSections.has(section.title) && (
              <div className="px-4 py-2 bg-bg-tertiary">
                {section.metrics.map((metric) => (
                  <div key={metric.name} className="py-2 border-b border-border last:border-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] text-gray-400">{metric.name}</span>
                      <span className={`text-xs font-semibold ${getStatusColor(metric.status)}`}>
                        {metric.value}{metric.unit}
                      </span>
                    </div>
                    
                    {metric.min !== undefined && metric.max !== undefined && metric.current !== undefined && (
                      <div className="relative h-1.5 bg-bg-primary rounded-full overflow-hidden">
                        <div 
                          className={`absolute top-0 left-0 h-full ${getBarColor(metric.status)} transition-all`}
                          style={{ width: `${((metric.current - metric.min) / (metric.max - metric.min)) * 100}%` }}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
