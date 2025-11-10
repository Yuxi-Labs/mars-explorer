'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import maplibregl, { Map, Marker } from 'maplibre-gl';
import type { FeatureCollection, LineString } from 'geojson';
import type { GeoJSONSource, StyleSpecification } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { RoverState } from '@/lib/api';

interface RoverTrackPoint {
  lat: number;
  lon: number;
  timestamp?: string | number;
}

interface MapViewProps {
  roverState?: RoverState | null;
  track?: RoverTrackPoint[];
  disableInteractivity?: boolean;
}

const MARS_RASTER_STYLE: StyleSpecification = {
  version: 8,
  name: 'Mars Global Basemap',
  sources: {
    mars: {
      type: 'raster',
      tiles: ['https://planetarymaps.usgs.gov/tiles/Mars_Viking_MDIM21_ClrMosaic_global_232m/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution:
        'Basemap: USGS Astrogeology Science Center — Viking MDIM21 Color Mosaic (public domain)',
    },
  },
  layers: [
    {
      id: 'mars-base',
      type: 'raster',
      source: 'mars',
      minzoom: 0,
      maxzoom: 9,
    },
  ],
};

function haversineDistanceKm(a: RoverTrackPoint, b: RoverTrackPoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 3389.5; // Mars mean radius in km
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);

  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLon * sinLon;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return R * c;
}

