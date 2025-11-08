'use client';

import { useState } from 'react';
import { 
  BoltIcon, 
  SignalIcon, 
  MapPinIcon,
  CpuChipIcon,
  ChevronDownIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';

interface StatusDetails {
  battery: number;
  batteryTrend: string;
  mmrtgOutput: number;
  consumption: number;
  signal: string;
  nextWindow: string;
  dataQueue: number;
  latitude: number;
  longitude: number;
  elevation: number;
  heading: number;
  mode: string;
  uptime: string;
  lastCommand: string;
  temperature: number;
}

export default function StatusPopover() {
  const [isOpen, setIsOpen] = useState(false);

  const status: StatusDetails = {
    battery: 67,
    batteryTrend: '+2%/hr',
    mmrtgOutput: 110,
    consumption: 75,
    signal: 'Strong',
    nextWindow: '14:32 UTC',
    dataQueue: 3.2,
    latitude: 18.4451,
    longitude: 77.4509,
    elevation: -2540,
    heading: 135,
    mode: 'Idle',
    uptime: '142 sols, 6h 23m',
    lastCommand: 'STATUS (16:05:32)',
    temperature: -45,
  };

  return (
    <div className="relative">
      {/* Compact status indicators in menu bar */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-4 px-3 py-1.5 hover:bg-bg-tertiary rounded transition-colors text-xs"
      >
        <div className="flex items-center gap-1.5">
          <BoltIcon className="w-3.5 h-3.5 text-gray-600" />
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-nominal animate-pulse-glow" />
          <span className="text-nominal font-semibold">{status.battery}%</span>
        </div>
        
        <div className="flex items-center gap-1.5">
          <SignalIcon className="w-3.5 h-3.5 text-gray-600" />
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-nominal animate-pulse-glow" />
          <span className="text-nominal font-semibold">{status.signal}</span>
        </div>
        
        <div className="flex items-center gap-1.5">
          <MapPinIcon className="w-3.5 h-3.5 text-gray-600" />
          <span className="text-white font-semibold">{status.latitude}°N</span>
        </div>
        
        <div className="flex items-center gap-1.5">
          <CpuChipIcon className="w-3.5 h-3.5 text-gray-600" />
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-nominal animate-pulse-glow" />
          <span className="text-nominal font-semibold">{status.mode}</span>
        </div>

        <ChevronDownIcon className={`w-3 h-3 text-gray-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Detailed popup panel */}
      {isOpen && (
        <>
          {/* Backdrop */}
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setIsOpen(false)}
          />
          
          {/* Panel */}
          <div className="absolute top-full right-0 mt-1 w-96 bg-bg-secondary border border-border rounded shadow-2xl z-50 overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-3 py-2 bg-bg-primary border-b border-border">
              <h3 className="text-sm font-semibold text-white">LUMEN MX-1 STATUS</h3>
              <button onClick={() => setIsOpen(false)} className="p-1 hover:bg-bg-tertiary rounded">
                <XMarkIcon className="w-4 h-4 text-gray-400" />
              </button>
            </div>

            {/* Content */}
            <div className="p-3 space-y-3 text-xs max-h-96 overflow-y-auto">
              
              {/* Power Section */}
              <div>
                <div className="text-gray-500 uppercase tracking-wide mb-2 flex items-center gap-2">
                  <BoltIcon className="w-4 h-4" />
                  Power Systems
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-bg-primary p-2 rounded">
                    <div className="text-gray-500">Battery Level</div>
                    <div className="text-nominal font-semibold">{status.battery}% {status.batteryTrend}</div>
                  </div>
                  <div className="bg-bg-primary p-2 rounded">
                    <div className="text-gray-500">MMRTG Output</div>
                    <div className="text-white font-semibold">{status.mmrtgOutput}W</div>
                  </div>
                  <div className="bg-bg-primary p-2 rounded">
                    <div className="text-gray-500">Consumption</div>
                    <div className="text-white font-semibold">{status.consumption}W</div>
                  </div>
                  <div className="bg-bg-primary p-2 rounded">
                    <div className="text-gray-500">Net Power</div>
                    <div className="text-nominal font-semibold">+{status.mmrtgOutput - status.consumption}W</div>
                  </div>
                </div>
              </div>

              {/* Communications Section */}
              <div>
                <div className="text-gray-500 uppercase tracking-wide mb-2 flex items-center gap-2">
                  <SignalIcon className="w-4 h-4" />
                  Communications
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-bg-primary p-2 rounded">
                    <div className="text-gray-500">Signal Strength</div>
                    <div className="text-nominal font-semibold">{status.signal}</div>
                  </div>
                  <div className="bg-bg-primary p-2 rounded">
                    <div className="text-gray-500">Next Window</div>
                    <div className="text-white font-semibold">{status.nextWindow}</div>
                  </div>
                  <div className="bg-bg-primary p-2 rounded col-span-2">
                    <div className="text-gray-500">Data Queue</div>
                    <div className="text-white font-semibold">{status.dataQueue} MB</div>
                  </div>
                </div>
              </div>

              {/* Position Section */}
              <div>
                <div className="text-gray-500 uppercase tracking-wide mb-2 flex items-center gap-2">
                  <MapPinIcon className="w-4 h-4" />
                  Position & Navigation
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-bg-primary p-2 rounded">
                    <div className="text-gray-500">Latitude</div>
                    <div className="text-white font-semibold">{status.latitude}°N</div>
                  </div>
                  <div className="bg-bg-primary p-2 rounded">
                    <div className="text-gray-500">Longitude</div>
                    <div className="text-white font-semibold">{status.longitude}°E</div>
                  </div>
                  <div className="bg-bg-primary p-2 rounded">
                    <div className="text-gray-500">Elevation</div>
                    <div className="text-white font-semibold">{status.elevation}m</div>
                  </div>
                  <div className="bg-bg-primary p-2 rounded">
                    <div className="text-gray-500">Heading</div>
                    <div className="text-white font-semibold">{status.heading}°</div>
                  </div>
                </div>
              </div>

              {/* System Section */}
              <div>
                <div className="text-gray-500 uppercase tracking-wide mb-2 flex items-center gap-2">
                  <CpuChipIcon className="w-4 h-4" />
                  System Status
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-bg-primary p-2 rounded">
                    <div className="text-gray-500">Rover Mode</div>
                    <div className="text-nominal font-semibold">{status.mode}</div>
                  </div>
                  <div className="bg-bg-primary p-2 rounded">
                    <div className="text-gray-500">Temperature</div>
                    <div className="text-white font-semibold">{status.temperature}°C</div>
                  </div>
                  <div className="bg-bg-primary p-2 rounded col-span-2">
                    <div className="text-gray-500">Uptime</div>
                    <div className="text-white font-semibold">{status.uptime}</div>
                  </div>
                  <div className="bg-bg-primary p-2 rounded col-span-2">
                    <div className="text-gray-500">Last Command</div>
                    <div className="text-cyan font-mono text-[10px]">{status.lastCommand}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
