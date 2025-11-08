'use client';

import { useState } from 'react';
import StatusPanel from '@/components/StatusPanel';
import TelemetryStream from '@/components/TelemetryStream';
import Terminal from '@/components/Terminal';
import TabPanel from '@/components/TabPanel';
import StatusBar from '@/components/StatusBar';
import MenuBar from '@/components/MenuBar';
import ToastContainer, { showToast } from '@/components/ToastContainer';
import ResizablePanel from '@/components/ResizablePanel';
import CommandQueue from '@/components/CommandQueue';
import RoverHealthPanel from '@/components/RoverHealthPanel';
import MediaGallery from '@/components/MediaGallery';
import MapView from '@/components/MapView';
import { 
  ChartBarIcon, 
  MapIcon, 
  PhotoIcon, 
  CommandLineIcon,
  ClockIcon,
  DocumentTextIcon,
  HeartIcon,
  QueueListIcon
} from '@heroicons/react/24/outline';

export default function Home() {
  const [leftTab, setLeftTab] = useState('telemetry');
  const [centerTab, setCenterTab] = useState('terminal');
  const [rightTab, setRightTab] = useState('media');

  const leftTabs = [
    { id: 'telemetry', label: 'Telemetry', icon: ChartBarIcon },
    { id: 'health', label: 'Health', icon: HeartIcon },
    { id: 'queue', label: 'Queue', icon: QueueListIcon },
  ];

  const centerTabs = [
    { id: 'terminal', label: 'Terminal', icon: CommandLineIcon },
    { id: 'map', label: 'Map', icon: MapIcon },
  ];

  const rightTabs = [
    { id: 'media', label: 'Media', icon: PhotoIcon },
    { id: 'data', label: 'Data', icon: ChartBarIcon },
  ];

  const handleCommand = (command: string) => {
    console.log('Command received:', command);
    
    if (typeof window !== 'undefined' && (window as any).terminalWrite) {
      (window as any).terminalWrite(`System: Processing command "${command}"...`, 'system');
      
      setTimeout(() => {
        (window as any).terminalWrite(`Lumen: Command acknowledged.`, 'success');
        showToast('success', `Command "${command}" executed successfully`);
      }, 500);
    }
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-[#0a0a0a] overflow-hidden">
      <ToastContainer />
      
      {/* Menu Bar */}
      <MenuBar />

      {/* Status Panel */}
      <StatusPanel />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col gap-2 p-2 overflow-hidden min-h-0">

        {/* Middle Section - Three Column Layout */}
        <div className="flex-1 flex gap-2 overflow-hidden min-h-0">
          
          {/* Left Panel - Telemetry/Health/Queue */}
          <div className="w-1/4 min-w-[280px] flex flex-col min-h-0">
            <TabPanel tabs={leftTabs} activeTab={leftTab} onTabChange={setLeftTab}>
              <div className="h-full overflow-auto">
                {leftTab === 'telemetry' && <TelemetryStream />}
                {leftTab === 'health' && <RoverHealthPanel />}
                {leftTab === 'queue' && <CommandQueue />}
              </div>
            </TabPanel>
          </div>

          {/* Center Panel - Terminal/Map */}
          <div className="flex-1 flex flex-col min-h-0">
            <TabPanel tabs={centerTabs} activeTab={centerTab} onTabChange={setCenterTab}>
              <div className="h-full">
                {centerTab === 'terminal' && <Terminal onCommand={handleCommand} />}
                {centerTab === 'map' && <MapView />}
              </div>
            </TabPanel>
          </div>

          {/* Right Panel - Media/Data */}
          <div className="w-1/4 min-w-[280px] flex flex-col min-h-0">
            <TabPanel tabs={rightTabs} activeTab={rightTab} onTabChange={setRightTab}>
              <div className="h-full overflow-auto">
                {rightTab === 'media' && <MediaGallery />}
                {rightTab === 'data' && (
                  <div className="p-8 text-gray-500 text-center">
                    <ChartBarIcon className="w-16 h-16 mx-auto mb-3 opacity-20" />
                    <p className="text-sm">No science data available</p>
                    <p className="text-xs text-gray-600 mt-1">Spectrometer data will appear here</p>
                  </div>
                )}
              </div>
            </TabPanel>
          </div>
        </div>

        {/* Bottom Panel - Resizable Logs */}
        <div className="shrink-0">
          <ResizablePanel 
            title="System Logs" 
            defaultHeight={180}
            minHeight={100}
            maxHeight={400}
            collapsible={true}
            resizable={true}
          >
            <div className="p-3 text-xs font-mono text-gray-400 space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-gray-600">[16:05:32]</span>
                <span className="text-blue-500">INFO</span>
                <span>System initialized</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-gray-600">[16:05:33]</span>
                <span className="text-nominal">SUCCESS</span>
                <span>Connected to Lumen MX-1</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-gray-600">[16:05:34]</span>
                <span className="text-nominal">SUCCESS</span>
                <span>All systems nominal</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-gray-600">[16:05:35]</span>
                <span className="text-cyan-500">READY</span>
                <span>Awaiting commands...</span>
              </div>
            </div>
          </ResizablePanel>
        </div>
      </div>

      {/* Status Bar */}
      <StatusBar />
    </div>
  );
}
