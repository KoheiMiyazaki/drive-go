import React from 'react';
import {
  getColorById,
  getLocationById,
  type ColorId,
  type LocationId,
  type VehicleId,
} from '../gameData';

/** えほんふうの りんご SVG */
export const AppleIcon: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    {/* かげ */}
    <ellipse cx="32" cy="57" rx="16" ry="4" fill="#4d3e31" opacity="0.16" />
    {/* はっぱ */}
    <path
      d="M32 18 C34 10 44 6 50 9 C48 18 40 22 32 20 Z"
      fill="#67be63"
      stroke="#4d3e31"
      strokeWidth="2.8"
      strokeLinejoin="round"
    />
    <path
      d="M34 18 C39 14 43 12 46 11"
      fill="none"
      stroke="#3b8639"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    {/* へた */}
    <path
      d="M31 20 C31 13 33 8 36 6"
      fill="none"
      stroke="#6d4827"
      strokeWidth="3.6"
      strokeLinecap="round"
    />
    {/* み */}
    <path
      d="M32 21 C22 15 11 23 13 37 C15 51 24 57 32 54 C40 57 49 51 51 37 C53 23 42 15 32 21 Z"
      fill="#ef4c3e"
      stroke="#4d3e31"
      strokeWidth="3"
      strokeLinejoin="round"
    />
    {/* したの くびれの こい いろ */}
    <path
      d="M17 42 C21 51 27 54 32 52 C37 54 43 51 47 42 C43 47 37 49 32 48 C27 49 21 47 17 42 Z"
      fill="#cc3126"
      opacity="0.45"
    />
    {/* つや */}
    <ellipse
      cx="23"
      cy="31"
      rx="4.6"
      ry="7.8"
      transform="rotate(-18 23 31)"
      fill="#ff9e92"
      opacity="0.82"
    />
    <circle cx="20.5" cy="41.5" r="2.1" fill="#ffc4ba" opacity="0.7" />
  </svg>
);

