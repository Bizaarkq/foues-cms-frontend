/**
 * DentalArch — line drawing of a dental arch seen from above, the site's own
 * motif for dark panels that have no photo. Purely decorative.
 */

// Width and depth of each tooth in millimetres, from the midline outwards.
const TEETH = [
  [8.5, 7],
  [6.6, 6.6],
  [7.6, 8],
  [7, 9],
  [6.8, 9],
  [10, 11],
  [9.4, 10.6],
] as const;

const CURVE = 0.058; // y = CURVE * x²
const GAP = 0.7;

/** Point and angle on the arch at a given distance from its midline. */
function pointAt(distance: number) {
  let x = 0;
  for (let walked = 0; walked < distance; walked += 0.05) {
    x += 0.05 / Math.hypot(1, 2 * CURVE * x);
  }
  return { x, y: CURVE * x * x, angle: (Math.atan(2 * CURVE * x) * 180) / Math.PI };
}

const round = (n: number) => Number(n.toFixed(2));

const PLACED = TEETH.map(([width, depth], i) => {
  const before = TEETH.slice(0, i).reduce((sum, [w]) => sum + w + GAP, 0);
  const { x, y, angle } = pointAt(before + GAP / 2 + width / 2);
  return { x: round(x), y: round(y), angle: round(angle), width, depth };
});

export function DentalArch({ className }: { className?: string }) {
  return (
    <svg viewBox="-40 -9 80 66" className={className} fill="none" aria-hidden="true">
      {[1, -1].map((side) =>
        PLACED.map((tooth, i) => (
          <rect
            key={`${side}-${i}`}
            x={-tooth.width / 2}
            y={-tooth.depth / 2}
            width={tooth.width}
            height={tooth.depth}
            rx={2.6}
            transform={`translate(${side * tooth.x} ${tooth.y}) rotate(${side * tooth.angle})`}
            stroke="currentColor"
            strokeWidth={0.45}
          />
        ))
      )}
    </svg>
  );
}
