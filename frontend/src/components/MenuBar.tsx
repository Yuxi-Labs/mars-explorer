'use client';

import { Cog6ToothIcon, BellIcon, QuestionMarkCircleIcon } from '@heroicons/react/24/outline';
import RoverIcon from './RoverIcon';

export default function MenuBar() {
  return (
    <div className="bg-bg-primary border-b border-border px-3 py-2 flex items-center justify-between">
      {/* Left - App branding and main menu */}
      <div className="flex items-center gap-3">
        <RoverIcon className="w-5 h-5 text-mars" />
        <span className="text-white font-bold text-sm tracking-wide">MARS EXPLORER</span>
        <div className="h-4 w-px bg-border mx-1" />
        <button className="px-3 py-1 text-xs text-gray-400 hover:text-white hover:bg-bg-tertiary rounded transition-colors">
          File
        </button>
        <button className="px-3 py-1 text-xs text-gray-400 hover:text-white hover:bg-bg-tertiary rounded transition-colors">
          View
        </button>
        <button className="px-3 py-1 text-xs text-gray-400 hover:text-white hover:bg-bg-tertiary rounded transition-colors">
          Mission
        </button>
        <button className="px-3 py-1 text-xs text-gray-400 hover:text-white hover:bg-bg-tertiary rounded transition-colors">
          Help
        </button>
      </div>

      {/* Center - Mission info */}
      <div className="flex items-center gap-2 text-xs">
        <span className="text-gray-500">Lumen MX-1</span>
        <span className="text-gray-700">|</span>
        <span className="text-gray-500">Sol 142</span>
      </div>

      {/* Right - Actions */}
      <div className="flex items-center gap-2">
        <button className="p-1.5 text-gray-400 hover:text-white hover:bg-bg-tertiary rounded transition-colors">
          <BellIcon className="w-4 h-4" />
        </button>
        <button className="p-1.5 text-gray-400 hover:text-white hover:bg-bg-tertiary rounded transition-colors">
          <QuestionMarkCircleIcon className="w-4 h-4" />
        </button>
        <button className="p-1.5 text-gray-400 hover:text-white hover:bg-bg-tertiary rounded transition-colors">
          <Cog6ToothIcon className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