export default function MapView({ roverState, track = [], disableInteractivity = false }: MapViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<Map | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const [mapReady, setMapReady] = useState(false);

  const latestPoint = useMemo(() => {
    if (track.length > 0) {
      return track[track.length - 1];
    }
    if (roverState) {
      return {
        lat: roverState.position.latitude,
        lon: roverState.position.longitude,
        timestamp: roverState.timestamp,
      };
    }
    return null;
  }, [roverState, track]);

  const totalDistanceKm = useMemo(() => {
    if (track.length < 2) return 0;
    let acc = 0;
    for (let i = 1; i < track.length; i += 1) {
      acc += haversineDistanceKm(track[i - 1], track[i]);
    }
    return acc;
  }, [track]);

  const latestSpeedMs = useMemo(() => {
    if (track.length < 2) return null;
    const last = track[track.length - 1];
    const prev = track[track.length - 2];
    if (!last.timestamp || !prev.timestamp) return null;
    const lastTs = new Date(last.timestamp).getTime();
    const prevTs = new Date(prev.timestamp).getTime();
    const deltaSeconds = (lastTs - prevTs) / 1000;
    if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0) return null;
    return (haversineDistanceKm(prev, last) * 1000) / deltaSeconds; // m/s
  }, [track]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) {
      return;
    }

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: MARS_RASTER_STYLE,
      center: [137.4, -4.6],
      zoom: 5,
      minZoom: 1,
      maxZoom: 10,
      dragRotate: false,
      pitchWithRotate: false,
      attributionControl: false,
      interactive: !disableInteractivity,
    });

    if (!disableInteractivity) {
      map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
    } else {
      map.scrollZoom.disable();
      map.dragPan.disable();
      map.doubleClickZoom.disable();
      map.keyboard.disable();
      map.dragRotate.disable();
      map.touchZoomRotate.disableRotation();
    }
    map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left');

    map.on('load', () => {
      setMapReady(true);
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [disableInteractivity]);

  useEffect(() => {
    if (!mapRef.current || !mapReady || !containerRef.current) {
      return;
    }
    mapRef.current.resize();
  }, [mapReady]);

  useEffect(() => {
    if (!mapRef.current || !mapReady) {
      return;
    }

    const map = mapRef.current;
    const sourceId = 'rover-track';

    if (!track.length) {
      if (map.getLayer(sourceId)) map.removeLayer(sourceId);
      if (map.getSource(sourceId)) map.removeSource(sourceId);
      return;
    }

    const geojson: FeatureCollection<LineString> = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'LineString',
            coordinates: track.map((point) => [point.lon, point.lat]),
          },
        },
      ],
    };

    if (map.getSource(sourceId)) {
      (map.getSource(sourceId) as GeoJSONSource).setData(geojson);
    } else {
      map.addSource(sourceId, {
        type: 'geojson',
        data: geojson,
      });
      map.addLayer({
        id: sourceId,
        type: 'line',
        source: sourceId,
        paint: {
          'line-color': '#22d3ee',
          'line-width': 3,
          'line-opacity': 0.85,
        },
      });
    }
  }, [track, mapReady]);

  useEffect(() => {
    if (!mapRef.current || !mapReady || !latestPoint) {
      return;
    }

    const map = mapRef.current;
    const targetLngLat: [number, number] = [latestPoint.lon, latestPoint.lat];

    if (!markerRef.current) {
      const markerEl = document.createElement('div');
      markerEl.style.width = '22px';
      markerEl.style.height = '22px';
      markerEl.style.borderRadius = '50%';
      markerEl.style.background = 'linear-gradient(135deg, #22d3ee, #0ea5e9)';
      markerEl.style.boxShadow = '0 0 12px rgba(34,211,238,0.6)';
      markerEl.style.border = '2px solid rgba(15, 23, 42, 0.85)';
      markerEl.style.display = 'flex';
      markerEl.style.alignItems = 'center';
      markerEl.style.justifyContent = 'center';
      markerEl.style.color = '#0f172a';
      markerEl.style.fontSize = '10px';
      markerEl.style.fontWeight = '700';
      markerEl.style.transform = 'rotate(0deg)';
      markerEl.title = 'Current rover position';
      markerEl.textContent = '▲';

      markerRef.current = new maplibregl.Marker({ element: markerEl, anchor: 'center' }).setLngLat(targetLngLat).addTo(map);
    } else {
      markerRef.current.setLngLat(targetLngLat);
    }

    const heading = roverState?.position.heading ?? null;
    if (heading !== null && markerRef.current) {
      markerRef.current.getElement().style.transform = `rotate(${heading}deg)`;
    }

    const currentCenter = map.getCenter();
    const needsRecentre = Math.abs(currentCenter.lng - targetLngLat[0]) > 0.05 || Math.abs(currentCenter.lat - targetLngLat[1]) > 0.05;
    if (needsRecentre) {
      map.easeTo({
        center: targetLngLat,
        duration: 900,
        zoom: Math.max(map.getZoom(), 6.5),
      });
    }
  }, [latestPoint, roverState, mapReady]);

  const headingReadable = roverState ? `${roverState.position.heading.toFixed(0)}°` : '—';
  const elevationReadable = roverState ? `${roverState.position.elevation.toFixed(0)} m` : '—';
  const latestSpeedReadable = latestSpeedMs !== null ? `${(latestSpeedMs * 3.6).toFixed(2)} km/h` : '—';
  const totalDistanceReadable = `${totalDistanceKm.toFixed(2)} km`;
  const latestLatLon = latestPoint ? `${latestPoint.lat.toFixed(4)}° ${latestPoint.lat >= 0 ? 'N' : 'S'} • ${latestPoint.lon.toFixed(4)}° ${latestPoint.lon >= 0 ? 'E' : 'W'}` : 'Awaiting coordinates';

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl">
      <div ref={containerRef} className="absolute inset-0" aria-label="Mars basemap" />

      <div className="pointer-events-none absolute inset-x-4 bottom-4 flex flex-wrap gap-3 text-[11px]">
        <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-border/60 bg-bg-primary/80 px-4 py-2 backdrop-blur" title="Latest geodetic fix from telemetry stream">
          <span className="text-gray-400">Location</span>
          <span className="font-mono text-xs text-white">{latestLatLon}</span>
        </div>
        <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-border/60 bg-bg-primary/80 px-4 py-2 backdrop-blur" title="Aggregate traverse distance derived from rover track">
          <span className="text-gray-400">Distance</span>
          <span className="font-semibold text-white">{totalDistanceReadable}</span>
        </div>
        <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-border/60 bg-bg-primary/80 px-4 py-2 backdrop-blur" title="Instantaneous surface speed">
          <span className="text-gray-400">Speed</span>
          <span className="font-semibold text-white">{latestSpeedReadable}</span>
        </div>
        <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-border/60 bg-bg-primary/80 px-4 py-2 backdrop-blur" title="Current heading and elevation">
          <span className="text-gray-400">Heading</span>
          <span className="font-semibold text-white">{headingReadable}</span>
          <span className="text-gray-500">• Elev</span>
          <span className="font-semibold text-white">{elevationReadable}</span>
        </div>
      </div>

      <div className="pointer-events-none absolute left-4 top-4 flex flex-col gap-2 text-[10px]">
        <span className="pointer-events-auto rounded-full border border-border/60 bg-bg-primary/80 px-3 py-1 uppercase tracking-[0.35em] text-gray-400" title="USGS / NASA public Mars basemap">
          MGS / Viking Composite
        </span>
        <span className="pointer-events-auto rounded-full border border-border/60 bg-bg-primary/80 px-3 py-1 uppercase tracking-[0.35em] text-gray-400" title="Toggle overlays from toolbar to layer additional data products">Use overlays to enable hazard & science layers</span>
      </div>
    </div>
  );
}
