import React, {useState} from 'react';
import {Disc3, Music2} from 'lucide-react';
import type {ProceduralCoverStyle, Track} from '../types/music';

interface TrackArtworkProps {
  track: Track;
  className?: string;
  aspectClass?: string;
  priority?: boolean;
  showDuration?: boolean;
  children?: React.ReactNode;
}

const DEFAULT_STYLE: ProceduralCoverStyle = {
  from: '#18181D',
  via: '#231919',
  to: '#0E0E12',
  accent: '#FF5232',
  motif: 'rings',
};

function ProceduralSvgArt({style, title}: {style: ProceduralCoverStyle; title: string}) {
  return (
    <div
      className="relative h-full w-full overflow-hidden"
      style={{
        background: `linear-gradient(145deg, ${style.from} 0%, ${style.via} 52%, ${style.to} 100%)`,
      }}
      aria-label={title}
    >
      <svg
        viewBox="0 0 320 180"
        className="absolute inset-0 h-full w-full opacity-90"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        {style.motif === 'waves' && (
          <>
            <path
              d="M0 112 Q80 86 160 112 T320 112 V180 H0 Z"
              fill={style.accent}
              fillOpacity="0.14"
            />
            <path
              d="M0 132 Q80 108 160 132 T320 132 V180 H0 Z"
              fill={style.accent}
              fillOpacity="0.22"
            />
            <circle cx="242" cy="54" r="22" fill={style.accent} fillOpacity="0.28" />
            <circle cx="242" cy="54" r="36" stroke={style.accent} strokeOpacity="0.18" fill="none" strokeWidth="1.5" />
          </>
        )}
        {style.motif === 'vinyl' && (
          <>
            <circle cx="215" cy="92" r="78" fill="#0B0B0D" fillOpacity="0.65" stroke={style.accent} strokeOpacity="0.28" strokeWidth="1.5" />
            <circle cx="215" cy="92" r="56" stroke="#FFFFFF" strokeOpacity="0.09" fill="none" strokeWidth="1" />
            <circle cx="215" cy="92" r="38" stroke="#FFFFFF" strokeOpacity="0.08" fill="none" strokeWidth="1" />
            <circle cx="215" cy="92" r="20" fill={style.accent} fillOpacity="0.72" />
            <circle cx="215" cy="92" r="5" fill="#0B0B0D" />
          </>
        )}
        {style.motif === 'bars' && (
          <g fill={style.accent}>
            {Array.from({length: 14}).map((_, i) => {
              const heights = [36, 74, 52, 98, 118, 66, 88, 128, 72, 94, 58, 82, 46, 30];
              const h = heights[i % heights.length];
              return (
                <rect
                  key={i}
                  x={28 + i * 20}
                  y={162 - h}
                  width="10"
                  height={h}
                  rx="2"
                  fillOpacity={0.14 + (i % 4) * 0.08}
                />
              );
            })}
          </g>
        )}
        {style.motif === 'arcs' && (
          <g fill="none" stroke={style.accent}>
            <circle cx="80" cy="180" r="64" strokeOpacity="0.34" strokeWidth="1.5" />
            <circle cx="80" cy="180" r="98" strokeOpacity="0.24" strokeWidth="1.5" />
            <circle cx="80" cy="180" r="134" strokeOpacity="0.16" strokeWidth="1.5" />
            <circle cx="80" cy="180" r="172" strokeOpacity="0.1" strokeWidth="1.5" />
            <circle cx="238" cy="56" r="12" fill={style.accent} fillOpacity="0.5" stroke="none" />
          </g>
        )}
        {style.motif === 'rings' && (
          <g fill="none">
            <circle cx="160" cy="90" r="34" stroke={style.accent} strokeOpacity="0.55" strokeWidth="2" />
            <circle cx="160" cy="90" r="60" stroke={style.accent} strokeOpacity="0.28" strokeWidth="1.5" />
            <circle cx="160" cy="90" r="88" stroke="#FFFFFF" strokeOpacity="0.1" strokeWidth="1" />
            <circle cx="160" cy="90" r="118" stroke="#FFFFFF" strokeOpacity="0.06" strokeWidth="1" />
          </g>
        )}
        {style.motif === 'grid' && (
          <g stroke={style.accent}>
            <line x1="0" y1="45" x2="320" y2="45" strokeOpacity="0.12" />
            <line x1="0" y1="90" x2="320" y2="90" strokeOpacity="0.16" />
            <line x1="0" y1="135" x2="320" y2="135" strokeOpacity="0.12" />
            <line x1="80" y1="0" x2="80" y2="180" strokeOpacity="0.12" />
            <line x1="160" y1="0" x2="160" y2="180" strokeOpacity="0.18" />
            <line x1="240" y1="0" x2="240" y2="180" strokeOpacity="0.12" />
            <rect x="132" y="62" width="56" height="56" rx="12" fill={style.accent} fillOpacity="0.18" strokeOpacity="0.4" />
          </g>
        )}
      </svg>
      <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/15" />
      <div className="absolute left-3.5 top-3.5 text-white/35">
        {style.motif === 'vinyl' ? <Disc3 className="h-4 w-4" /> : <Music2 className="h-4 w-4" />}
      </div>
    </div>
  );
}

export const TrackArtwork: React.FC<TrackArtworkProps> = ({
  track,
  className = '',
  aspectClass = 'aspect-video',
  priority = false,
  showDuration = false,
  children,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const canShowImage = Boolean(track.thumbnail) && !imgFailed;

  return (
    <div className={`relative overflow-hidden bg-[#141418] ${aspectClass} ${className}`}>
      {canShowImage ? (
        <img
          src={track.thumbnail as string}
          alt={`${track.title} by ${track.artist}`}
          referrerPolicy="no-referrer"
          loading={priority ? 'eager' : 'lazy'}
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      ) : (
        <ProceduralSvgArt style={track.proceduralCover ?? DEFAULT_STYLE} title={track.title} />
      )}

      {showDuration && (
        <>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
          <span className="pointer-events-none absolute bottom-2 right-2 font-mono text-[11px] font-medium tracking-tight text-white/95 font-tabular">
            {track.durationLabel}
          </span>
        </>
      )}

      {children}
    </div>
  );
};
