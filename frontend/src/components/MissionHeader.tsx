'use client';

import { RocketLaunchIcon } from '@heroicons/react/24/outline';

export default function MissionHeader() {
  return (
    <div className="mission-header">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <RocketLaunchIcon className="w-8 h-8 text-mars" />
          <div>
            <h1 className="mission-header__title">MARS EXPLORER</h1>
            <p className="mission-header__subtitle">Mission Control — Lumen MX-1</p>
          </div>
        </div>
        <div className="text-right">
          <div className="text-xs text-gray-500 uppercase tracking-wider">Mission Sol</div>
          <div className="text-2xl font-bold text-white">142</div>
        </div>
      </div>
    </div>
  );
}
