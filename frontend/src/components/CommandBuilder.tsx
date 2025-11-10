'use client';

import { useId, useMemo, useState } from 'react';
import { PaperAirplaneIcon, BoltIcon, ClockIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import type { CommandPayload } from '@/lib/api';

// Backend command types matching commands.rs
type CommandType = 
  | 'MOVE' | 'MOVE_RELATIVE' | 'TURN' | 'STOP'
  | 'CAPTURE_PHOTO' | 'PANORAMA' | 'ANALYZE_SAMPLE' | 'SCAN_SUBSURFACE' | 'READ_ENVIRONMENT'
  | 'SLEEP' | 'WAKE' | 'STATUS' | 'REBOOT' | 'SAFE_MODE' | 'RECOVER' | 'SHUTDOWN'
  | 'CHECK_FIRMWARE' | 'UPDATE_FIRMWARE' | 'CHECK_NETWORK';

interface CommandConfig {
  command: CommandType;
  label: string;
  category: 'Navigation' | 'Imaging' | 'Science' | 'System' | 'Firmware' | 'Network';
  params: Array<{
    name: string;
    type: 'number' | 'text' | 'select';
    label: string;
    placeholder?: string;
    options?: string[];
    required?: boolean;
  }>;
  duration: number; // seconds
  power: number; // watts
  risk: 'LOW' | 'MEDIUM' | 'HIGH';
  description: string;
}

const COMMAND_DEFINITIONS: CommandConfig[] = [
  // Navigation Commands
  {
    command: 'MOVE',
    label: 'Move to Position',
    category: 'Navigation',
    params: [
      { name: 'latitude', type: 'number', label: 'Latitude', placeholder: '18.4451', required: true },
      { name: 'longitude', type: 'number', label: 'Longitude', placeholder: '77.4509', required: true },
    ],
    duration: 900,
    power: 140,
    risk: 'MEDIUM',
    description: 'Navigate to absolute coordinates on Mars surface',
  },
  {
    command: 'MOVE_RELATIVE',
    label: 'Move Relative',
    category: 'Navigation',
    params: [
      { name: 'distance', type: 'number', label: 'Distance (m)', placeholder: '10.0', required: true },
      { name: 'heading', type: 'number', label: 'Heading (°)', placeholder: '135.0', required: true },
    ],
    duration: 600,
    power: 140,
    risk: 'MEDIUM',
    description: 'Move relative to current position and heading',
  },
  {
    command: 'TURN',
    label: 'Turn',
    category: 'Navigation',
    params: [
      { name: 'degrees', type: 'number', label: 'Degrees', placeholder: '90.0', required: true },
    ],
    duration: 120,
    power: 100,
    risk: 'LOW',
    description: 'Rotate rover by specified degrees (+ = clockwise)',
  },
  {
    command: 'STOP',
    label: 'Emergency Stop',
    category: 'Navigation',
    params: [],
    duration: 1,
    power: 75,
    risk: 'LOW',
    description: 'Immediately halt all movement',
  },

  // Imaging Commands
  {
    command: 'CAPTURE_PHOTO',
    label: 'Capture Photo',
    category: 'Imaging',
    params: [
      { name: 'direction', type: 'select', label: 'Direction', options: ['FRONT', 'LEFT', 'RIGHT', 'REAR', 'UP'], required: false },
    ],
    duration: 30,
    power: 120,
    risk: 'LOW',
    description: 'Take single photo with specified camera',
  },
  {
    command: 'PANORAMA',
    label: 'Capture Panorama',
    category: 'Imaging',
    params: [],
    duration: 300,
    power: 120,
    risk: 'LOW',
    description: 'Capture 360° panoramic image sequence',
  },

  // Science Commands
  {
    command: 'ANALYZE_SAMPLE',
    label: 'Analyze Sample',
    category: 'Science',
    params: [],
    duration: 600,
    power: 130,
    risk: 'MEDIUM',
    description: 'Perform spectrometer analysis of soil sample',
  },
  {
    command: 'SCAN_SUBSURFACE',
    label: 'Subsurface Scan',
    category: 'Science',
    params: [],
    duration: 180,
    power: 110,
    risk: 'LOW',
    description: 'Use ground-penetrating radar to scan below surface',
  },
  {
    command: 'READ_ENVIRONMENT',
    label: 'Read Environment',
    category: 'Science',
    params: [],
    duration: 10,
    power: 85,
    risk: 'LOW',
    description: 'Take environmental readings (pressure, temp, wind)',
  },

  // System Commands
  {
    command: 'STATUS',
    label: 'Request Status',
    category: 'System',
    params: [],
    duration: 1,
    power: 75,
    risk: 'LOW',
    description: 'Get current rover system status',
  },
  {
    command: 'SLEEP',
    label: 'Enter Sleep Mode',
    category: 'System',
    params: [],
    duration: 5,
    power: 10,
    risk: 'LOW',
    description: 'Reduce power consumption to minimum',
  },
  {
    command: 'WAKE',
    label: 'Wake Up',
    category: 'System',
    params: [],
    duration: 30,
    power: 75,
    risk: 'LOW',
    description: 'Wake from sleep mode and resume operations',
  },
  {
    command: 'REBOOT',
    label: 'Reboot System',
    category: 'System',
    params: [],
    duration: 60,
    power: 80,
    risk: 'MEDIUM',
    description: 'Restart all rover computer systems',
  },
  {
    command: 'SAFE_MODE',
    label: 'Enter Safe Mode',
    category: 'System',
    params: [],
    duration: 5,
    power: 50,
    risk: 'LOW',
    description: 'Enter protective safe mode (limits functionality)',
  },
  {
    command: 'RECOVER',
    label: 'Recover from Error',
    category: 'System',
    params: [],
    duration: 30,
    power: 75,
    risk: 'LOW',
    description: 'Attempt to recover from error state',
  },
  {
    command: 'SHUTDOWN',
    label: 'Shutdown',
    category: 'System',
    params: [],
    duration: 10,
    power: 0,
    risk: 'HIGH',
    description: 'Complete system shutdown (requires manual restart)',
  },

  // Firmware Commands
  {
    command: 'CHECK_FIRMWARE',
    label: 'Check Firmware',
    category: 'Firmware',
    params: [],
    duration: 5,
    power: 75,
    risk: 'LOW',
    description: 'Check firmware versions for all subsystems',
  },
  {
    command: 'UPDATE_FIRMWARE',
    label: 'Update Firmware',
    category: 'Firmware',
    params: [
      { name: 'component', type: 'select', label: 'Component', options: ['NAVIGATION', 'POWER', 'COMMUNICATIONS', 'IMAGING', 'SCIENCE'], required: true },
    ],
    duration: 300,
    power: 85,
    risk: 'HIGH',
    description: 'Update firmware for specified component',
  },

  // Network Commands
  {
    command: 'CHECK_NETWORK',
    label: 'Check Network',
    category: 'Network',
    params: [],
    duration: 3,
    power: 80,
    risk: 'LOW',
    description: 'Test network connectivity and signal strength',
  },
];

interface CommandBuilderProps {
  onSubmit: (command: CommandPayload) => Promise<void> | void;
  disabled?: boolean;
}

export default function CommandBuilder({ onSubmit, disabled = false }: CommandBuilderProps) {
  const [selectedCommand, setSelectedCommand] = useState<CommandConfig | null>(null);
  const [params, setParams] = useState<Record<string, string>>({});
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const formInstanceId = useId();

  const handleCommandSelect = (commandType: CommandType) => {
    const config = COMMAND_DEFINITIONS.find(c => c.command === commandType);
    setSelectedCommand(config || null);
    setParams({});
    setShowConfirmation(false);
  };

  const paramControlIds = useMemo(() => {
    if (!selectedCommand) return {} as Record<string, string>;
    return selectedCommand.params.reduce((acc, param) => {
      acc[param.name] = `${formInstanceId}-${param.name}`;
      return acc;
    }, {} as Record<string, string>);
  }, [selectedCommand, formInstanceId]);

  const handleParamChange = (paramName: string, value: string) => {
    setParams(prev => ({ ...prev, [paramName]: value }));
  };

  const validateParams = (): boolean => {
    if (!selectedCommand) return false;
    
    for (const param of selectedCommand.params) {
      const value = params[param.name];
      if (param.required && !value) {
        return false;
      }
      if (param.type === 'number' && value) {
        if (Number.isNaN(Number.parseFloat(value))) {
          return false;
        }
      }
    }
    return true;
  };

  const buildCommandPayload = (): CommandPayload | null => {
    if (!selectedCommand) return null;

    const { command } = selectedCommand;
    switch (command) {
      case 'MOVE':
        if (!params.latitude || !params.longitude) return null;
        return {
          command,
          latitude: Number.parseFloat(params.latitude),
          longitude: Number.parseFloat(params.longitude),
        };
      case 'MOVE_RELATIVE':
        if (!params.distance || !params.heading) return null;
        return {
          command,
          distance: Number.parseFloat(params.distance),
          heading: Number.parseFloat(params.heading),
        };
      case 'TURN':
        if (!params.degrees) return null;
        return {
          command,
          degrees: Number.parseFloat(params.degrees),
        };
      case 'CAPTURE_PHOTO':
        return {
          command,
          direction: params.direction || undefined,
        };
      case 'UPDATE_FIRMWARE':
        if (!params.component) return null;
        return {
          command,
          component: params.component,
        };
      default:
        return { command };
    }
  };

  const handleExecute = async () => {
    if (!selectedCommand || !validateParams() || isSubmitting) return;

    const payload = buildCommandPayload();
    if (!payload) return;

    try {
      setIsSubmitting(true);
      await onSubmit(payload);
      setParams({});
      setShowConfirmation(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'LOW': return 'text-nominal';
      case 'MEDIUM': return 'text-warning';
      case 'HIGH': return 'text-critical';
      default: return 'text-gray-400';
    }
  };

  const groupedCommands = COMMAND_DEFINITIONS.reduce((acc, cmd) => {
    if (!acc[cmd.category]) acc[cmd.category] = [];
    acc[cmd.category].push(cmd);
    return acc;
  }, {} as Record<string, CommandConfig[]>);

  return (
    <div className="flex flex-col h-full">
      {/* Command Selector Dropdown */}
      <div className="mb-4">
        <label className="block text-xs font-bold text-gray-400 uppercase mb-2" htmlFor={`${formInstanceId}-command`}>
          Select Command
        </label>
        <select
          id={`${formInstanceId}-command`}
          value={selectedCommand?.command || ''}
          onChange={(e) => handleCommandSelect(e.target.value as CommandType)}
          disabled={disabled}
          className="w-full bg-bg-primary border border-border rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-info disabled:opacity-50"
        >
          <option value="">-- Choose Command --</option>
          {Object.entries(groupedCommands).map(([category, commands]) => (
            <optgroup key={category} label={category}>
              {commands.map(cmd => (
                <option key={cmd.command} value={cmd.command} title={cmd.description}>
                  {cmd.label}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>

      {/* Command Details & Parameters */}
      {selectedCommand && (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Description */}
          <div className="mb-4 p-3 bg-bg-primary border border-border rounded text-xs text-gray-400">
            {selectedCommand.description}
          </div>

          {/* Cost Display */}
          <div className="grid grid-cols-3 gap-2 mb-4">
            <div className="bg-bg-primary border border-border rounded p-2">
              <div className="flex items-center gap-1 mb-1">
                <BoltIcon className="w-3 h-3 text-warning" />
                <span className="text-xs text-gray-400 uppercase">Power</span>
              </div>
              <div className="text-lg font-bold text-white">{selectedCommand.power}W</div>
            </div>
            <div className="bg-bg-primary border border-border rounded p-2">
              <div className="flex items-center gap-1 mb-1">
                <ClockIcon className="w-3 h-3 text-info" />
                <span className="text-xs text-gray-400 uppercase">Time</span>
              </div>
              <div className="text-lg font-bold text-white">
                {selectedCommand.duration < 60 
                  ? `${selectedCommand.duration}s`
                  : `${Math.floor(selectedCommand.duration / 60)}m`
                }
              </div>
            </div>
            <div className="bg-bg-primary border border-border rounded p-2">
              <div className="flex items-center gap-1 mb-1">
                <ExclamationTriangleIcon className="w-3 h-3 text-critical" />
                <span className="text-xs text-gray-400 uppercase">Risk</span>
              </div>
              <div className={`text-lg font-bold ${getRiskColor(selectedCommand.risk)}`}>
                {selectedCommand.risk}
              </div>
            </div>
          </div>

          {/* Dynamic Parameter Form */}
          {selectedCommand.params.length > 0 && (
            <div className="flex-1 overflow-y-auto mb-4 space-y-3">
              {selectedCommand.params.map(param => (
                <div key={param.name}>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-1" htmlFor={paramControlIds[param.name]}>
                    {param.label} {param.required && <span className="text-critical">*</span>}
                  </label>
                  {param.type === 'select' ? (
                    <select
                      id={paramControlIds[param.name]}
                      value={params[param.name] || ''}
                      onChange={(e) => handleParamChange(param.name, e.target.value)}
                      className="w-full bg-bg-primary border border-border rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-info"
                    >
                      <option value="">-- Select --</option>
                      {param.options?.map(opt => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id={paramControlIds[param.name]}
                      type={param.type}
                      value={params[param.name] || ''}
                      onChange={(e) => handleParamChange(param.name, e.target.value)}
                      placeholder={param.placeholder}
                      className="w-full bg-bg-primary border border-border rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-info placeholder-gray-600"
                    />
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Execute Button */}
          <button
            onClick={() => setShowConfirmation(true)}
            disabled={disabled || !validateParams() || isSubmitting}
            className="w-full bg-info hover:bg-info/80 disabled:bg-gray-700 disabled:text-gray-500 text-white font-bold py-3 px-4 rounded flex items-center justify-center gap-2 transition-colors"
          >
            <PaperAirplaneIcon className="w-4 h-4" />
            Execute Command
          </button>

          {/* Confirmation Modal */}
          {showConfirmation && (
            <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
              <div className="bg-bg-secondary border-2 border-warning rounded-lg p-6 max-w-md mx-4">
                <h3 className="text-xl font-bold text-white mb-4">Confirm Command Execution</h3>
                <div className="mb-4 space-y-2 text-sm">
                  <p className="text-gray-400">
                    <span className="text-white font-bold">Command:</span> {selectedCommand.label}
                  </p>
                  {selectedCommand.params.map(param => (
                    params[param.name] && (
                      <p key={param.name} className="text-gray-400">
                        <span className="text-white font-bold">{param.label}:</span> {params[param.name]}
                      </p>
                    )
                  ))}
                  <p className="text-gray-400">
                    <span className="text-white font-bold">Duration:</span> ~{Math.ceil(selectedCommand.duration / 60)} minutes
                  </p>
                  <p className="text-gray-400">
                    <span className="text-white font-bold">Power Draw:</span> {selectedCommand.power}W
                  </p>
                  <p className={`${getRiskColor(selectedCommand.risk)} font-bold`}>
                    Risk Level: {selectedCommand.risk}
                  </p>
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowConfirmation(false)}
                    className="flex-1 bg-gray-700 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleExecute}
                    disabled={isSubmitting}
                    className="flex-1 bg-nominal hover:bg-nominal/80 disabled:bg-gray-600 disabled:text-gray-400 text-black font-bold py-2 px-4 rounded transition-colors"
                  >
                    Confirm & Execute
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {!selectedCommand && (
        <div className="flex-1 flex items-center justify-center text-gray-600 text-sm">
          Select a command to begin
        </div>
      )}
    </div>
  );
}
