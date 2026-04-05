/** Lightweight SVG visuals — no chart library, matches BLVCK theme. */

export function MiniSparkline({ values, color = 'var(--accent)', height = 40, width = 112 }) {
  const w = width;
  const h = height;
  const pad = 4;
  const arr = values?.length ? values : [0, 0, 0, 0, 0, 0, 0];
  const max = Math.max(...arr, 1);
  const min = Math.min(...arr);
  const range = max - min || 1;
  const step = arr.length > 1 ? (w - 2 * pad) / (arr.length - 1) : 0;
  const points = arr.map((v, i) => {
    const x = pad + i * step;
    const y = pad + (1 - (v - min) / range) * (h - 2 * pad);
    return `${x},${y}`;
  });
  const line = points.join(' ');
  const area = `${pad},${h - pad} ${line} ${w - pad},${h - pad}`;

  return (
    <svg
      className="admin-sparkline"
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      aria-hidden
    >
      <polygon
        fill={color}
        fillOpacity={0.12}
        stroke="none"
        points={area}
      />
      <polyline
        fill="none"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        points={line}
      />
    </svg>
  );
}

/** Category share from { name: count } — max 4 slices + Other (conic-gradient). */
export function DonutCategories({ buckets, colors }) {
  const entries = Object.entries(buckets || {}).filter(([, n]) => n > 0);
  if (!entries.length) {
    return (
      <div style={{ fontFamily: 'var(--mono)', fontSize: '0.55rem', color: 'var(--dim)', textTransform: 'uppercase' }}>
        Add products to see mix
      </div>
    );
  }
  entries.sort((a, b) => b[1] - a[1]);
  const top = entries.slice(0, 4);
  const rest = entries.slice(4).reduce((s, [, n]) => s + n, 0);
  if (rest > 0) top.push(['Other', rest]);
  const total = top.reduce((s, [, n]) => s + n, 0) || 1;
  const palette = colors || [
    '#c8f000',
    'rgba(100, 200, 255, 0.9)',
    'rgba(200, 240, 0, 0.5)',
    '#ff3b1f',
    'rgba(255,255,255,0.28)',
  ];

  let pct = 0;
  const stops = top.map(([label, n], i) => {
    const p = (n / total) * 100;
    const from = pct;
    pct += p;
    const c = palette[i % palette.length];
    return `${c} ${from}% ${pct}%`;
  });

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
      <div
        style={{
          width: 112,
          height: 112,
          borderRadius: '50%',
          background: `conic-gradient(from -90deg, ${stops.join(', ')})`,
          WebkitMask: 'radial-gradient(circle, transparent 58%, black 59%)',
          mask: 'radial-gradient(circle, transparent 58%, black 59%)',
          boxShadow: '0 0 0 1px rgba(255,255,255,0.06)',
        }}
        aria-hidden
      />
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, flex: '1 1 140px' }}>
        {top.map(([label, n], i) => {
          const frac = n / total;
          return (
            <li
              key={label}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.5rem',
                fontFamily: 'var(--mono)',
                fontSize: '0.52rem',
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                color: 'var(--dim)',
                marginBottom: '0.45rem',
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <span
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: 1,
                    background: palette[i % palette.length],
                    flexShrink: 0,
                  }}
                />
                {label.length > 14 ? `${label.slice(0, 12)}…` : label}
              </span>
              <span style={{ color: 'var(--white)' }}>{Math.round(frac * 100)}%</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function ProgressBar({ label, value, max = 100, color }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div style={{ marginBottom: '1rem' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontFamily: 'var(--mono)',
          fontSize: '0.5rem',
          letterSpacing: '0.16em',
          textTransform: 'uppercase',
          color: 'var(--dim)',
          marginBottom: '0.35rem',
        }}
      >
        <span>{label}</span>
        <span style={{ color: 'var(--white)' }}>{pct}%</span>
      </div>
      <div
        style={{
          height: 6,
          borderRadius: 3,
          background: 'rgba(255,255,255,0.06)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${pct}%`,
            borderRadius: 3,
            background: color || 'var(--accent)',
            transition: 'width 0.5s ease',
          }}
        />
      </div>
    </div>
  );
}
