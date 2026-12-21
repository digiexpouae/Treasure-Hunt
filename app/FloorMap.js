import { AISLE_Y, FLOOR_PLAN_IMAGE, GIFT_BOOTH, STOPS } from "./stops";

const W = 78;
const H = 70;
const PLACES = [...STOPS, GIFT_BOOTH];

// Other stands in the placeholder hall, drawn wherever no stall sits.
const EMPTY_STANDS = [75, 225]
  .flatMap((y) => [65, 155, 245, 335].map((x) => ({ x, y })))
  .filter((e) => !PLACES.some((p) => p.x === e.x && p.y === e.y));

// Walk out to the aisle, along it, then in to the next stall.
function route(from, to) {
  const edge = (s) => s.y + (s.y < AISLE_Y ? H / 2 : -H / 2);
  return `M${from.x} ${edge(from)}V${AISLE_Y}H${to.x}V${edge(to) + (to.y < AISLE_Y ? 9 : -9)}`;
}

function arrow(to) {
  const dir = to.y < AISLE_Y ? 1 : -1; // 1 points up, -1 points down
  const tip = to.y + dir * (H / 2 + 2);
  return `M${to.x} ${tip}l-8 ${dir * 12}h16z`;
}

// Floor plan with the walking route from `from` (may be null) to `to`.
export default function FloorMap({ done, from, to }) {
  const label = from
    ? `Map: you are at ${from.name}. Go to ${to.name}.`
    : `Map: go to ${to.name}.`;

  return (
    <figure className="map">
      <svg viewBox="10 10 380 284" role="img" aria-label={label}>
        {FLOOR_PLAN_IMAGE ? (
          <image href={FLOOR_PLAN_IMAGE} width="400" height="300" />
        ) : (
          <>
            <path className="map-hall" d="M168 288H12V12H388V288H232" />
            <text className="map-entrance" x="200" y="292">
              Entrance
            </text>
            {EMPTY_STANDS.map((e) => (
              <rect
                key={`${e.x}-${e.y}`}
                className="map-empty"
                x={e.x - W / 2}
                y={e.y - H / 2}
                width={W}
                height={H}
              />
            ))}
          </>
        )}

        {PLACES.map((s) => {
          const state =
            s.id === to.id
              ? "target"
              : s.id === from?.id
                ? "here"
                : done.includes(s.id)
                  ? "done"
                  : "";
          return (
            <g key={s.id} className={`map-stand ${state}`} transform={`translate(${s.x} ${s.y})`}>
              <rect x={-W / 2} y={-H / 2} width={W} height={H} />
              <text y="5">{s.name}</text>
            </g>
          );
        })}

        {from && (
          <>
            <path className="map-route" d={route(from, to)} />
            <path className="map-arrow" d={arrow(to)} />
          </>
        )}
      </svg>
      <figcaption>
        {from && (
          <span className="key here">
            You are here: <b>{from.name}</b>
          </span>
        )}
        <span className="key target">
          Go to: <b>{to.name}</b>
        </span>
      </figcaption>
    </figure>
  );
}
