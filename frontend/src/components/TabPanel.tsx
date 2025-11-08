'use client';

import { useState } from 'react';
import { 
  ChartBarIcon, 
  MapIcon, 
  PhotoIcon, 
  CommandLineIcon,
  ClockIcon,
  DocumentTextIcon
} from '@heroicons/react/24/outline';

interface Tab {
  id: string;
  label: string;
  icon: typeof ChartBarIcon;
}

interface TabPanelProps {
  tabs: Tab[];
  activeTab: string;
  onTabChange: (tabId: string) => void;
  children: React.ReactNode;
}

export default function TabPanel({ tabs, activeTab, onTabChange, children }: TabPanelProps) {
  return (
    <div className="flex flex-col h-full bg-bg-secondary border border-border rounded">
      {/* Tab Headers */}
      <div className="flex items-center border-b border-border bg-bg-primary">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`
                flex items-center gap-2 px-4 py-2 text-sm font-medium transition-colors
                border-b-2 hover:bg-bg-tertiary
                ${activeTab === tab.id 
                  ? 'border-mars text-white bg-bg-tertiary' 
                  : 'border-transparent text-gray-400'
                }
              `}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>
      
      {/* Tab Content */}
      <div className="flex-1 overflow-auto">
        {children}
      </div>
    </div>
  );
}
