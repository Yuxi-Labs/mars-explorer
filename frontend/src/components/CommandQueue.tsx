'use client';

import { ClockIcon, PlayIcon, CheckCircleIcon, XCircleIcon, TrashIcon } from '@heroicons/react/24/outline';
import { useState } from 'react';

interface Command {
  id: string;
  name: string;
  status: 'queued' | 'running' | 'completed' | 'failed';
  progress: number;
  timestamp: string;
  duration?: string;
  error?: string;
}

export default function CommandQueue() {
  const [commands] = useState<Command[]>([
    { id: '1', name: 'DRIVE_FWD 5.0m', status: 'completed', progress: 100, timestamp: '08:23:15', duration: '2m 34s' },
    { id: '2', name: 'TAKE_PHOTO NAVCAM', status: 'running', progress: 67, timestamp: '08:25:49' },
    { id: '3', name: 'ANALYZE_SAMPLE ROCK_042', status: 'queued', progress: 0, timestamp: '08:26:10' },
    { id: '4', name: 'TRANSMIT_DATA BATCH_12', status: 'queued', progress: 0, timestamp: '08:27:00' },
  ]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'queued': return <ClockIcon className="w-4 h-4 text-gray-500" />;
      case 'running': return <PlayIcon className="w-4 h-4 text-blue-500 animate-pulse" />;
      case 'completed': return <CheckCircleIcon className="w-4 h-4 text-nominal" />;
      case 'failed': return <XCircleIcon className="w-4 h-4 text-critical" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'queued': return 'bg-gray-700';
      case 'running': return 'bg-blue-500';
      case 'completed': return 'bg-nominal';
      case 'failed': return 'bg-critical';
    }
  };

  return (
    <div className="h-full bg-bg-primary flex flex-col">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <h3 className="text-xs font-semibold text-white uppercase tracking-wide">Command Queue</h3>
        <span className="text-[10px] text-gray-500">{commands.filter(c => c.status !== 'completed').length} Active</span>
      </div>
      
      <div className="flex-1 overflow-y-auto">
        {commands.map((cmd) => (
          <div key={cmd.id} className="border-b border-border hover:bg-bg-secondary transition-colors">
            <div className="px-4 py-3">
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                  {getStatusIcon(cmd.status)}
                  <span className="text-xs font-mono text-white">{cmd.name}</span>
                </div>
                <button className="text-gray-500 hover:text-critical transition-colors">
                  <TrashIcon className="w-3.5 h-3.5" />
                </button>
              </div>
              
              <div className="flex items-center justify-between text-[10px] text-gray-500 mb-2">
                <span>{cmd.timestamp} UTC</span>
                {cmd.duration && <span>Duration: {cmd.duration}</span>}
                <span className="uppercase">{cmd.status}</span>
              </div>
              
              {cmd.status === 'running' && (
                <div className="relative h-1 bg-bg-tertiary rounded-full overflow-hidden">
                  <div 
                    className="absolute top-0 left-0 h-full bg-blue-500 transition-all duration-500"
                    style={{ width: `${cmd.progress}%` }}
                  />
                </div>
              )}
              
              {cmd.status !== 'running' && (
                <div className="relative h-1 bg-bg-tertiary rounded-full overflow-hidden">
                  <div 
                    className={`absolute top-0 left-0 h-full ${getStatusColor(cmd.status)} transition-all`}
                    style={{ width: `${cmd.progress}%` }}
                  />
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
