'use client';

import { useState } from 'react';
import { PaperAirplaneIcon } from '@heroicons/react/24/solid';

interface CommandPaletteProps {
  onCommand: (command: string) => void;
  disabled?: boolean;
}

const COMMAND_DEFINITIONS = {
  'MOVE': { label: 'MOVE', params: ['latitude', 'longitude'], description: 'Navigate to coordinates' },
  'MOVE_RELATIVE': { label: 'MOVE RELATIVE', params: ['distance', 'heading'], description: 'Move relative to current position' },
  'TURN': { label: 'TURN', params: ['degrees'], description: 'Rotate in place' },
  'CAPTURE_PHOTO': { label: 'CAPTURE PHOTO', params: [], description: 'Take a photo' },
  'PANORAMA': { label: 'PANORAMA', params: [], description: '360° panorama sweep' },
  'ANALYZE_SAMPLE': { label: 'ANALYZE SAMPLE', params: [], description: 'Run spectrometer' },
  'SCAN_SUBSURFACE': { label: 'SCAN SUBSURFACE', params: [], description: 'Ground-penetrating radar' },
  'READ_ENVIRONMENT': { label: 'READ ENVIRONMENT', params: [], description: 'Atmospheric data' },
  'SLEEP': { label: 'SLEEP', params: [], description: 'Low-power mode' },
  'WAKE': { label: 'WAKE', params: [], description: 'Exit sleep mode' },
  'STATUS': { label: 'STATUS', params: [], description: 'Full status report' },
};

export default function CommandPalette({ onCommand, disabled }: CommandPaletteProps) {
  const [selectedCommand, setSelectedCommand] = useState('');
  const [params, setParams] = useState<Record<string, string>>({});

  const handleSubmit = () => {
    if (!selectedCommand) return;
    
    const def = COMMAND_DEFINITIONS[selectedCommand as keyof typeof COMMAND_DEFINITIONS];
    if (def.params.length === 0) {
      onCommand(selectedCommand);
    } else {
      const paramValues = def.params.map(p => params[p] || '').filter(v => v);
      if (paramValues.length === def.params.length) {
        onCommand(`${selectedCommand} ${paramValues.join(' ')}`);
      }
    }
    
    setSelectedCommand('');
    setParams({});
  };

  const currentDef = selectedCommand ? COMMAND_DEFINITIONS[selectedCommand as keyof typeof COMMAND_DEFINITIONS] : null;

  return (
    <div className="bg-bg-secondary border border-border rounded-lg overflow-hidden">
      <div className="bg-gradient-to-r from-blue-900/30 to-blue-800/10 border-b border-border px-4 py-2.5">
        <h2 className="text-xs font-bold text-blue-400 uppercase tracking-wider">Command Sequencer</h2>
      </div>
      
      <div className="p-4 space-y-3">
        {/* Command Select */}
        <div>
          <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1">Command</label>
          <select 
            value={selectedCommand}
            onChange={(e) => {
              setSelectedCommand(e.target.value);
              setParams({});
            }}
            className="w-full bg-bg-tertiary border border-border text-white text-sm px-3 py-2 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={disabled}
          >
            <option value="">-- Select Command --</option>
            {Object.entries(COMMAND_DEFINITIONS).map(([key, def]) => (
              <option key={key} value={key}>{def.label}</option>
            ))}
          </select>
          {currentDef && (
            <p className="text-xs text-gray-500 mt-1">{currentDef.description}</p>
          )}
        </div>

        {/* Parameters */}
        {currentDef && currentDef.params.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-border">
            {currentDef.params.map((param) => (
              <div key={param}>
                <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1">{param}</label>
                <input
                  type="text"
                  value={params[param] || ''}
                  onChange={(e) => setParams(prev => ({ ...prev, [param]: e.target.value }))}
                  className="w-full bg-bg-tertiary border border-border text-white text-sm px-3 py-1.5 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder={`Enter ${param}`}
                />
              </div>
            ))}
          </div>
        )}
        
        {/* Submit Button */}
        <button 
          className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 disabled:from-gray-700 disabled:to-gray-800 disabled:text-gray-500 text-white font-bold py-2.5 px-4 rounded text-sm transition-all uppercase tracking-wide flex items-center justify-center gap-2"
          disabled={disabled || !selectedCommand || (currentDef ? (currentDef.params.length > 0 && !currentDef.params.every(p => params[p])) : false)}
          onClick={handleSubmit}
        >
          <PaperAirplaneIcon className="w-4 h-4" />
          {disabled ? 'Link Down' : 'Transmit Command'}
        </button>
        
        {/* Quick Actions */}
        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border">
          <button 
            onClick={() => onCommand('CAPTURE_PHOTO')}
            disabled={disabled}
            className="bg-bg-tertiary hover:bg-border disabled:opacity-50 border border-border text-gray-300 text-xs py-2 px-2 rounded transition-colors font-medium"
          >
            📷 Photo
          </button>
          <button 
            onClick={() => onCommand('PANORAMA')}
            disabled={disabled}
            className="bg-bg-tertiary hover:bg-border disabled:opacity-50 border border-border text-gray-300 text-xs py-2 px-2 rounded transition-colors font-medium"
          >
            🔄 Panorama
          </button>
          <button 
            onClick={() => onCommand('STATUS')}
            disabled={disabled}
            className="bg-bg-tertiary hover:bg-border disabled:opacity-50 border border-border text-gray-300 text-xs py-2 px-2 rounded transition-colors font-medium"
          >
            ℹ️ Status
          </button>
          <button 
            onClick={() => onCommand('READ_ENVIRONMENT')}
            disabled={disabled}
            className="bg-bg-tertiary hover:bg-border disabled:opacity-50 border border-border text-gray-300 text-xs py-2 px-2 rounded transition-colors font-medium"
          >
            🌡️ Environment
          </button>
        </div>
      </div>
    </div>
  );
}
