import React, { useId } from 'react';

export type WatermarkVariant = 'seal' | 'minimal' | 'editorial';
export type WatermarkPosition = 'bottom-right' | 'top-left' | 'top-right' | 'inline';
export type WatermarkTone = 'cream' | 'sage' | 'ochre';

export interface PhucThoWatermarkSealProps {
  variant?: WatermarkVariant;
  position?: WatermarkPosition;
  opacity?: number;
  tone?: WatermarkTone;
  size?: number;
  className?: string;
}

const POSITION_CLASSES: Record<WatermarkPosition, string> = {
  'bottom-right': 'absolute bottom-2 right-2 z-10',
  'top-left': 'absolute top-2 left-2 z-10',
  'top-right': 'absolute top-2 right-2 z-10',
  inline: 'relative inline-flex shrink-0',
};

const TONE_PALETTE: Record<
  WatermarkTone,
  { stroke: string; accent: string; text: string; plateFill: string; plateOpacity: number }
> = {
  // Warm cream seal plate with soft sage-ochre hairline so it reads gently at opacity 0.18–0.22
  // on both pure-white product frames (#FFFFFF) and natural daylight photos.
  cream: {
    stroke: '#2D4A3E',
    accent: '#B8863B',
    text: '#2D4A3E',
    plateFill: '#FAF7F2',
    plateOpacity: 0.92,
  },
  sage: {
    stroke: '#2D4A3E',
    accent: '#2D4A3E',
    text: '#2D4A3E',
    plateFill: '#FAF7F2',
    plateOpacity: 0.5,
  },
  ochre: {
    stroke: '#B8863B',
    accent: '#2D4A3E',
    text: '#8F6322',
    plateFill: '#FAF7F2',
    plateOpacity: 0.72,
  },
};

/**
 * Reusable gentle brand watermark seal for Thực Dưỡng Hiện Đại Phúc Thọ.
 * Always non-interactive (pointer-events: none, user-select: none) so clicks & zoom remain unobstructed.
 */
