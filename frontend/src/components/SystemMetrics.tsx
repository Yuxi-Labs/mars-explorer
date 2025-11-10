'use client';

import { BoltIcon, FireIcon, MapPinIcon, SignalIcon } from '@heroicons/react/24/outline';

interface SystemMetricsProps {
  battery: number;
  batteryCharging: boolean;
  internalTemp: number;
  externalTemp: number;
  latitude: number;
  longitude: number;
  elevation: number;
  connected: boolean;
  messageCount: number;
}

export default function SystemMetrics({
  battery,
  batteryCharging,
  internalTemp,
  externalTemp,
  latitude,
  longitude,
  elevation,
  connected,
  messageCount
}: SystemMetricsProps) {
  return (
    <div className="bg-bg-secondary border border-border rounded-lg overflow-hidden">
      <div className="px-4 py-2.5 border-b border-border">
        <h3 className="text-xs font-bold text-white uppercase tracking-wide">System Metrics</h3>
      </div>
      
      <div className="p-4 space-y-4">
        {/* Battery */}
        <div>
          <div className="flex items-center gap-2 mb-1">
            <BoltIcon className="w-3.5 h-3.5 text-gray-400" />
            <p className="text-[10px] text-gray-400 uppercase">Battery Level</p>
          </div>
          <div className="h-2 bg-bg-tertiary rounded overflow-hidden">
            <div 
              className={`h-full transition-all ${battery > 50 ? 'bg-nominal' : battery > 20 ? 'bg-warning' : 'bg-critical'}`}
              style={{ width: `${battery}%` }}
            />
          </div>
          <div className="flex items-center justify-between mt-1">
            <p className="text-xs text-gray-500">{battery.toFixed(1)}%</p>
            {batteryCharging && (
              <p className="text-xs text-nominal">⚡ Charging</p>
            )}
          </div>
        </div>

        {/* Temperature */}
        <div>
          <div className="flex items-center gap-2 mb-2">
            <FireIcon className="w-3.5 h-3.5 text-gray-400" />
            <p className="text-[10px] text-gray-400 uppercase">Temperature</p>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-500">Internal</span>
              <span className="text-sm text-white font-mono">{internalTemp.toFixed(0)}°C</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-500">External</span>
              <span className="text-sm text-info font-mono">{externalTemp.toFixed(0)}°C</span>
            </div>
          </div>
        </div>

        {/* Position */}
        <div>
          <div className="flex items-center gap-2 mb-2">
            <MapPinIcon className="w-3.5 h-3.5 text-gray-400" />
            <p className="text-[10px] text-gray-400 uppercase">Position</p>
          </div>
          <p className="text-xs text-white font-mono">
            {latitude.toFixed(4)}°, {longitude.toFixed(4)}°
          </p>
          <p className="text-xs text-gray-500 mt-1">Elevation: {elevation.toFixed(0)}m</p>
        </div>

        {/* Connection */}
        <div>
          <div className="flex items-center gap-2 mb-2">
            <SignalIcon className="w-3.5 h-3.5 text-gray-400" />
            <p className="text-[10px] text-gray-400 uppercase">Connection</p>
          </div>
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${connected ? 'bg-nominal' : 'bg-critical'}`} />
            <span className="text-xs text-white">{connected ? 'Connected' : 'Disconnected'}</span>
          </div>
          <p className="text-xs text-gray-500 mt-1">Messages: {messageCount}</p>
        </div>
      </div>
    </div>
  );
}
