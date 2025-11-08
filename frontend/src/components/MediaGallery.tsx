'use client';

import { PhotoIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { useState } from 'react';

interface MediaItem {
  id: string;
  url: string;
  camera: string;
  sol: number;
  timestamp: string;
  description: string;
}

export default function MediaGallery() {
  const [selectedImage, setSelectedImage] = useState<MediaItem | null>(null);
  
  const media: MediaItem[] = [
    { id: '1', url: '/placeholder1.jpg', camera: 'NAVCAM', sol: 142, timestamp: '08:15:32', description: 'Navigation camera view - terrain ahead' },
    { id: '2', url: '/placeholder2.jpg', camera: 'HAZCAM', sol: 142, timestamp: '08:16:45', description: 'Hazard avoidance camera - obstacle detection' },
    { id: '3', url: '/placeholder3.jpg', camera: 'MASTCAM', sol: 142, timestamp: '08:18:12', description: 'Mast camera - panoramic view' },
    { id: '4', url: '/placeholder4.jpg', camera: 'NAVCAM', sol: 141, timestamp: '14:22:08', description: 'Navigation camera - path verification' },
  ];

  return (
    <div className="h-full bg-bg-primary flex flex-col">
      <div className="px-4 py-3 border-b border-border">
        <h3 className="text-xs font-semibold text-white uppercase tracking-wide">Media Gallery</h3>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4">
        <div className="grid grid-cols-2 gap-3">
          {media.map((item) => (
            <div 
              key={item.id} 
              className="group cursor-pointer border border-border hover:border-blue-500 rounded overflow-hidden transition-all"
              onClick={() => setSelectedImage(item)}
            >
              <div className="aspect-video bg-bg-tertiary flex items-center justify-center">
                <PhotoIcon className="w-12 h-12 text-gray-700" />
              </div>
              <div className="p-2 bg-bg-secondary">
                <div className="text-[10px] text-gray-500 mb-0.5">{item.camera} • Sol {item.sol}</div>
                <div className="text-[11px] text-white truncate">{item.description}</div>
                <div className="text-[10px] text-gray-600 mt-0.5">{item.timestamp} UTC</div>
              </div>
            </div>
          ))}
        </div>
      </div>
      
      {/* Lightbox */}
      {selectedImage && (
        <div className="fixed inset-0 bg-black/90 z-[9999] flex items-center justify-center p-8" onClick={() => setSelectedImage(null)}>
          <div className="relative max-w-5xl w-full" onClick={(e) => e.stopPropagation()}>
            <button 
              onClick={() => setSelectedImage(null)}
              className="absolute -top-12 right-0 text-white hover:text-gray-300 transition-colors"
            >
              <XMarkIcon className="w-8 h-8" />
            </button>
            
            <div className="bg-bg-primary border border-border rounded-lg overflow-hidden">
              <div className="aspect-video bg-bg-tertiary flex items-center justify-center">
                <PhotoIcon className="w-32 h-32 text-gray-700" />
              </div>
              
              <div className="p-6 border-t border-border">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <div className="text-sm text-gray-500 mb-1">{selectedImage.camera} Camera</div>
                    <div className="text-lg text-white font-semibold">{selectedImage.description}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-gray-500">Sol {selectedImage.sol}</div>
                    <div className="text-xs text-gray-600">{selectedImage.timestamp} UTC</div>
                  </div>
                </div>
                
                <div className="grid grid-cols-4 gap-4 text-xs">
                  <div>
                    <div className="text-gray-500 mb-1">Camera</div>
                    <div className="text-white font-mono">{selectedImage.camera}</div>
                  </div>
                  <div>
                    <div className="text-gray-500 mb-1">Sol</div>
                    <div className="text-white font-mono">{selectedImage.sol}</div>
                  </div>
                  <div>
                    <div className="text-gray-500 mb-1">Timestamp</div>
                    <div className="text-white font-mono">{selectedImage.timestamp}</div>
                  </div>
                  <div>
                    <div className="text-gray-500 mb-1">Size</div>
                    <div className="text-white font-mono">2.4 MB</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
