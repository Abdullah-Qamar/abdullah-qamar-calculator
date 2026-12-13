import { useId } from 'react';

/**
 * Header illustration: a soft 2×2 keypad with the four arithmetic operators (+ − × ÷) pressed into
 * its keys. Ported from the user's supplied design (a superellipse base plate split into four
 * cushion keys, one shared shadow, rounded grooves). It is tuned to stay quiet: low-contrast
 * shading and light shadows, so it does not pull the eye away from the form.
 *
 * Geometry is computed once at module load. Every colour comes from an --illu-* token in
 * index.css, so the same drawing serves light and dark. Decorative only.
 */

const CX = 599.5;
const CY = 434;
const PLATE = { a: 263.5, b: 263 }; // outer rim
const CUSHION = { a: 248.5, b: 248 }; // area split into the four keys
const N = 5; // superellipse exponent: higher gives tighter corners
const GAP = 10; // seam between keys

const f = (n: number) => n.toFixed(2);
const superellipse = (a: number, b: number, t: number): [number, number] => {
  const c = Math.cos(t);
  const s = Math.sin(t);
  return [
    CX + a * Math.sign(c) * Math.abs(c) ** (2 / N),
    CY + b * Math.sign(s) * Math.abs(s) ** (2 / N),
  ];
};
const toPath = (pts: [number, number][]) =>
  'M' + pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L') + 'Z';

const PLATE_PATH = toPath(
  Array.from({ length: 180 }, (_, i) => superellipse(PLATE.a, PLATE.b, (i / 180) * 2 * Math.PI)),
);

type Op = 'plus' | 'minus' | 'times' | 'divide';

/** One key: its outer corner follows the plate's curve, its two inner sides are straight. */
function keyShape(qx: number, qy: number) {
  const QUARTERS: Record<string, number> = { '1,1': 0, '-1,1': 0.5, '-1,-1': 1, '1,-1': 1.5 };
  const quarter = QUARTERS[`${qx},${qy}`] ?? 0;
  const t0 = quarter * Math.PI;
  const xm = CX + (qx * GAP) / 2;
  const ym = CY + (qy * GAP) / 2;
  const pts: [number, number][] = [];
  for (let i = 0; i <= 48; i++) {
    let [x, y] = superellipse(CUSHION.a, CUSHION.b, t0 + (i / 48) * (Math.PI / 2));
    x = qx < 0 ? Math.min(x, xm) : Math.max(x, xm);
    y = qy < 0 ? Math.min(y, ym) : Math.max(y, ym);
    pts.push([x, y]);
  }
  pts.push([xm, ym]);
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  return {
    d: toPath(pts),
    cx: (Math.min(...xs) + Math.max(...xs)) / 2 - qx * 3, // optical centre, nudged inward
    cy: (Math.min(...ys) + Math.max(...ys)) / 2 - qy * 3,
  };
}

const ARM = 44;
const glyph: Record<Op, (x: number, y: number) => string> = {
  plus: (x, y) => `M${x - ARM} ${y}H${x + ARM}M${x} ${y - ARM}V${y + ARM}`,
  minus: (x, y) => `M${x - ARM} ${y}H${x + ARM}`,
  times: (x, y) => {
    const k = 35;
    return `M${x - k} ${y - k}L${x + k} ${y + k}M${x + k} ${y - k}L${x - k} ${y + k}`;
  },
  divide: (x, y) => `M${x - ARM} ${y}H${x + ARM}M${x} ${y - 47}h0.01M${x} ${y + 47}h0.01`,
};

const KEYS = (
  [
    [-1, -1, 'plus'],
    [1, -1, 'minus'],
    [-1, 1, 'times'],
    [1, 1, 'divide'],
  ] as const
).map(([qx, qy, op]) => {
  const k = keyShape(qx, qy);
  return { op, d: k.d, glyph: glyph[op](+k.cx.toFixed(1), +k.cy.toFixed(1)) };
});

const v = (token: string) => `var(--illu-${token})`;
const scaled = (sx: number, sy: number, dy: number) =>
  `translate(${CX} ${CY + dy}) scale(${sx} ${sy}) translate(${-CX} ${-CY})`;

