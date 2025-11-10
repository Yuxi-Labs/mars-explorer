'use client';

interface TelemetryMessage {
  type: 'telemetry' | 'event' | 'status';
  timestamp: string;
  message?: string;
  event_type?: string;
  severity?: string;
}

interface TelemetryStreamProps {
  messages: TelemetryMessage[];
}

export default function TelemetryStream({ messages }: TelemetryStreamProps) {

  const formatTimestamp = (iso: string) => {
    const date = new Date(iso);
    return date.toLocaleTimeString('en-US', { hour12: false });
  };

  const getMessageClass = (type: string, severity?: string) => {
    if (severity === 'critical' || severity === 'error') {
      return 'telemetry__message--critical';
    }
    if (severity === 'warning') {
      return 'telemetry__message--warning';
    }
    if (type === 'event' || type === 'status') {
      return 'telemetry__message--info';
    }
    return '';
  };

  const formatMessage = (msg: TelemetryMessage) => {
    if (msg.message) return msg.message;
    if (msg.event_type) return `Event: ${msg.event_type}`;
    return 'Telemetry update';
  };

  // Display last 20 messages
  const displayMessages = messages.slice(-20);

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
        {displayMessages.length === 0 ? (
          <div className="telemetry__message">
            <span className="telemetry__content text-gray-500">
              Awaiting telemetry data...
            </span>
          </div>
        ) : (
          displayMessages.map((msg, idx) => (
            <div key={`${msg.timestamp}-${idx}`} className={`telemetry__message ${getMessageClass(msg.type, msg.severity)}`}>
              <span className="telemetry__timestamp">{formatTimestamp(msg.timestamp)}</span>
              <span className="telemetry__content">{formatMessage(msg)}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