/** くるま プレビュー SVG（えらんだ いろに リアルタイムで かわる！） */
export const VehiclePreviewSvg: React.FC<{
  vehicleId: VehicleId;
  colorId: ColorId;
  className?: string;
}> = ({ vehicleId, colorId, className = 'w-12 h-12' }) => {
  const c = getColorById(colorId);
  const ink = '#4d3e31';

  if (vehicleId === 'bike') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <g transform="rotate(28 32 32)">
          {/* たいや */}
          <rect x="27" y="6" width="10" height="16" rx="5" fill="#464b54" stroke={ink} strokeWidth="2.6" />
          <rect x="27" y="42" width="10" height="16" rx="5" fill="#464b54" stroke={ink} strokeWidth="2.6" />
          {/* はんどる */}
          <path d="M16 23 Q32 16 48 23" fill="none" stroke={ink} strokeWidth="4.2" strokeLinecap="round" />
          <circle cx="15" cy="23.5" r="2.8" fill={c.bodyDark} stroke={ink} strokeWidth="1.8" />
          <circle cx="49" cy="23.5" r="2.8" fill={c.bodyDark} stroke={ink} strokeWidth="1.8" />
          {/* ぼでぃ */}
          <rect x="22" y="16" width="20" height="33" rx="9" fill={c.body} stroke={ink} strokeWidth="2.8" />
          {/* まえの らいと */}
          <ellipse cx="32" cy="18" rx="6" ry="3.2" fill="#fff7b8" stroke={ink} strokeWidth="2" />
          {/* しゃいん */}
          <rect x="25.5" y="21" width="5" height="22" rx="2.5" fill={c.bodyLight} opacity="0.65" />
          {/* へるめっと */}
          <circle cx="32" cy="34" r="9.5" fill={c.helmet} stroke={ink} strokeWidth="2.6" />
          <path d="M25.5 29.5 Q32 25 38.5 29.5" fill="none" stroke="#6aa5d9" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="29" cy="33" r="1.8" fill="#ffffff" opacity="0.9" />
          {/* びん */}
          <rect x="29" y="45" width="6" height="4" rx="1.8" fill="#ff7466" stroke={ink} strokeWidth="1.6" />
        </g>
      </svg>
    );
  }

  if (vehicleId === 'bus') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <g transform="rotate(28 32 32)">
          {/* みらー */}
          <rect x="14.5" y="10.5" width="5.5" height="3.6" rx="1.8" fill={c.bodyDark} stroke={ink} strokeWidth="2" />
          <rect x="44" y="10.5" width="5.5" height="3.6" rx="1.8" fill={c.bodyDark} stroke={ink} strokeWidth="2" />
          {/* ながめの ぼでぃ */}
          <rect x="19" y="2" width="26" height="60" rx="7.5" fill={c.body} stroke={ink} strokeWidth="2.8" />
          {/* まえの まど */}
          <rect x="22" y="5.5" width="20" height="8" rx="3" fill="#7c909c" stroke={ink} strokeWidth="2" />
          <path d="M24.5 8 L33.5 8" stroke="#dceef8" strokeWidth="1.9" strokeLinecap="round" opacity="0.85" />
          {/* やね */}
          <rect x="21.5" y="15.5" width="21" height="40" rx="4.5" fill="#f9f5e6" stroke={ink} strokeWidth="2.1" />
          {/* やねの えあこん 2こ */}
          <rect x="26" y="21" width="12" height="9" rx="2.8" fill={c.bodyLight} stroke={ink} strokeWidth="1.7" />
          <line x1="28.5" y1="25.5" x2="35.5" y2="25.5" stroke={ink} strokeWidth="1.5" strokeLinecap="round" />
          <rect x="26.5" y="34" width="11" height="8" rx="2.5" fill={c.bodyLight} stroke={ink} strokeWidth="1.6" />
          <rect x="27.5" y="46.5" width="9" height="5" rx="2" fill="#e5dec8" stroke={ink} strokeWidth="1.5" />
          {/* うしろの らいと */}
          <rect x="22" y="57.5" width="5.5" height="2.8" rx="1.2" fill="#ff7361" />
          <rect x="36.5" y="57.5" width="5.5" height="2.8" rx="1.2" fill="#ff7361" />
        </g>
      </svg>
    );
  }

  if (vehicleId === 'sports') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <g transform="rotate(26 32 32)">
          {/* みらー */}
          <ellipse cx="14.5" cy="24" rx="4" ry="2.4" fill={c.bodyDark} stroke={ink} strokeWidth="2" />
          <ellipse cx="49.5" cy="24" rx="4" ry="2.4" fill={c.bodyDark} stroke={ink} strokeWidth="2" />
          {/* ぼでぃ */}
          <path
            d="M32 7 C43 7 47 16 47 28 L47 45 C47 52 43 56 32 56 C21 56 17 52 17 45 L17 28 C17 16 21 7 32 7 Z"
            fill={c.body}
            stroke={ink}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          {/* ぼんねっと すじ */}
          <path d="M25 11 L27 21 M39 11 L37 21" stroke={c.bodyDark} strokeWidth="2" strokeLinecap="round" opacity="0.55" />
          {/* つや */}
          <path d="M24 13 Q26 11 32 10.5 Q38 11 40 13" fill="none" stroke={c.bodyLight} strokeWidth="2.6" strokeLinecap="round" opacity="0.85" />
          {/* ふろんと ぐらす */}
          <path
            d="M21 23 Q32 18 43 23 L40 31 Q32 28.5 24 31 Z"
            fill="#6c7985"
            stroke={ink}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path d="M24.5 24 L31 22" stroke="#dce9f2" strokeWidth="2" strokeLinecap="round" opacity="0.75" />
          {/* やね */}
          <rect x="24" y="30" width="16" height="10" rx="4" fill={c.roof} stroke={ink} strokeWidth="1.9" />
          {/* りあ ぐらす */}
          <path
            d="M24 41 Q32 43 40 41 L42 47 Q32 50 22 47 Z"
            fill="#626f7a"
            stroke={ink}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* ういんぐ */}
          <rect x="19" y="48.5" width="26" height="4.5" rx="2.2" fill={c.bodyDark} stroke={ink} strokeWidth="2" />
          {/* らいと */}
          <ellipse cx="22.5" cy="12" rx="2.8" ry="1.8" transform="rotate(-24 22.5 12)" fill="#fff8c4" />
          <ellipse cx="41.5" cy="12" rx="2.8" ry="1.8" transform="rotate(24 41.5 12)" fill="#fff8c4" />
        </g>
      </svg>
    );
  }

  // ふつうしゃ (sedan)
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <g transform="rotate(24 32 32)">
        {/* みらー */}
        <ellipse cx="14" cy="24" rx="4" ry="2.6" fill={c.bodyDark} stroke={ink} strokeWidth="2" />
        <ellipse cx="50" cy="24" rx="4" ry="2.6" fill={c.bodyDark} stroke={ink} strokeWidth="2" />
        {/* ぼでぃ */}
        <rect x="17" y="9" width="30" height="46" rx="11" fill={c.body} stroke={ink} strokeWidth="2.8" />
        {/* まえの らいと */}
        <circle cx="23.5" cy="13" r="3" fill="#fff8c4" stroke={ink} strokeWidth="1.5" />
        <circle cx="40.5" cy="13" r="3" fill="#fff8c4" stroke={ink} strokeWidth="1.5" />
        {/* ふろんと ぐらす */}
        <path
          d="M21 23 Q32 18.5 43 23 L41 31 Q32 29 23 31 Z"
          fill="#7c96a8"
          stroke={ink}
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <path d="M25 24 L31 22.5" stroke="#e4f3fc" strokeWidth="2" strokeLinecap="round" opacity="0.85" />
        {/* やね */}
        <rect x="22" y="30" width="20" height="12" rx="5" fill={c.bodyLight} stroke={ink} strokeWidth="2" />
        {/* りあ ぐらす */}
        <path
          d="M23 42.5 Q32 44.5 41 42.5 L42 48.5 Q32 51 22 48.5 Z"
          fill="#6f8799"
          stroke={ink}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* うしろ らいと */}
        <rect x="21" y="51.5" width="6" height="2.8" rx="1.2" fill="#ff7361" />
        <rect x="37" y="51.5" width="6" height="2.8" rx="1.2" fill="#ff7361" />
      </g>
    </svg>
  );
};

