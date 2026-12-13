import { useId } from 'react';

/**
 * Header illustration: a soft "pillow" calculator tile with the four arithmetic operators
 * (+ − × ÷) carved into its keys, after the user's two reference images.
 *
 * Built in layers, back to front: ambient and contact shadows, the tile's side wall (its
 * thickness), the top face with a fine inset rim and a sheen, four slightly domed keys, then each
 * symbol as a soft glow, a carved groove and a lit face with an inner shadow. The minus key glows
 * in the brand blue: a lump sum taken off the loan. Colours come from the --illu-* tokens, so it
 * works in light and dark. Decorative only.
 */
export function HeaderIllustration({ className }: { className?: string }) {
  const uid = useId().replace(/:/g, '');
  const id = (name: string) => `${uid}-${name}`;
  const url = (name: string) => `url(#${id(name)})`;
  const v = (token: string) => `var(${token})`;

  const keys = [
    { x: 50, y: 42 },
    { x: 102, y: 42 },
    { x: 50, y: 94 },
    { x: 102, y: 94 },
  ];

  // Each symbol is drawn as: glow (blurred), groove (darker, nudged down) and lit face.
  const plus = 'M66 66h16M74 58v16';
  const minus = 'M118 66h16';
  const times = 'M68.5 112.5l11 11M79.5 112.5l-11 11';
  const divideBar = 'M118 118h16';
  const dots = (r: number) => (
    <>
      <circle cx="126" cy="108.2" r={r} />
      <circle cx="126" cy="127.8" r={r} />
    </>
  );
  const neutral = (
    <>
      <path d={plus} />
      <path d={times} />
      <path d={divideBar} />
    </>
  );
  const STROKE = { strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

  return (
    <svg
      viewBox="0 0 200 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <defs>
        <linearGradient id={id('face')} x1="0" y1="0" x2="0.25" y2="1">
          <stop offset="0" style={{ stopColor: v('--illu-tile-top') }} />
          <stop offset="1" style={{ stopColor: v('--illu-tile-bottom') }} />
        </linearGradient>
        <linearGradient id={id('key')} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0" style={{ stopColor: v('--illu-key-top') }} />
          <stop offset="1" style={{ stopColor: v('--illu-key-bottom') }} />
        </linearGradient>
        <radialGradient id={id('sheen')} cx="0.3" cy="0.12" r="0.75">
          <stop offset="0" stopColor="white" stopOpacity="0.7" />
          <stop offset="0.55" stopColor="white" stopOpacity="0.08" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('dome')} cx="0.35" cy="0.25" r="0.85">
          <stop offset="0" stopColor="white" stopOpacity="0.55" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id('key-edge')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="white" stopOpacity="0.9" />
          <stop offset="0.5" stopColor="white" stopOpacity="0" />
          <stop offset="1" style={{ stopColor: v('--illu-groove') }} stopOpacity="0.6" />
        </linearGradient>

        <filter id={id('ambient')} x="-40%" y="-40%" width="180%" height="190%">
          <feGaussianBlur stdDeviation="11" />
        </filter>
        <filter id={id('contact')} x="-30%" y="-200%" width="160%" height="500%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
        <filter id={id('glow')} x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
        {/* Inner shadow along the top edge of a shape: makes the lit symbols look carved in. */}
        <filter id={id('carve')} x="-30%" y="-30%" width="160%" height="160%">
          <feOffset in="SourceAlpha" dy="1.3" result="shifted" />
          <feGaussianBlur in="shifted" stdDeviation="0.7" result="blurred" />
          <feComposite in="SourceAlpha" in2="blurred" operator="out" result="edge" />
          <feFlood style={{ floodColor: v('--illu-carve') }} floodOpacity="0.55" />
          <feComposite in2="edge" operator="in" result="shadow" />
          <feMerge>
            <feMergeNode in="SourceGraphic" />
            <feMergeNode in="shadow" />
          </feMerge>
        </filter>
        <clipPath id={id('grid')}>
          <rect x="50" y="42" width="100" height="100" rx="24" />
        </clipPath>
      </defs>

      {/* Shadows: a wide soft ambient one and a tight contact one where the tile meets the floor. */}
      <rect
        x="44"
        y="62"
        width="112"
        height="112"
        rx="40"
        filter={url('ambient')}
        style={{ fill: v('--illu-shadow') }}
        opacity="0.5"
      />
      <ellipse
        cx="100"
        cy="166"
        rx="54"
        ry="5"
        filter={url('contact')}
        style={{ fill: v('--illu-shadow') }}
        opacity="0.6"
      />

      {/* The tile: side wall (thickness), top face, fine inset rim, sheen. */}
      <rect x="36" y="34" width="128" height="128" rx="40" style={{ fill: v('--illu-wall') }} />
      <rect
        x="36"
        y="28"
        width="128"
        height="128"
        rx="40"
        fill={url('face')}
        style={{ stroke: v('--illu-rim') }}
        strokeWidth="0.75"
      />
      <rect
        x="40.5"
        y="32.5"
        width="119"
        height="119"
        rx="35.5"
        style={{ stroke: v('--illu-rim-light') }}
        strokeWidth="1.25"
      />
      <rect x="36" y="28" width="128" height="128" rx="40" fill={url('sheen')} />

      {/* Keys: a seam behind, then four domed keys with a lit top edge and a darker bottom edge. */}
      <g clipPath={url('grid')}>
        <rect x="50" y="42" width="100" height="100" style={{ fill: v('--illu-seam') }} />
        {keys.map((k) => (
          <g key={`${k.x}-${k.y}`}>
            <rect x={k.x} y={k.y} width="48" height="48" rx="8" fill={url('key')} />
            <rect x={k.x} y={k.y} width="48" height="48" rx="8" fill={url('dome')} />
            <rect
              x={k.x + 0.5}
              y={k.y + 0.5}
              width="47"
              height="47"
              rx="7.5"
              stroke={url('key-edge')}
              strokeWidth="1"
            />
          </g>
        ))}
      </g>

      {/* Symbol glows: neutral keys glow softly, the minus key glows blue. */}
      <g filter={url('glow')} strokeWidth="6" {...STROKE}>
        <g style={{ stroke: v('--illu-glow'), fill: v('--illu-glow') }}>
          {neutral}
          {dots(2.6)}
        </g>
        <path d={minus} style={{ stroke: v('--illu-accent') }} strokeWidth="8" />
      </g>

      {/* Grooves: the carved edge, slightly below the lit face. */}
      <g
        style={{ stroke: v('--illu-groove'), fill: v('--illu-groove') }}
        strokeWidth="6.6"
        transform="translate(0 0.9)"
        {...STROKE}
      >
        {neutral}
        <path d={minus} />
        {dots(3)}
      </g>

      {/* Lit faces with an inner shadow, so they read as pressed in and lit from within. */}
      <g
        filter={url('carve')}
        style={{ stroke: v('--illu-glyph'), fill: v('--illu-glyph') }}
        strokeWidth="4.6"
        {...STROKE}
      >
        {neutral}
        <path d={minus} />
        {dots(2)}
      </g>
    </svg>
  );
}
