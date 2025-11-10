/**
 * Mars Explorer - Backend API Client
 * Handles all communication with the Rust backend
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";
const WS_BASE_URL = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8080";

// Types matching the Rust backend
export interface RoverPosition {
  latitude: number;
  longitude: number;
  elevation: number;
  heading: number;
}

export interface PowerSystem {
  battery_percent: number;
  mmrtg_output: number;
  consumption: number;
  battery_temp: number;
  charging: boolean;
}

export interface ThermalSystem {
  internal_temp: number;
  external_temp: number;
  radiator_temp: number;
  heating_active: boolean;
}

export interface RoverState {
  position: RoverPosition;
  power: PowerSystem;
  thermal: ThermalSystem;
  mode: string;
  uptime: number;
  last_command: string | null;
  timestamp: string;
}

export type CommandStatus =
  | "queued"
  | "executing"
  | "completed"
  | "failed"
  | "cancelled";

export type CommandPayload =
  | { command: "STATUS" }
  | { command: "READ_ENVIRONMENT" }
  | { command: "SAFE_MODE" }
  | { command: "RECOVER" }
  | { command: "SLEEP" }
  | { command: "WAKE" }
  | { command: "STOP" }
  | { command: "REBOOT" }
  | { command: "SHUTDOWN" }
  | { command: "CHECK_FIRMWARE" }
  | { command: "CHECK_NETWORK" }
  | { command: "PANORAMA" }
  | { command: "ANALYZE_SAMPLE" }
  | { command: "SCAN_SUBSURFACE" }
  | { command: "CAPTURE_PHOTO"; direction?: string }
  | { command: "MOVE"; latitude: number; longitude: number }
  | { command: "MOVE_RELATIVE"; distance: number; heading: number }
  | { command: "TURN"; degrees: number }
  | { command: "UPDATE_FIRMWARE"; component: string };

export interface CommandEntry {
  id: string;
  command: CommandPayload;
  status: CommandStatus;
  queued_at: string;
  started_at: string | null;
  completed_at: string | null;
  result: string | null;
  error: string | null;
}

export interface TelemetryData {
  battery: number;
  temperature: number;
  position: [number, number];
  heading: number;
}

export interface TelemetryMessage {
  type: "telemetry" | "event" | "status";
  timestamp: string;
  data?: TelemetryData;
  event_type?: string;
  severity?: string;
  message?: string;
  category?: string;
}

export interface KnowledgeEntry {
  id: string;
  created_at: string;
  query: string;
  answer: string;
  confidence?: number;
  sources: string[];
  tags: string[];
  context: unknown;
  origin: string;
}

export interface LearningSample {
  id: string;
  created_at: string;
  summary: string;
  detail: unknown;
  source: string;
  processed: boolean;
  notes?: string | null;
}

export interface AiRecommendation {
  id: string;
  created_at: string;
  context: string;
  recommendation: string;
  action: string;
  confidence?: number;
  status: string;
  metadata: Record<string, unknown>;
}

export interface StatusResponse {
  status: string;
  timestamp: string;
}

export interface QueueSizeResponse {
  size: number;
}

const jsonHeaders = {
  "Content-Type": "application/json",
};

/**
 * Get current rover status
 */
export async function getRoverStatus(): Promise<RoverState> {
  const response = await fetch(`${API_BASE_URL}/api/status`);
  if (!response.ok) {
    throw new Error(`Failed to fetch rover status: ${response.statusText}`);
  }
  return response.json();
}

/**
 * Submit a command to the rover
 */
