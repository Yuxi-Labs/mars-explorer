'use client';

import { ClockIcon, WifiIcon, ServerIcon } from '@heroicons/react/24/outline';

export default function StatusBar() {
  const missionTime = new Date().toLocaleTimeString('en-US', { hour12: false });
  
  return (
    <div className="bg-bg-primary border-t border-border px-4 py-1.5 flex items-center justify-between text-xs">
      {/* Left side */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1.5">
          <ServerIcon className="w-3.5 h-3.5 text-nominal" />
          <span className="text-gray-400">Backend:</span>
          <span className="text-red-400">Disconnected</span>
        </div>
        
        <div className="flex items-center gap-1.5">
          <WifiIcon className="w-3.5 h-3.5 text-nominal" />
          <span className="text-gray-400">Signal:</span>
          <span className="text-nominal">Strong</span>
        </div>
      </div>

      {/* Center */}
      <div className="flex items-center gap-1.5">
        <ClockIcon className="w-3.5 h-3.5 text-gray-400" />
        <span className="text-gray-400">Mission Time:</span>
        <span className="text-white font-mono">{missionTime}</span>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-2">
        <span className="text-gray-500">Sol 142</span>
        <span className="text-gray-700">|</span>
        <span className="text-gray-500">Lumen MX-1</span>
      </div>
    </div>
  );
}
