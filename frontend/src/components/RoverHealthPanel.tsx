'use client';

import { ChevronDownIcon, ChevronUpIcon } from '@heroicons/react/24/outline';
import { useState } from 'react';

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

export default function RoverHealthPanel() {
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['Power', 'Thermal']));

  const sections: HealthSection[] = [
    {
      title: 'Power',
      metrics: [
        { name: 'Battery Level', value: 67, unit: '%', status: 'nominal', min: 0, max: 100, current: 67 },
        { name: 'MMRTG Output', value: 110, unit: 'W', status: 'nominal', min: 0, max: 125, current: 110 },
        { name: 'Power Consumption', value: 75, unit: 'W', status: 'nominal', min: 0, max: 125, current: 75 },
        { name: 'Net Power', value: '+35', unit: 'W', status: 'nominal' },
      ]
    },
    {
      title: 'Thermal',
      metrics: [
        { name: 'External Temp', value: -45, unit: '°C', status: 'nominal' },
        { name: 'Internal Temp', value: 15, unit: '°C', status: 'nominal', min: -20, max: 50, current: 15 },
        { name: 'CPU Temp', value: 32, unit: '°C', status: 'nominal', min: 0, max: 85, current: 32 },
        { name: 'Battery Temp', value: 18, unit: '°C', status: 'nominal', min: -20, max: 45, current: 18 },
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
