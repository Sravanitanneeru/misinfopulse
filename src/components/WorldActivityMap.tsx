import { useMemo, useState } from 'react';
import { geoNaturalEarth1, geoPath, type GeoPermissibleObjects } from 'd3-geo';
import { feature } from 'topojson-client';
import worldAtlas from 'world-atlas/countries-110m.json';

export interface GeoHotspot {
  id: string;
  country: string;
  region: string;
  city: string;
  coords: [number, number]; // [lon, lat]
  posts: number;
  flaggedRatio: number;
}

export const DEMO_GEO_HOTSPOTS: GeoHotspot[] = [
  { id: 'us', country: 'United States', region: 'California', city: 'San Francisco', coords: [-122.4, 37.7], posts: 142, flaggedRatio: 41 },
  { id: 'us-ny', country: 'United States', region: 'New York', city: 'New York', coords: [-74.0, 40.7], posts: 186, flaggedRatio: 38 },
  { id: 'uk', country: 'United Kingdom', region: 'Greater London', city: 'London', coords: [-0.1, 51.5], posts: 118, flaggedRatio: 33 },
  { id: 'de', country: 'Germany', region: 'Berlin', city: 'Berlin', coords: [13.4, 52.5], posts: 74, flaggedRatio: 29 },
  { id: 'in-mh', country: 'India', region: 'Maharashtra', city: 'Mumbai', coords: [72.8, 19.0], posts: 214, flaggedRatio: 49 },
  { id: 'in-dl', country: 'India', region: 'Delhi NCR', city: 'New Delhi', coords: [77.2, 28.6], posts: 179, flaggedRatio: 46 },
  { id: 'sg', country: 'Singapore', region: 'Central', city: 'Singapore', coords: [103.8, 1.3], posts: 62, flaggedRatio: 26 },
  { id: 'au', country: 'Australia', region: 'NSW', city: 'Sydney', coords: [151.2, -33.8], posts: 68, flaggedRatio: 24 },
  { id: 'br', country: 'Brazil', region: 'São Paulo', city: 'São Paulo', coords: [-46.6, -23.5], posts: 129, flaggedRatio: 52 },
  { id: 'ng', country: 'Nigeria', region: 'Lagos', city: 'Lagos', coords: [3.4, 6.5], posts: 84, flaggedRatio: 47 },
  { id: 'jp', country: 'Japan', region: 'Kanto', city: 'Tokyo', coords: [139.7, 35.7], posts: 59, flaggedRatio: 21 },
];

interface WorldActivityMapProps {
  hotspots?: GeoHotspot[];
  compact?: boolean;
}

export function WorldActivityMap({
  hotspots = DEMO_GEO_HOTSPOTS,
  compact = false,
}: WorldActivityMapProps) {
  const [selected, setSelected] = useState<GeoHotspot | null>(hotspots[0] || null);

  const { countries, projection, pathGenerator } = useMemo(() => {
    const topo = worldAtlas as unknown as {
      type: 'Topology';
      objects: { countries: Parameters<typeof feature>[1] };
    };
    const geo = feature(
      topo as unknown as Parameters<typeof feature>[0],
      topo.objects.countries
    ) as unknown as GeoPermissibleObjects & {
      features: Array<GeoPermissibleObjects & { id?: string | number }>;
    };
    const proj = geoNaturalEarth1().fitSize([820, 380], geo);
    const pathGen = geoPath(proj);
    return {
      countries: geo.features,
      projection: proj,
      pathGenerator: pathGen,
    };
  }, []);

  const maxPosts = Math.max(...hotspots.map((h) => h.posts), 1);

  return (
    <div className="space-y-3">
      <div className="relative rounded-xl border border-slate-200 bg-[#F0F5FA] overflow-hidden">
        <svg
          viewBox="0 0 820 380"
          className={`w-full h-auto block ${compact ? 'max-h-[260px]' : ''}`}
          role="img"
          aria-label="Interactive global misinformation observation map"
        >
          <g>
            {countries.map((c, idx) => (
              <path
                key={(c.id as string) || idx}
                d={pathGenerator(c) || ''}
                fill="#FFFFFF"
                stroke="#CBD5E1"
                strokeWidth={0.6}
              />
            ))}
          </g>

          <g>
            {hotspots.map((spot) => {
              const projected = projection(spot.coords);
              if (!projected) return null;
              const [cx, cy] = projected;
              const r = 6 + (spot.posts / maxPosts) * 14;
              const isActive = selected?.id === spot.id;
              const fill = spot.flaggedRatio >= 45 ? '#DC2626' : '#0284C7';
              return (
                <g
                  key={spot.id}
                  onClick={() => setSelected(spot)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={cx}
                    cy={cy}
                    r={r + (isActive ? 5 : 2)}
                    fill={fill}
                    opacity={isActive ? 0.28 : 0.16}
                  />
                  <circle
                    cx={cx}
                    cy={cy}
                    r={r * 0.55}
                    fill={fill}
                    stroke="#FFFFFF"
                    strokeWidth={1.5}
                  />
                </g>
              );
            })}
          </g>
        </svg>

        {selected && (
          <div className="sm:absolute sm:bottom-3 sm:left-3 bg-white/95 backdrop-blur-sm border border-slate-200 rounded-xl px-4 py-2.5 shadow-sm text-xs">
            <p className="font-display font-bold text-[#0B1F3A]">
              {selected.city}, {selected.region} · {selected.country}
            </p>
            <p className="text-slate-600 tabular-nums mt-0.5">
              {selected.posts} aggregated sample posts ·{' '}
              <span
                className={
                  selected.flaggedRatio >= 45
                    ? 'text-red-700 font-semibold'
                    : 'text-[#0284C7] font-semibold'
                }
              >
                {selected.flaggedRatio}% flagged
              </span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