export const PauseIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
    <rect x="6" y="4.5" width="4.5" height="15" rx="2.2" />
    <rect x="13.5" y="4.5" width="4.5" height="15" rx="2.2" />
  </svg>
);

export const PlayIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
    <path d="M7.5 5.2 C7.5 4.2 8.6 3.6 9.5 4.1 L19.2 10.9 C19.9 11.4 19.9 12.6 19.2 13.1 L9.5 19.9 C8.6 20.4 7.5 19.8 7.5 18.8 Z" />
  </svg>
);

export const SoundOnIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M11 5L6 9H3v6h3l5 4V5z" fill="currentColor" />
    <path d="M15.5 8.5a5 5 0 0 1 0 7" />
    <path d="M18.8 5.5a9.5 9.5 0 0 1 0 13" />
  </svg>
);

export const SoundOffIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M11 5L6 9H3v6h3l5 4V5z" fill="currentColor" />
    <line x1="16" y1="9" x2="21" y2="15" />
    <line x1="21" y1="9" x2="16" y2="15" />
  </svg>
);

export const InstallIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3v12" />
    <polyline points="7 10 12 15 17 10" />
    <path d="M5 19h14a2 2 0 0 0 2-2v-1" />
    <path d="M3 16v1a2 2 0 0 0 2 2" />
  </svg>
);

export const ShareIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 15V4" />
    <polyline points="8 8 12 4 16 8" />
    <path d="M5 12v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
  </svg>
);

export const ArrowLeftHintIcon: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="arrowLeftGrad" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#ff9b87" />
        <stop offset="100%" stopColor="#ffe599" />
      </linearGradient>
    </defs>
    <path
      d="M8 24 L23 11 L23 18 L40 18 L40 30 L23 30 L23 37 Z"
      fill="url(#arrowLeftGrad)"
      stroke="#fffdf7"
      strokeWidth="3.5"
      strokeLinejoin="round"
    />
  </svg>
);

export const ArrowRightHintIcon: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="arrowRightGrad" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#ffe599" />
        <stop offset="100%" stopColor="#8ed4f7" />
      </linearGradient>
    </defs>
    <path
      d="M40 24 L25 11 L25 18 L8 18 L8 30 L25 30 L25 37 Z"
      fill="url(#arrowRightGrad)"
      stroke="#fffdf7"
      strokeWidth="3.5"
      strokeLinejoin="round"
    />
  </svg>
);

