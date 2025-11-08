'use client';

import { XMarkIcon, CheckCircleIcon, ExclamationTriangleIcon, InformationCircleIcon, XCircleIcon } from '@heroicons/react/24/outline';
import { useEffect } from 'react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastProps {
  id: string;
  type: ToastType;
  title: string;
  message: string;
  duration?: number;
  onClose: (id: string) => void;
}

export default function Toast({ id, type, title, message, duration = 5000, onClose }: ToastProps) {
  useEffect(() => {
    if (duration > 0) {
      const timer = setTimeout(() => {
        onClose(id);
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [id, duration, onClose]);

  const getIcon = () => {
    switch (type) {
      case 'success': return <CheckCircleIcon className="w-5 h-5 text-nominal" />;
      case 'error': return <XCircleIcon className="w-5 h-5 text-critical" />;
      case 'warning': return <ExclamationTriangleIcon className="w-5 h-5 text-warning" />;
      case 'info': return <InformationCircleIcon className="w-5 h-5 text-blue-500" />;
    }
  };

  const getBorderColor = () => {
    switch (type) {
      case 'success': return 'border-l-nominal';
      case 'error': return 'border-l-critical';
      case 'warning': return 'border-l-warning';
      case 'info': return 'border-l-blue-500';
    }
  };

  return (
    <div className={`bg-bg-secondary border border-border ${getBorderColor()} border-l-4 rounded shadow-2xl p-4 min-w-[320px] max-w-md animate-slide-in-right`}>
      <div className="flex items-start gap-3">
        {getIcon()}
        <div className="flex-1">
          <div className="text-sm font-semibold text-white mb-1">{title}</div>
          <div className="text-xs text-gray-400 leading-relaxed">{message}</div>
        </div>
        <button 
          onClick={() => onClose(id)}
          className="text-gray-500 hover:text-white transition-colors"
        >
          <XMarkIcon className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