export async function submitCommand(command: CommandPayload): Promise<{ status: string; message?: string }> {
  const response = await fetch(`${API_BASE_URL}/api/command`, {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify({ command }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(error || `Failed to submit command: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Get command queue
 */
export async function getCommandQueue(): Promise<CommandEntry[]> {
  const response = await fetch(`${API_BASE_URL}/api/queue`);
  if (!response.ok) {
    throw new Error(`Failed to fetch command queue: ${response.statusText}`);
  }
  return response.json();
}

/**
 * Connect to WebSocket telemetry stream
 */
export function connectTelemetryWebSocket(
  onMessage: (message: TelemetryMessage) => void,
  onError?: (error: Event) => void,
  onClose?: (event: CloseEvent) => void,
): WebSocket {
  const ws = new WebSocket(`${WS_BASE_URL}/ws/telemetry`);

  ws.onopen = () => {
    console.log("[WebSocket] Connected to telemetry stream");
  };

  ws.onmessage = (event) => {
    try {
      const message: TelemetryMessage = JSON.parse(event.data);
      onMessage(message);
    } catch (error) {
      console.error("[WebSocket] Failed to parse message:", error);
    }
  };

  ws.onerror = (error) => {
    console.error("[WebSocket] Error:", error);
    if (onError) onError(error);
  };

  ws.onclose = (event) => {
    console.log("[WebSocket] Connection closed:", event.code, event.reason);
    if (onClose) onClose(event);
  };

  return ws;
}

/**
 * Health check endpoint
 */
export async function checkHealth(): Promise<{ status: string; timestamp: string }> {
  const response = await fetch(`${API_BASE_URL}/health`);
  if (!response.ok) {
    throw new Error(`Health check failed: ${response.statusText}`);
  }
  return response.json();
}

export async function getKnowledgeEntries(limit = 20): Promise<KnowledgeEntry[]> {
  const response = await fetch(`${API_BASE_URL}/api/knowledge/recent?limit=${limit}`);
  if (!response.ok) {
    throw new Error(`Failed to fetch knowledge entries: ${response.statusText}`);
  }
  return response.json();
}

export async function searchKnowledgeEntries(query: string, limit = 20): Promise<KnowledgeEntry[]> {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  params.set("limit", String(limit));

  const response = await fetch(`${API_BASE_URL}/api/knowledge/search?${params.toString()}`);
  if (!response.ok) {
    throw new Error(`Failed to search knowledge entries: ${response.statusText}`);
  }
  return response.json();
}

export async function getLearningSamples(limit = 20): Promise<LearningSample[]> {
  const response = await fetch(`${API_BASE_URL}/api/learning/samples?limit=${limit}`);
  if (!response.ok) {
    throw new Error(`Failed to fetch learning samples: ${response.statusText}`);
  }
  return response.json();
}

export async function getAiRecommendations(limit = 20, status?: string): Promise<AiRecommendation[]> {
  const params = new URLSearchParams();
  params.set("limit", String(limit));
  if (status) params.set("status", status);

  const response = await fetch(`${API_BASE_URL}/api/ai/recommendations?${params.toString()}`);
  if (!response.ok) {
    throw new Error(`Failed to fetch AI recommendations: ${response.statusText}`);
  }
  return response.json();
}

export async function getAiStatus(): Promise<StatusResponse> {
  const response = await fetch(`${API_BASE_URL}/api/ai/status`);
  if (!response.ok) {
    throw new Error(`Failed to fetch AI status: ${response.statusText}`);
  }
  return response.json();
}

export async function getNetworkStatus(): Promise<StatusResponse> {
  const response = await fetch(`${API_BASE_URL}/api/network/status`);
  if (!response.ok) {
    throw new Error(`Failed to fetch network status: ${response.statusText}`);
  }
  return response.json();
}

export async function getFirmwareStatus(): Promise<StatusResponse> {
  const response = await fetch(`${API_BASE_URL}/api/firmware/status`);
  if (!response.ok) {
    throw new Error(`Failed to fetch firmware status: ${response.statusText}`);
  }
  return response.json();
}

export async function getQueueSize(): Promise<QueueSizeResponse> {
  const response = await fetch(`${API_BASE_URL}/api/queue/size`);
  if (!response.ok) {
    throw new Error(`Failed to fetch queue size: ${response.statusText}`);
  }
  return response.json();
}
