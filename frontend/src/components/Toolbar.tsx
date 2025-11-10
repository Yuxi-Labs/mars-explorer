'use client';

import { 
  HomeIcon, 
  ChartBarIcon, 
  MapIcon, 
  Cog6ToothIcon, 
  HeartIcon,
  ClockIcon,
  CameraIcon,
  BeakerIcon
} from '@heroicons/react/24/outline';

type View = 'overview' | 'telemetry' | 'navigation' | 'operations' | 'health' | 'timeline' | 'media' | 'science';

interface ToolbarProps {
  currentView: View;
  onViewChange: (view: View) => void;
}

const VIEWS = [
  { id: 'overview' as View, label: 'Overview', icon: HomeIcon },
  { id: 'telemetry' as View, label: 'Telemetry', icon: ChartBarIcon },
  { id: 'navigation' as View, label: 'Navigation', icon: MapIcon },
  { id: 'operations' as View, label: 'Operations', icon: Cog6ToothIcon },
  { id: 'health' as View, label: 'Health', icon: HeartIcon },
  { id: 'timeline' as View, label: 'Timeline', icon: ClockIcon },
  { id: 'media' as View, label: 'Media', icon: CameraIcon },
  { id: 'science' as View, label: 'Science', icon: BeakerIcon },
];

export default function Toolbar({ currentView, onViewChange }: ToolbarProps) {
  return (
    <div className="bg-bg-secondary border-b border-border px-3 py-2">
      <div className="flex gap-1">
        {VIEWS.map((view) => {
          const Icon = view.icon;
          return (
            <button
              key={view.id}
              onClick={() => onViewChange(view.id)}
              className={`
                flex items-center gap-2 px-3 py-2 rounded text-xs font-semibold transition-all
                ${currentView === view.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-bg-tertiary text-gray-400 hover:bg-border hover:text-gray-300'
                }
              `}
              title={view.label}
            >
              <Icon className="w-4 h-4" />
              <span className="hidden md:inline">{view.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
