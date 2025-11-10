'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronUpIcon, ChevronDownIcon } from '@heroicons/react/24/outline';

interface PanelProps {
  title: string;
  children: React.ReactNode;
  defaultHeight?: number;
  minHeight?: number;
  maxHeight?: number;
  collapsible?: boolean;
  resizable?: boolean;
}

export default function ResizablePanel({
  title,
  children,
  defaultHeight = 300,
  minHeight = 100,
  maxHeight = 800,
  collapsible = true,
  resizable = true,
}: PanelProps) {
  const [height, setHeight] = useState(defaultHeight);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const startY = useRef(0);
  const startHeight = useRef(0);

  const handleMouseDown = useCallback((event: React.MouseEvent<HTMLDivElement>) => {
    if (!resizable) return;
    setIsResizing(true);
    startY.current = event.clientY;
    startHeight.current = height;
    event.preventDefault();
  }, [height, resizable]);

  const handleMouseMove = useCallback((event: MouseEvent) => {
    const delta = startY.current - event.clientY;
    const nextHeight = Math.min(Math.max(startHeight.current + delta, minHeight), maxHeight);
    setHeight(nextHeight);
  }, [maxHeight, minHeight]);

  const handleMouseUp = useCallback(() => {
    setIsResizing(false);
  }, []);

  useEffect(() => {
    if (!isResizing) return;
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [handleMouseMove, handleMouseUp, isResizing]);

  return (
    <div
      className="flex flex-col bg-bg-secondary border border-border rounded overflow-hidden"
      style={{ height: isCollapsed ? 'auto' : `${height}px` }}
    >
      {/* Panel Header with resize handle */}
      {resizable && !isCollapsed && (
        <div
          className="h-1 cursor-ns-resize bg-border transition-colors hover:bg-mars"
          onMouseDown={handleMouseDown}
        />
      )}

      {/* Panel Title Bar */}
      <div className="flex items-center justify-between px-3 py-2 bg-bg-primary border-b border-border">
        <h3 className="text-xs font-semibold text-white uppercase tracking-wider">{title}</h3>
        <div className="flex items-center gap-1">
          {collapsible && (
            <button
              type="button"
              onClick={() => setIsCollapsed((prev) => !prev)}
              className="rounded p-1 transition-colors hover:bg-bg-tertiary"
            >
              {isCollapsed ? (
                <ChevronDownIcon className="w-3.5 h-3.5 text-gray-400" />
              ) : (
                <ChevronUpIcon className="w-3.5 h-3.5 text-gray-400" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Panel Content */}
      {!isCollapsed && (
        <div className="flex-1 overflow-auto">
          {children}
        </div>
      )}
    </div>
  );
}
