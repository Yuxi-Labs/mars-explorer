'use client';

import {
  AiRecommendation,
  CommandEntry,
  CommandPayload,
  KnowledgeEntry,
  LearningSample,
  RoverState,
  StatusResponse,
  TelemetryMessage,
  connectTelemetryWebSocket,
  getAiRecommendations,
  getAiStatus,
  getCommandQueue,
  getFirmwareStatus,
  getKnowledgeEntries,
  getLearningSamples,
  getNetworkStatus,
  getQueueSize,
  getRoverStatus,
  submitCommand,
} from '@/lib/api';
import { showToast } from '@/components/ToastContainer';
import React, {
  ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

export interface TelemetryHistoryPoint {
  time: number;
  value: number;
}

export interface PositionHistoryPoint {
  time: number;
  lat: number;
  lon: number;
}

export interface MissionNotification {
  id: string;
  title: string;
  description: string;
  severity: 'info' | 'warning' | 'critical' | 'success';
  timestamp: string;
  source: 'telemetry' | 'system' | 'command' | 'ai';
  acknowledged: boolean;
}

interface TelemetryHistory {
  battery: TelemetryHistoryPoint[];
  internalTemperature: TelemetryHistoryPoint[];
  externalTemperature: TelemetryHistoryPoint[];
  batteryTemperature: TelemetryHistoryPoint[];
  radiatorTemperature: TelemetryHistoryPoint[];
  position: PositionHistoryPoint[];
  powerGeneration: TelemetryHistoryPoint[];
  powerConsumption: TelemetryHistoryPoint[];
}

interface MissionControlContextType {
  roverState: RoverState | null;
  missionClock: Date;
  connected: boolean;
  telemetryMessages: TelemetryMessage[];
  telemetryHistory: TelemetryHistory;
  commandQueue: CommandEntry[];
  queueSize: number;
  knowledgeEntries: KnowledgeEntry[];
  learningSamples: LearningSample[];
  aiRecommendations: AiRecommendation[];
  aiStatus: StatusResponse | null;
  networkStatus: StatusResponse | null;
  firmwareStatus: StatusResponse | null;
  notifications: MissionNotification[];
  unreadNotificationCount: number;
  sendCommand: (command: CommandPayload) => Promise<void>;
  refreshQueue: () => Promise<void>;
  refreshKnowledge: () => Promise<void>;
  refreshRecommendations: () => Promise<void>;
  pushNotification: (notification: MissionNotification) => void;
  acknowledgeNotification: (id: string) => void;
  acknowledgeAll: () => void;
}

const MissionControlContext = createContext<MissionControlContextType | undefined>(undefined);

export function useMissionControl() {
  const context = useContext(MissionControlContext);
  if (!context) {
    throw new Error('useMissionControl must be used within MissionControlProvider');
  }
  return context;
}

interface MissionControlProviderProps {
  children: ReactNode;
}

const HISTORY_WINDOW = 180; // number of samples retained for history arrays

export function MissionControlProvider({ children }: MissionControlProviderProps) {
  const [missionClock, setMissionClock] = useState<Date>(new Date());
  const [roverState, setRoverState] = useState<RoverState | null>(null);
  const [connected, setConnected] = useState(false);
  const [telemetryMessages, setTelemetryMessages] = useState<TelemetryMessage[]>([]);
  const [commandQueue, setCommandQueue] = useState<CommandEntry[]>([]);
  const [queueSize, setQueueSize] = useState(0);
  const [knowledgeEntries, setKnowledgeEntries] = useState<KnowledgeEntry[]>([]);
  const [learningSamples, setLearningSamples] = useState<LearningSample[]>([]);
  const [aiRecommendations, setAiRecommendations] = useState<AiRecommendation[]>([]);
  const [aiStatus, setAiStatus] = useState<StatusResponse | null>(null);
  const [networkStatus, setNetworkStatus] = useState<StatusResponse | null>(null);
  const [firmwareStatus, setFirmwareStatus] = useState<StatusResponse | null>(null);
  const [notifications, setNotifications] = useState<MissionNotification[]>([]);
  const [connectionAttempts, setConnectionAttempts] = useState(0);

  const [telemetryHistory, setTelemetryHistory] = useState<TelemetryHistory>({
    battery: [],
    internalTemperature: [],
    externalTemperature: [],
    batteryTemperature: [],
    radiatorTemperature: [],
    position: [],
    powerGeneration: [],
    powerConsumption: [],
  });

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const statusIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const queueIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const knowledgeIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const recommendationIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const statusPollIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const tick = setInterval(() => setMissionClock(new Date()), 1000);
    return () => clearInterval(tick);
  }, []);

  const pushNotification = useCallback((notification: MissionNotification) => {
    setNotifications(prev => {
      const next = [notification, ...prev];
      return next.slice(0, 80);
    });
  }, []);

  const acknowledgeNotification = useCallback((id: string) => {
    setNotifications(prev => prev.map(item => (item.id === id ? { ...item, acknowledged: true } : item)));
  }, []);

  const acknowledgeAll = useCallback(() => {
    setNotifications(prev => prev.map(item => ({ ...item, acknowledged: true })));
  }, []);

  const appendHistorySample = useCallback((status: RoverState) => {
    const sampleTime = (() => {
      if (status.timestamp) {
        const parsed = Date.parse(status.timestamp);
        if (!Number.isNaN(parsed)) {
          return parsed;
        }
      }
      return Date.now();
    })();
    setTelemetryHistory(prev => ({
      battery: [...prev.battery, { time: sampleTime, value: status.power.battery_percent }].slice(-HISTORY_WINDOW),
      internalTemperature: [...prev.internalTemperature, { time: sampleTime, value: status.thermal.internal_temp }].slice(-HISTORY_WINDOW),
      externalTemperature: [...prev.externalTemperature, { time: sampleTime, value: status.thermal.external_temp }].slice(-HISTORY_WINDOW),
      batteryTemperature: [...prev.batteryTemperature, { time: sampleTime, value: status.power.battery_temp }].slice(-HISTORY_WINDOW),
      radiatorTemperature: [...prev.radiatorTemperature, { time: sampleTime, value: status.thermal.radiator_temp }].slice(-HISTORY_WINDOW),
      position: [...prev.position, {
        time: sampleTime,
        lat: status.position.latitude,
        lon: status.position.longitude,
      }].slice(-HISTORY_WINDOW),
      powerGeneration: [...prev.powerGeneration, { time: sampleTime, value: status.power.mmrtg_output }].slice(-HISTORY_WINDOW),
      powerConsumption: [...prev.powerConsumption, { time: sampleTime, value: status.power.consumption }].slice(-HISTORY_WINDOW),
    }));
  }, []);

  const handleTelemetryMessage = useCallback((message: TelemetryMessage) => {
    setTelemetryMessages(prev => [...prev, message].slice(-400));

    if (message.type === 'event') {
      const severityRaw = (message.severity ?? 'info').toLowerCase();
      let severity: MissionNotification['severity'];
      switch (severityRaw) {
        case 'warning':
          severity = 'warning';
          break;
        case 'success':
          severity = 'success';
          break;
        case 'critical':
        case 'error':
          severity = 'critical';
          break;
        default:
          severity = 'info';
      }
      pushNotification({
        id: crypto.randomUUID(),
        title: message.event_type ?? 'Mission Event',
        description: message.message ?? 'Event received from telemetry stream',
        severity,
        timestamp: message.timestamp,
        source: 'telemetry',
        acknowledged: false,
      });
    }
  }, [pushNotification]);

  const refreshQueue = useCallback(async () => {
    try {
      const [queue, size] = await Promise.all([getCommandQueue(), getQueueSize()]);
      setCommandQueue(queue);
      setQueueSize(size.size);
    } catch (error) {
      console.error('Failed to refresh queue:', error);
    }
  }, []);

  const refreshKnowledge = useCallback(async () => {
    try {
      const [entries, samples] = await Promise.all([
        getKnowledgeEntries(25),
        getLearningSamples(25),
      ]);
      setKnowledgeEntries(entries);
      setLearningSamples(samples);
    } catch (error) {
      console.error('Failed to refresh knowledge data:', error);
    }
  }, []);

  const refreshRecommendations = useCallback(async () => {
    try {
      const [recommendations, ai, network, firmware] = await Promise.all([
        getAiRecommendations(25),
        getAiStatus().catch(() => null),
        getNetworkStatus().catch(() => null),
        getFirmwareStatus().catch(() => null),
      ]);
      setAiRecommendations(recommendations);
      setAiStatus(ai);
      setNetworkStatus(network);
      setFirmwareStatus(firmware);
    } catch (error) {
      console.error('Failed to refresh AI/system status:', error);
    }
  }, []);

  useEffect(() => {
    const initialise = async () => {
      try {
        const status = await getRoverStatus();
        setRoverState(status);
        setConnected(true);
        setConnectionAttempts(0);
        appendHistorySample(status);
        showToast('success', 'Link established with Lumen MX-1');

        await Promise.all([refreshQueue(), refreshKnowledge(), refreshRecommendations()]);

        statusIntervalRef.current = setInterval(async () => {
          try {
            const updated = await getRoverStatus();
            setRoverState(updated);
            setConnected(true);
            appendHistorySample(updated);
          } catch (error) {
            console.error('Failed to fetch rover status:', error);
            setConnected(false);
          }
        }, 2000);

        queueIntervalRef.current = setInterval(refreshQueue, 2500);
        knowledgeIntervalRef.current = setInterval(refreshKnowledge, 30000);
        recommendationIntervalRef.current = setInterval(refreshRecommendations, 20000);

        statusPollIntervalRef.current = setInterval(async () => {
          try {
            const [ai, network, firmware] = await Promise.all([
              getAiStatus().catch(() => null),
              getNetworkStatus().catch(() => null),
              getFirmwareStatus().catch(() => null),
            ]);
            setAiStatus(ai);
            setNetworkStatus(network);
            setFirmwareStatus(firmware);
          } catch (error) {
            console.error('Failed to refresh subsystem status:', error);
          }
        }, 15000);

        if (!wsRef.current || wsRef.current.readyState === WebSocket.CLOSED) {
          wsRef.current = connectTelemetryWebSocket(
            (message) => {
              handleTelemetryMessage(message);
              setConnected(true);
            },
            (error) => {
              console.error('WebSocket error:', error);
              setConnected(false);
            },
            (event) => {
              console.warn('Telemetry stream closed:', event.code, event.reason);
              setConnected(false);
              wsRef.current = null;

              if (reconnectTimeoutRef.current) {
                clearTimeout(reconnectTimeoutRef.current);
              }

              const backoff = Math.min(12000, 2000 * Math.pow(1.5, connectionAttempts + 1));
              reconnectTimeoutRef.current = setTimeout(() => {
                setConnectionAttempts(prev => prev + 1);
              }, backoff);
            },
          );
        }
      } catch (error) {
        console.error('Mission control initialisation failed:', error);
        setConnected(false);
        showToast('error', 'Link down: unable to reach backend services');

        const backoff = Math.min(12000, 2000 * Math.pow(1.5, connectionAttempts + 1));
        if (reconnectTimeoutRef.current) {
          clearTimeout(reconnectTimeoutRef.current);
        }
        reconnectTimeoutRef.current = setTimeout(() => {
          setConnectionAttempts(prev => prev + 1);
        }, backoff);
      }
    };

    initialise();

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      [reconnectTimeoutRef, statusIntervalRef, queueIntervalRef, knowledgeIntervalRef, recommendationIntervalRef, statusPollIntervalRef]
        .forEach(ref => {
          if (ref.current) {
            clearTimeout(ref.current as NodeJS.Timeout);
            clearInterval(ref.current as NodeJS.Timeout);
            ref.current = null;
          }
        });
    };
  }, [appendHistorySample, connectionAttempts, handleTelemetryMessage, refreshKnowledge, refreshQueue, refreshRecommendations]);

  useEffect(() => {
    if (connectionAttempts === 0) {
      return;
    }
    const id = setTimeout(() => {
      setConnectionAttempts(prev => (prev > 0 ? prev - 1 : 0));
    }, 5000);
    return () => clearTimeout(id);
  }, [connectionAttempts]);

  const sendCommand = useCallback(async (command: CommandPayload) => {
    if (!connected) {
      showToast('error', 'Link down: cannot transmit command');
      throw new Error('Not connected');
    }

    try {
      await submitCommand(command);
      showToast('success', `Command queued: ${command.command}`);
      pushNotification({
        id: crypto.randomUUID(),
        title: `Command queued` ,
        description: command.command.replaceAll('_', ' '),
        severity: 'success',
        timestamp: new Date().toISOString(),
        source: 'command',
        acknowledged: false,
      });
      await refreshQueue();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      showToast('error', `Command failed: ${errorMessage}`);
      pushNotification({
        id: crypto.randomUUID(),
        title: 'Command failed',
        description: errorMessage,
        severity: 'critical',
        timestamp: new Date().toISOString(),
        source: 'command',
        acknowledged: false,
      });
      throw error;
    }
  }, [connected, pushNotification, refreshQueue]);

  const unreadNotificationCount = useMemo(
    () => notifications.filter(notification => !notification.acknowledged).length,
    [notifications],
  );

  const contextValue: MissionControlContextType = {
    roverState,
    missionClock,
    connected,
    telemetryMessages,
    telemetryHistory,
    commandQueue,
    queueSize,
    knowledgeEntries,
    learningSamples,
    aiRecommendations,
    aiStatus,
    networkStatus,
    firmwareStatus,
    notifications,
    unreadNotificationCount,
    sendCommand,
    refreshQueue,
    refreshKnowledge,
    refreshRecommendations,
    pushNotification,
    acknowledgeNotification,
    acknowledgeAll,
  };

  return (
    <MissionControlContext.Provider value={contextValue}>
      {children}
    </MissionControlContext.Provider>
  );
}