/** シークバー・ルート・バナーに表示する 7つの ちてん イラストアイコン */
export const LocationMiniIcon: React.FC<{
  locationId: LocationId;
  className?: string;
}> = ({ locationId, className = 'w-9 h-9' }) => {
  const loc = getLocationById(locationId);
  if (loc.imagePath) {
    return (
      <span
        className={`${className} relative inline-flex items-center justify-center rounded-full overflow-hidden border-[2.2px] border-[#4d3e31] bg-[#fffdf4] shadow-sm`}
      >
        <img
          src={loc.imagePath}
          alt={loc.label}
          referrerPolicy="no-referrer"
          draggable={false}
          className="w-full h-full object-cover scale-[1.08]"
          style={
            locationId === 'airport'
              ? { objectPosition: '42% 55%' }
              : undefined
          }
        />
      </span>
    );
  }

  const ink = '#4d3e31';
  const bgMap: Record<LocationId, string> = {
    kindergarten: '#ffe4ea',
    mall: '#fff1cc',
    station: '#ddf3e0',
    office: '#dcecfc',
    supermarket: '#e5f5d8',
    airport: '#d8f1fc',
    restaurant: '#ffe4dc',
  };

  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="28" fill={bgMap[locationId]} stroke={ink} strokeWidth="3.2" />
      {locationId === 'kindergarten' && (
        <g>
          <rect x="17" y="28" width="30" height="18" rx="4" fill="#f9e3b4" stroke={ink} strokeWidth="2.6" />
          <path d="M13 30 L32 14 L51 30 Z" fill="#ef6a56" stroke={ink} strokeWidth="2.6" strokeLinejoin="round" />
          <rect x="22" y="34" width="7" height="7" fill="#8ac8f2" stroke={ink} strokeWidth="1.8" />
          <rect x="35" y="34" width="7" height="7" fill="#8ac8f2" stroke={ink} strokeWidth="1.8" />
          <circle cx="32" cy="25" r="4.5" fill="#fffdf7" stroke={ink} strokeWidth="2" />
          <path d="M42 14 L52 18 L42 22 Z" fill="#ffd54a" stroke={ink} strokeWidth="1.8" strokeLinejoin="round" />
        </g>
      )}
      {locationId === 'mall' && (
        <g>
          <path d="M25 23 A7 7 0 0 1 39 23" fill="none" stroke="#c97816" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M19 24 L45 24 L48 47 L16 47 Z" fill="#ff9259" stroke={ink} strokeWidth="2.6" strokeLinejoin="round" />
          <circle cx="32" cy="35" r="5.5" fill="#ffe159" stroke={ink} strokeWidth="2.2" />
        </g>
      )}
      {locationId === 'station' && (
        <g>
          <line x1="16" y1="48" x2="48" y2="48" stroke="#7c746a" strokeWidth="3" strokeLinecap="round" />
          <rect x="18" y="17" width="28" height="28" rx="7" fill="#52bf72" stroke={ink} strokeWidth="2.6" />
          <rect x="19" y="33" width="26" height="4" fill="#fffdf7" />
          <rect x="22" y="22" width="20" height="9" rx="3" fill="#9cd6f7" stroke={ink} strokeWidth="2" />
          <circle cx="24" cy="41" r="2.8" fill="#ffea75" />
          <circle cx="40" cy="41" r="2.8" fill="#ffea75" />
        </g>
      )}
      {locationId === 'office' && (
        <g>
          <rect x="19" y="14" width="26" height="35" rx="4" fill="#4e8ed1" stroke={ink} strokeWidth="2.6" />
          <rect x="23" y="20" width="4.5" height="5" fill="#e8f5ff" />
          <rect x="30" y="20" width="4.5" height="5" fill="#e8f5ff" />
          <rect x="37" y="20" width="4.5" height="5" fill="#e8f5ff" />
          <rect x="23" y="28" width="4.5" height="5" fill="#e8f5ff" />
          <rect x="30" y="28" width="4.5" height="5" fill="#e8f5ff" />
          <rect x="37" y="28" width="4.5" height="5" fill="#e8f5ff" />
          <rect x="28" y="42" width="8" height="7" fill="#ffe585" />
        </g>
      )}
      {locationId === 'supermarket' && (
        <g>
          <rect x="17" y="31" width="30" height="16" rx="4" fill="#68b863" stroke={ink} strokeWidth="2.6" />
          <path d="M25 34 V45 M32 34 V45 M39 34 V45" stroke="#528040" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="32" cy="26" r="10" fill="#ef493c" stroke={ink} strokeWidth="2.4" />
          <ellipse cx="37" cy="16" rx="5.5" ry="3" transform="rotate(-26 37 16)" fill="#73cc65" stroke={ink} strokeWidth="1.8" />
        </g>
      )}
      {locationId === 'airport' && (
        <g transform="translate(32 32) rotate(-32)">
          <path d="M-2 -17 L7 -17 L4 0 L7 17 L-2 17 L-6 0 Z" fill="#4fa3f0" stroke={ink} strokeWidth="2.2" strokeLinejoin="round" />
          <rect x="-18" y="-5" width="36" height="10" rx="5" fill="#fffdf7" stroke={ink} strokeWidth="2.2" />
          <path d="M-16 -2 L-19 -9 L-11 -3 Z" fill="#ef6a56" stroke={ink} strokeWidth="2" strokeLinejoin="round" />
        </g>
      )}
      {locationId === 'restaurant' && (
        <g>
          <circle cx="32" cy="33" r="13" fill="#fffdf7" stroke="#c94c38" strokeWidth="3" />
          <circle cx="32" cy="33" r="6.5" fill="#ffd257" />
          <path d="M13 45 V21 M10 21 V28 M16 21 V28" stroke="#5c534a" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M51 45 V20" stroke="#5c534a" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M51 20 Q56 28 51 34 Z" fill="#d3dae0" stroke="#5c534a" strokeWidth="1.6" />
        </g>
      )}
    </svg>
  );
};

