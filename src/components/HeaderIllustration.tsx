import { useId } from 'react';

/**
 * Header illustration: a soft "pillow" calculator tile with the four arithmetic operators
 * (+ − × ÷) on embossed keys, after the user's two reference images. The glyphs are pressed into
 * the keys and glow faintly. Colours come from the --illu-* tokens, so it works in both themes.
 * Decorative only.
 */
export function HeaderIllustration({ className }: { className?: string }) {
  const uid = useId().replace(/:/g, '');
  const id = (name: string) => `${uid}-${name}`;
  const url = (name: string) => `url(#${id(name)})`;
  const stop = (v: string) => ({ stopColor: `var(${v})` });

  // Key centres in the 2 × 2 grid.
  const keys = [
    { x: 34, y: 30, cx: 56, cy: 52 },
    { x: 82, y: 30, cx: 104, cy: 52 },
    { x: 34, y: 78, cx: 56, cy: 100 },
    { x: 82, y: 78, cx: 104, cy: 100 },
  ];

  // Operator strokes, drawn twice: a darker groove (the pressed-in edge) and the lit glyph.
  const glyphs = (
    <>
      <path d="M49 52h14M56 45v14" />
      <path d="M97 52h14" />
      <path d="M51 95l10 10M61 95l-10 10" />
      <path d="M97 100h14" />
    </>
  );
  const dots = (r: number) => (
    <>
      <circle cx="104" cy="91.2" r={r} />
      <circle cx="104" cy="108.8" r={r} />
    </>
  );

  return (
    <svg
      viewBox="0 0 160 160"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <defs>
        <linearGradient id={id('tile')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={stop('--illu-tile-top')} />
          <stop offset="1" style={stop('--illu-tile-bottom')} />
        </linearGradient>
        <linearGradient id={id('key')} x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" style={stop('--illu-key-top')} />
          <stop offset="1" style={stop('--illu-key-bottom')} />
        </linearGradient>
        <radialGradient id={id('sheen')} cx="0.35" cy="0.2" r="0.8">
          <stop offset="0" stopColor="white" stopOpacity="0.55" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <filter id={id('ground')} x="-30%" y="-30%" width="160%" height="170%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
        <filter id={id('key-shadow')} x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow
            dx="0"
            dy="1.2"
            stdDeviation="1.2"
            style={{ floodColor: 'var(--illu-shadow)' }}
            floodOpacity="0.35"
          />
        </filter>
        <filter id={id('glow')} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="2.2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <clipPath id={id('grid')}>
          <rect x="34" y="30" width="92" height="92" rx="20" />
        </clipPath>
      </defs>

      {/* Soft ground shadow, offset down like a lit object on a table. */}
      <rect
        x="30"
        y="44"
        width="100"
        height="100"
        rx="34"
        filter={url('ground')}
        style={{ fill: 'var(--illu-shadow)' }}
        opacity="0.55"
      />

      {/* The pillow tile: outer body, a fine inset rim, then a top-left sheen. */}
      <rect
        x="20"
        y="16"
        width="120"
        height="120"
        rx="36"
        fill={url('tile')}
        style={{ stroke: 'var(--illu-rim)' }}
      />
      <rect
        x="24.5"
        y="20.5"
        width="111"
        height="111"
        rx="32"
        style={{ stroke: 'var(--illu-rim-light)' }}
        strokeWidth="1.2"
      />
      <rect x="20" y="16" width="120" height="120" rx="36" fill={url('sheen')} />

      {/* Four keys, clipped to the grid so the outer corners follow the tile's curve. */}
      <g clipPath={url('grid')}>
        <rect x="34" y="30" width="92" height="92" style={{ fill: 'var(--illu-seam)' }} />
        {keys.map((k) => (
          <g key={`${k.x}-${k.y}`} filter={url('key-shadow')}>
            <rect x={k.x} y={k.y} width="44" height="44" rx="7" fill={url('key')} />
            <rect
              x={k.x + 0.6}
              y={k.y + 0.6}
              width="42.8"
              height="42.8"
              rx="6.5"
              style={{ stroke: 'var(--illu-rim-light)' }}
              strokeOpacity="0.8"
              strokeWidth="0.8"
            />
          </g>
        ))}
      </g>

      {/* Pressed-in groove: a darker stroke, nudged down, shows the edge of the engraving. */}
      <g
        style={{ stroke: 'var(--illu-groove)', fill: 'var(--illu-groove)' }}
        strokeWidth="6.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        transform="translate(0 0.9)"
      >
        {glyphs}
        {dots(2.9)}
      </g>

      {/* The lit glyph inside the groove, with a soft glow. */}
      <g
        filter={url('glow')}
        style={{
          stroke: 'var(--illu-glyph)',
          fill: 'var(--illu-glyph)',
          color: 'var(--illu-glow)',
        }}
        strokeWidth="4.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {glyphs}
        {dots(1.9)}
      </g>
    </svg>
  );
}
