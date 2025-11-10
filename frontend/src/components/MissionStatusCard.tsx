'use client';

interface MissionStatusCardProps {
  sol: number;
  mode: string;
  met: string;
  lastCommand: string | null;
}

export default function MissionStatusCard({ sol, mode, met, lastCommand }: MissionStatusCardProps) {
  return (
    <div className="bg-bg-secondary border border-border rounded-lg p-4">
      <h3 className="text-xs font-bold text-blue-400 uppercase mb-3 tracking-wide">Mission Status</h3>
      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-gray-400">Sol</span>
          <span className="text-white font-bold">{sol}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-400">Mode</span>
          <span className="text-white font-bold uppercase">{mode}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-400">MET</span>
          <span className="text-white font-mono text-xs">{met}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-400">Last CMD</span>
          <span className="text-white font-mono text-xs truncate max-w-[120px]" title={lastCommand || 'None'}>
            {lastCommand || 'None'}
          </span>
        </div>
      </div>
    </div>
  );
}
