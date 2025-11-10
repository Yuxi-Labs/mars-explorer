import { describe, it, expect, vi, afterEach, beforeAll } from 'vitest';

vi.mock('maplibre-gl', () => ({
  Map: vi.fn(() => ({
    addControl: vi.fn(),
    on: vi.fn(),
    off: vi.fn(),
    remove: vi.fn(),
  })),
  NavigationControl: vi.fn(),
  FullscreenControl: vi.fn(),
  ScaleControl: vi.fn(),
}));

vi.mock('@xterm/xterm', () => ({
  Terminal: class {
    loadAddon = vi.fn();
    open = vi.fn();
    dispose = vi.fn();
    write = vi.fn();
    resize = vi.fn();
  },
}));

vi.mock('@xterm/addon-fit', () => ({
  FitAddon: class {
    activate = vi.fn();
    fit = vi.fn();
  },
}));

vi.mock('@xterm/addon-web-links', () => ({
  WebLinksAddon: class {
    activate = vi.fn();
  },
}));

import { render, screen, cleanup } from '@testing-library/react';

import { MissionMetrics, MissionVitalsBar } from '@/app/page';
import type { RoverState, StatusResponse } from '@/lib/api';

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === 'undefined') {
    class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    globalThis.ResizeObserver = ResizeObserver;
  }

  if (typeof URL.createObjectURL === 'undefined') {
    URL.createObjectURL = vi.fn();
  }
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const sampleRoverState: RoverState = {
  position: {
    latitude: 18.45,
    longitude: 77.45,
    elevation: 4.2,
    heading: 123.4,
  },
  power: {
    battery_percent: 78.2,
    mmrtg_output: 1000,
    consumption: 850,
    battery_temp: 18.5,
    charging: true,
  },
  thermal: {
    internal_temp: 22.4,
    external_temp: 35.6,
    radiator_temp: 12.4,
    heating_active: true,
  },
  mode: 'SCIENCE_EXPERIMENT',
  uptime: 9100,
  last_command: 'MOVE_RELATIVE',
  timestamp: '2025-11-11T00:00:00.000Z',
};

const sampleNetworkStatus: StatusResponse = {
  status: 'ONLINE',
  timestamp: '2025-11-11T00:00:05.000Z',
};

describe('MissionMetrics', () => {
  it('surfaces enriched telemetry details in overview cards', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2025-11-11T00:00:10.000Z'));

    render(<MissionMetrics roverState={sampleRoverState} connected queueSize={3} />);

  expect(screen.getByText(/Charging\s+•\s+Net\s+\+150 W/)).toBeInTheDocument();

    const batteryMeta = screen.getByText(/Pack temp/i).closest('p');
    expect(batteryMeta).toHaveTextContent('Pack temp 18.5°C • MMRTG 1000.0 kW');

    const thermalMeta = screen.getByText(/Radiator/i).closest('p');
    expect(thermalMeta).toHaveTextContent('Radiator 12.4°C • Heaters active');

    const linkMeta = screen.getByText(/Last contact/i).closest('p');
    expect(linkMeta).toHaveTextContent(/Last contact .*ago/);
  });
});

describe('MissionVitalsBar', () => {
  it('renders power, thermal, and link vitals with latest telemetry', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2025-11-11T00:00:10.000Z'));

    const missionClock = new Date('2025-11-11T00:00:10.000Z');
    const batterySeries = [
      { label: '00:00:05', value: 76.0 },
      { label: '00:00:10', value: 78.5 },
    ];

    render(
      <MissionVitalsBar
        roverState={sampleRoverState}
        connected
        queueSize={3}
        missionClock={missionClock}
        networkStatus={sampleNetworkStatus}
        batterySeries={batterySeries}
      />,
    );

    const reserveMeta = screen.getByText(/Reserve/i).closest('p');
    expect(reserveMeta).toHaveTextContent('Reserve Charging • Cell 18.5°C');

    const thermalMeta = screen.getByText(/Radiator/i).closest('p');
    expect(thermalMeta).toHaveTextContent('Radiator 12.4°C • Heaters active');

    expect(screen.getByText(/Telemetry age 10s • Queue 3/)).toBeInTheDocument();

    const linkMeta = screen.getByText(/Last contact/i).closest('p');
    expect(linkMeta).toHaveTextContent(/Last contact .*ago/);
  });
});