export const PhucThoWatermarkSeal: React.FC<PhucThoWatermarkSealProps> = ({
  variant = 'seal',
  position = 'bottom-right',
  opacity = 0.2,
  tone = 'cream',
  size,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const palette = TONE_PALETTE[tone];
  const posClass = POSITION_CLASSES[position];

  const baseWrapperStyle: React.CSSProperties = {
    opacity,
    pointerEvents: 'none',
    userSelect: 'none',
    WebkitUserSelect: 'none',
  };

  if (variant === 'minimal') {
    return (
      <div
        aria-hidden="true"
        style={baseWrapperStyle}
        className={`${posClass} pointer-events-none select-none inline-flex items-center gap-1.5 px-2 py-1 rounded-full border ${className}`}
      >
        <svg
          width={size || 16}
          height={size || 16}
          viewBox="0 0 32 32"
          fill="none"
          className="shrink-0"
        >
          <circle
            cx="16"
            cy="16"
            r="13.5"
            fill={palette.plateFill}
            fillOpacity={palette.plateOpacity}
            stroke={palette.stroke}
            strokeWidth="1.2"
            strokeDasharray="2.5 2"
          />
          {/* Stylized rice stalk + yin-yang curve */}
          <path
            d="M16 6.5 C19.5 11.5 19.5 20.5 16 25.5"
            stroke={palette.stroke}
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <ellipse cx="13.5" cy="12" rx="2.1" ry="1.1" transform="rotate(-32 13.5 12)" fill={palette.accent} />
          <ellipse cx="18.5" cy="15.5" rx="2.1" ry="1.1" transform="rotate(32 18.5 15.5)" fill={palette.accent} />
          <ellipse cx="13.5" cy="19.5" rx="2.1" ry="1.1" transform="rotate(-32 13.5 19.5)" fill={palette.accent} />
        </svg>
        <span
          className="text-[8.5px] font-bold tracking-[0.14em] uppercase whitespace-nowrap"
          style={{ color: palette.text }}
        >
          PHÚC THỌ · ĂN LÀNH · SỐNG THỌ
        </span>
      </div>
    );
  }

  if (variant === 'editorial') {
    const dim = size || 210;
    const textPathId = `pt-ed-arc-${uid}`;
    return (
      <div
        aria-hidden="true"
        style={baseWrapperStyle}
        className={`${posClass} pointer-events-none select-none ${className}`}
      >
        <svg
          width={dim}
          height={dim}
          viewBox="0 0 220 220"
          fill="none"
          className="block max-w-full h-auto"
        >
          <defs>
            <path
              id={textPathId}
              d="M 110, 110 m -84, 0 a 84,84 0 1,1 168,0 a 84,84 0 1,1 -168,0"
            />
          </defs>
          {/* Outer dashed ceremonial ring */}
          <circle
            cx="110"
            cy="110"
            r="102"
            stroke={palette.stroke}
            strokeWidth="1.6"
            strokeDasharray="5 4"
          />
          <circle cx="110" cy="110" r="95" stroke={palette.accent} strokeWidth="0.9" />
          <circle cx="110" cy="110" r="68" stroke={palette.stroke} strokeWidth="1.1" strokeDasharray="3 3" />

          {/* Circular Motto */}
          <text
            fill={palette.text}
            fontSize="9.8"
            fontWeight="700"
            letterSpacing="3.4"
            fontFamily="'Be Vietnam Pro', system-ui, sans-serif"
          >
            <textPath href={`#${textPathId}`} startOffset="4%">
              PHÚC THỌ · ĂN LÀNH · HƯỞNG PHÚC · SỐNG THỌ ·
            </textPath>
          </text>

          {/* Yin-Yang Harmony Circle with Stylized Rice Stalk */}
          <circle cx="110" cy="110" r="46" stroke={palette.stroke} strokeWidth="1.5" />
          <path
            d="M110 64 A23 23 0 0 1 110 110 A23 23 0 0 0 110 156"
            stroke={palette.stroke}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <circle cx="110" cy="87" r="4" fill={palette.accent} />
          <circle cx="110" cy="133" r="4" stroke={palette.stroke} strokeWidth="1.5" />

          {/* Left & Right Stylized Rice Stalks Embracing Yin-Yang */}
          <g stroke={palette.stroke} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M84 148 C70 128 68 96 86 72" />
            <ellipse cx="72" cy="118" rx="5.5" ry="2.4" transform="rotate(-40 72 118)" fill={palette.accent} stroke="none" />
            <ellipse cx="73" cy="102" rx="5.5" ry="2.4" transform="rotate(-24 73 102)" fill={palette.accent} stroke="none" />
            <ellipse cx="78" cy="86" rx="5.2" ry="2.3" transform="rotate(-10 78 86)" fill={palette.accent} stroke="none" />

            <path d="M136 72 C150 92 152 124 134 148" />
            <ellipse cx="148" cy="102" rx="5.5" ry="2.4" transform="rotate(140 148 102)" fill={palette.accent} stroke="none" />
            <ellipse cx="147" cy="118" rx="5.5" ry="2.4" transform="rotate(156 147 118)" fill={palette.accent} stroke="none" />
            <ellipse cx="142" cy="134" rx="5.2" ry="2.3" transform="rotate(170 142 134)" fill={palette.accent} stroke="none" />
          </g>
        </svg>
      </div>
    );
  }

  // Default: variant="seal" — Circular dashed seal with stylized rice stalk + curved text
  const dim = size || 64;
  const sealArcId = `pt-seal-arc-${uid}`;

  return (
    <div
      aria-hidden="true"
      style={baseWrapperStyle}
      className={`${posClass} pointer-events-none select-none ${className}`}
    >
      <svg
        width={dim}
        height={dim}
        viewBox="0 0 120 120"
        fill="none"
        className="block drop-shadow-[0_1px_1px_rgba(44,42,38,0.12)]"
      >
        <defs>
          <path
            id={sealArcId}
            d="M 60, 60 m -43, 0 a 43,43 0 1,1 86,0 a 43,43 0 1,1 -86,0"
          />
        </defs>

        {/* Soft rice-paper backing plate */}
        <circle
          cx="60"
          cy="60"
          r="56"
          fill={palette.plateFill}
          fillOpacity={palette.plateOpacity}
        />

        {/* Outer dashed circle + fine inner border */}
        <circle
          cx="60"
          cy="60"
          r="54"
          stroke={palette.stroke}
          strokeWidth="1.8"
          strokeDasharray="4 3"
        />
        <circle
          cx="60"
          cy="60"
          r="33"
          stroke={palette.accent}
          strokeWidth="1.1"
          strokeDasharray="2.5 2.5"
        />

        {/* Circular Seal Text */}
        <text
          fill={palette.text}
          fontSize="7.4"
          fontWeight="700"
          letterSpacing="1.55"
          fontFamily="'Be Vietnam Pro', system-ui, sans-serif"
        >
          <textPath href={`#${sealArcId}`} startOffset="3%">
            PHÚC THỌ · ĂN LÀNH · SỐNG THỌ ·
          </textPath>
        </text>

        {/* Center Stylized Rice Stalk & Yin-Yang Arc */}
        <path
          d="M60 35 C65 44 65 76 60 85"
          stroke={palette.stroke}
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <path
          d="M60 37 A11.5 11.5 0 0 0 60 60 A11.5 11.5 0 0 1 60 83"
          stroke={palette.stroke}
          strokeOpacity="0.45"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        {/* Rice grains along the stalk */}
        <ellipse cx="53.5" cy="46" rx="4.6" ry="2.1" transform="rotate(-34 53.5 46)" fill={palette.accent} />
        <ellipse cx="66.5" cy="51" rx="4.6" ry="2.1" transform="rotate(34 66.5 51)" fill={palette.accent} />
        <ellipse cx="53" cy="58" rx="4.8" ry="2.1" transform="rotate(-30 53 58)" fill={palette.stroke} />
        <ellipse cx="66.5" cy="64" rx="4.8" ry="2.1" transform="rotate(30 66.5 64)" fill={palette.stroke} />
        <ellipse cx="54" cy="71" rx="4.3" ry="1.9" transform="rotate(-26 54 71)" fill={palette.accent} />
        {/* Delicate bottom stem leaves */}
        <path
          d="M60 84 C54 81 50 77 48 73 M60 84 C66 81 70 77 72 73"
          stroke={palette.stroke}
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
};

/**
 * Subtle top-right authentic micro-badge for R2 product image frames.
 * Styled in #FAF7F2/90 surface with #2D4A3E 10px ink so it never competes with price or controls.
 */
export const ProductAuthenticBadge: React.FC<{
  label?: string;
  className?: string;
}> = ({ label = 'Chính hãng Phúc Thọ', className = '' }) => (
  <span
    aria-label={label}
    title={label}
    className={`pt-img-badge absolute top-2 right-2 z-10 pointer-events-none select-none inline-flex items-center justify-center w-5 h-5 sm:w-auto sm:h-auto sm:px-2 sm:py-0.5 bg-[#FAF7F2]/92 text-[#2D4A3E] border border-[#2D4A3E]/15 text-[12px] sm:text-[10.5px] font-semibold tracking-tight leading-tight backdrop-blur-[2px] ${className}`}
  >
    <svg
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      className="w-3.5 h-3.5 sm:hidden shrink-0"
    >
      <path
        d="M10 2.2L16.5 4.8V9.7C16.5 13.7 13.7 16.7 10 18C6.3 16.7 3.5 13.7 3.5 9.7V4.8L10 2.2Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M7.3 10.1L9.1 11.9L12.9 8.1"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
    <span className="hidden sm:inline">{label}</span>
  </span>
);