export function HeaderIllustration({ className }: { className?: string }) {
  const uid = useId().replace(/:/g, '');
  const id = (name: string) => `${uid}-${name}`;
  const url = (name: string) => `url(#${id(name)})`;
  const blurs = [0.4, 0.7, 1.5, 3, 4, 11, 14, 46, 70];
  const blur = (s: number) => url(`b${String(s).replace('.', '_')}`);
  const stop = (offset: number, token: string, opacity?: number) => (
    <stop key={offset} offset={offset} style={{ stopColor: v(token), stopOpacity: opacity }} />
  );

  return (
    <svg
      viewBox="250 90 700 700"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <defs>
        <linearGradient
          id={id('plate')}
          x1="0"
          y1="171"
          x2="0"
          y2="697"
          gradientUnits="userSpaceOnUse"
        >
          {stop(0, 'plate-1')}
          {stop(0.3, 'plate-2')}
          {stop(0.6, 'plate-3')}
          {stop(0.85, 'plate-4')}
          {stop(1, 'plate-5')}
        </linearGradient>
        {/* Each key is a small cushion: bright top, warm grey bottom, a little bounce light. */}
        <linearGradient id={id('key')} x1="0" y1="0" x2="0" y2="1">
          {stop(0, 'key-1')}
          {stop(0.4, 'key-2')}
          {stop(0.8, 'key-3')}
          {stop(0.95, 'key-4')}
          {stop(1, 'key-5')}
        </linearGradient>
        <radialGradient id={id('keyShade')} cx="0.5" cy="1" r="0.75" fx="0.5" fy="0.95">
          {stop(0, 'shade', 0.08)}
          {stop(0.5, 'shade', 0.035)}
          {stop(1, 'shade', 0)}
        </radialGradient>
        <linearGradient id={id('edge')} x1="0" y1="0" x2="0" y2="1">
          {stop(0, 'edge-top')}
          {stop(1, 'edge-bottom')}
        </linearGradient>
        {/* One light falls across the whole block, so the lower row sits a touch darker. */}
        <linearGradient
          id={id('global')}
          x1="0"
          y1="186"
          x2="0"
          y2="682"
          gradientUnits="userSpaceOnUse"
        >
          {stop(0, 'shade', 0)}
          {stop(0.45, 'shade', 0.03)}
          {stop(1, 'shade', 0.09)}
        </linearGradient>
        <clipPath id={id('clipPlate')}>
          <path d={PLATE_PATH} />
        </clipPath>
        <clipPath id={id('clipKeys')}>
          {KEYS.map((k) => (
            <path key={k.op} d={k.d} />
          ))}
        </clipPath>
        {KEYS.map((k) => (
          <clipPath key={k.op} id={id(`clip-${k.op}`)}>
            <path d={k.d} />
          </clipPath>
        ))}
        {blurs.map((s) => (
          <filter
            key={s}
            id={id(`b${String(s).replace('.', '_')}`)}
            filterUnits="userSpaceOnUse"
            x="0"
            y="0"
            width="1200"
            height="900"
          >
            <feGaussianBlur stdDeviation={s} />
          </filter>
        ))}
      </defs>

      {/* One soft shadow stack for the whole block. */}
      <g style={{ fill: v('shadow') }}>
        <path d={PLATE_PATH} opacity="0.66" filter={blur(46)} transform={scaled(0.8, 0.8, 85)} />
        <path d={PLATE_PATH} opacity="0.17" filter={blur(70)} transform={scaled(0.8, 0.7, 120)} />
        <path d={PLATE_PATH} opacity="0.5" filter={blur(14)} transform={scaled(0.9, 0.97, 18)} />
        <path d={PLATE_PATH} opacity="0.6" filter={blur(3)} transform={scaled(0.97, 1, 2)} />
      </g>

      {/* Base plate: the outer rim and the floor of the seams. */}
      <path d={PLATE_PATH} fill={url('plate')} />
      <path d={PLATE_PATH} style={{ stroke: v('plate-edge') }} strokeWidth="1.5" />

      {/* Keys sit slightly proud of the plate, so each casts a short shade into the seam. */}
      <g clipPath={url('clipPlate')} style={{ fill: v('shade') }}>
        {KEYS.map((k) => (
          <path key={k.op} d={k.d} opacity="0.2" filter={blur(3)} transform="translate(0 3)" />
        ))}
      </g>

      {KEYS.map((k) => (
        <g key={k.op}>
          <path d={k.d} fill={url('key')} />
          <g clipPath={url(`clip-${k.op}`)}>
            <path d={k.d} fill={url('keyShade')} />
            <path d={k.d} style={{ stroke: v('key-rim') }} strokeWidth="6" />
          </g>
          <path d={k.d} stroke={url('edge')} strokeWidth="1.6" />
        </g>
      ))}

      <rect x="0" y="0" width="1200" height="900" fill={url('global')} clipPath={url('clipKeys')} />

      {/* Grooves, back to front: halo, lower lip highlight, wall, dark lower rim, floor, glow, core. */}
      {KEYS.map((k) => {
        const groove = (width: number, token: string, extra?: { dy?: number; blurBy?: number }) => (
          <path
            d={k.glyph}
            strokeWidth={width}
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ stroke: v(token) }}
            transform={extra?.dy ? `translate(0 ${extra.dy})` : undefined}
            filter={extra?.blurBy ? blur(extra.blurBy) : undefined}
          />
        );
        return (
          <g key={k.op} clipPath={url(`clip-${k.op}`)}>
            {groove(47, 'halo', { blurBy: 11 })}
            {groove(35, 'lip', { dy: 1.4, blurBy: 0.4 })}
            {groove(35, 'groove-wall')}
            {groove(33, 'groove-rim', { dy: 1, blurBy: 0.4 })}
            {groove(31.7, 'groove-floor', { dy: -0.35, blurBy: 0.7 })}
            {groove(25, 'glow', { dy: -1.3, blurBy: 4 })}
            {groove(7, 'core', { blurBy: 1.5 })}
          </g>
        );
      })}
    </svg>
  );
}
