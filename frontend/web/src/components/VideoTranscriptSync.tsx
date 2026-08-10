import React, { useState } from 'react';

export interface TranscriptSegment {
  id: string;
  startSec: number;
  endSec: number;
  text: string;
}

interface VideoTranscriptSyncProps {
  segments: TranscriptSegment[];
  currentTime: number;
  onSeek: (timeSec: number) => void;
}

export const VideoTranscriptSync: React.FC<VideoTranscriptSyncProps> = ({ segments, currentTime, onSeek }) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredSegments = segments.filter(seg =>
    seg.text.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col h-[400px] text-slate-100">
      <div className="mb-3">
        <h4 className="text-sm font-bold text-slate-200">Interactive Lesson Transcript</h4>
        <input
          type="text"
          placeholder="Search transcript..."
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          className="mt-2 w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-sky-500"
        />
      </div>

      <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 custom-scrollbar">
        {filteredSegments.map(seg => {
          const isActive = currentTime >= seg.startSec && currentTime < seg.endSec;
          return (
            <button
              key={seg.id}
              onClick={() => onSeek(seg.startSec)}
              className={`w-full text-left p-2 rounded-lg text-xs transition-colors flex gap-3 items-start ${
                isActive
                  ? 'bg-sky-950/60 text-sky-300 border border-sky-800/60 font-medium'
                  : 'hover:bg-slate-800/60 text-slate-300'
              }`}
            >
              <span className="font-mono text-[10px] text-slate-500 mt-0.5">
                {Math.floor(seg.startSec / 60)}:{String(Math.floor(seg.startSec % 60)).padStart(2, '0')}
              </span>
              <span className="flex-1 leading-relaxed">{seg.text}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

