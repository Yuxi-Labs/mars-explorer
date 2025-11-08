'use client';

import { useState } from 'react';
import { MapPinIcon, ArrowUpIcon } from '@heroicons/react/24/solid';

export default function MapView() {
  const [zoom, setZoom] = useState(1);
  
  // Simulated rover path (in pixel coordinates relative to map)
  const path = [
    { x: 50, y: 150 },
    { x: 80, y: 140 },
    { x: 110, y: 135 },
    { x: 150, y: 130 },
    { x: 190, y: 125 },
    { x: 220, y: 120 },
  ];
  
  return (
    <div className="h-full bg-bg-primary flex flex-col">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <h3 className="text-xs font-semibold text-white uppercase tracking-wide">Map View</h3>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setZoom(Math.max(0.5, zoom - 0.25))}
            className="px-2 py-1 text-[10px] bg-bg-secondary hover:bg-bg-tertiary border border-border rounded transition-colors text-white"
          >
            −
          </button>
          <span className="text-[10px] text-gray-500 w-12 text-center">{Math.round(zoom * 100)}%</span>
          <button 
            onClick={() => setZoom(Math.min(3, zoom + 0.25))}
            className="px-2 py-1 text-[10px] bg-bg-secondary hover:bg-bg-tertiary border border-border rounded transition-colors text-white"
          >
            +
          </button>
        </div>
      </div>
      
      <div className="flex-1 overflow-auto bg-bg-tertiary">
        <div className="relative min-h-full flex items-center justify-center p-8">
          <div 
            className="relative bg-gradient-to-br from-amber-950/20 to-red-950/20 border border-border rounded"
            style={{ 
              width: `${400 * zoom}px`, 
              height: `${300 * zoom}px`,
              transform: `scale(${zoom})`,
              transformOrigin: 'center'
            }}
          >
            {/* Grid overlay */}
            <svg className="absolute inset-0 w-full h-full opacity-20">
              <defs>
                <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#666" strokeWidth="0.5"/>
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#grid)" />
            </svg>
            
            {/* Path */}
            <svg className="absolute inset-0 w-full h-full">
              <polyline
                points={path.map(p => `${p.x},${p.y}`).join(' ')}
                fill="none"
                stroke="#3b82f6"
                strokeWidth="2"
                strokeDasharray="4 2"
                opacity="0.6"
              />
              
              {/* Path points */}
              {path.slice(0, -1).map((point, i) => (
                <circle
                  key={i}
                  cx={point.x}
                  cy={point.y}
                  r="3"
                  fill="#3b82f6"
                  opacity="0.5"
                />
              ))}
            </svg>
            
            {/* Rover position (last point in path) */}
            <div 
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ 
                left: `${path[path.length - 1].x}px`, 
                top: `${path[path.length - 1].y}px` 
              }}
            >
              <div className="relative">
                <MapPinIcon className="w-6 h-6 text-nominal drop-shadow-lg animate-bounce" />
                <ArrowUpIcon 
                  className="absolute top-1 left-1/2 -translate-x-1/2 w-3 h-3 text-white"
                  style={{ transform: 'translateX(-50%) rotate(135deg)' }}
                />
              </div>
            </div>
            
            {/* Coordinates overlay */}
            <div className="absolute bottom-2 left-2 text-[10px] text-gray-500 bg-bg-primary/80 px-2 py-1 rounded border border-border">
              <div>18.4451°N, 77.4509°E</div>
              <div className="text-gray-600">Elevation: -2540m</div>
            </div>
            
            {/* Heading indicator */}
            <div className="absolute top-2 right-2 text-[10px] text-gray-500 bg-bg-primary/80 px-2 py-1 rounded border border-border">
              <div>Heading: 135° SE</div>
              <div className="text-gray-600">Speed: 0.05 m/s</div>
            </div>
          </div>
        </div>
      </div>
      
      <div className="px-4 py-2 border-t border-border bg-bg-secondary">
        <div className="flex items-center justify-between text-[10px]">
          <div className="text-gray-500">
            <span className="text-white font-semibold">Total Distance:</span> 12.4 km
          </div>
          <div className="text-gray-500">
            <span className="text-white font-semibold">Today:</span> 47.2 m
          </div>
        </div>
      </div>
    </div>
  );
}
