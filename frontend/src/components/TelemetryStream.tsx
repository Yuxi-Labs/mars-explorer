'use client';

import { useEffect, useState } from 'react';

interface TelemetryMessage {
  id: string;
  timestamp: string;
  type: 'info' | 'warning' | 'critical' | 'system';
  content: string;
}

export default function TelemetryStream() {
  const [messages, setMessages] = useState<TelemetryMessage[]>([
    {
      id: '1',
      timestamp: new Date().toISOString(),
      type: 'system',
      content: 'Mission Control online. Awaiting commands...',
    },
    {
      id: '2',
      timestamp: new Date().toISOString(),
      type: 'info',
      content: 'Lumen MX-1: All systems nominal.',
    },
    {
      id: '3',
      timestamp: new Date().toISOString(),
      type: 'info',
      content: 'Lumen MX-1: Battery at 67%. MMRTG operating normally.',
    },
  ]);

  const formatTimestamp = (iso: string) => {
    const date = new Date(iso);
    return date.toLocaleTimeString('en-US', { hour12: false });
  };

  const getMessageClass = (type: string) => {
    switch (type) {
      case 'info':
        return 'telemetry__message--info';
      case 'warning':
        return 'telemetry__message--warning';
      case 'critical':
        return 'telemetry__message--critical';
      default:
        return '';
    }
  };

  return (
    <div className="telemetry h-full">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider">
          Telemetry Stream
        </h3>
        <div className="flex items-center">
          <span className="status-card__indicator status-card__indicator--nominal animate-pulse-glow" />
          <span className="text-xs text-nominal ml-2">LIVE</span>
        </div>
      </div>
      <div className="space-y-1">
        {messages.map((msg) => (
          <div key={msg.id} className={`telemetry__message ${getMessageClass(msg.type)}`}>
            <span className="telemetry__timestamp">{formatTimestamp(msg.timestamp)}</span>
            <span className="telemetry__content">{msg.content}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
