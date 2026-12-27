import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Compass,
  Database,
  Globe2,
  Layers,
  Lock,
  Map,
  Route,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { GlassCard } from '../components/ui/GlassCard';

const DATA_SOURCES = [
  {
    name: 'OpenStreetMap & CARTO Tiles',
    role: 'Interactive Base Maps',
    desc: 'Four switchable map styles — Midnight Dark Matter, Voyager Atlas, Standard OSM, and OpenTopoMap Terrain — rendered smoothly via Leaflet.',
    url: 'https://www.openstreetmap.org/copyright',
    icon: Map,
  },
  {
    name: 'Photon (Komoot) & Nominatim',
    role: 'Worldwide Geocoding',
    desc: 'Type-ahead global search for cities, countries, landmarks, and addresses with polite throttling, request cancellation, and caching.',
    url: 'https://photon.komoot.io/',
    icon: Search,
  },
  {
    name: 'Overpass API',
    role: 'Nearby Points of Interest',
    desc: 'Queries live OpenStreetMap nodes and ways to uncover restaurants, parks, museums, cafés, hotels, and landmarks within your chosen radius.',
    url: 'https://overpass-api.de/',
    icon: Compass,
  },
  {
    name: 'OSRM Routing Engine',
    role: 'Directions & Geometry',
    desc: 'Computes real-world route paths, estimated distance, travel time, and turn-by-turn maneuver steps across the road network.',
    url: 'https://project-osrm.org/',
    icon: Route,
  },
  {
    name: 'Open-Meteo API',
    role: 'Local Conditions & Timezone',
    desc: 'Provides live temperature, humidity, wind, and local clock readings on every Location Details view with zero API key overhead.',
    url: 'https://open-meteo.com/',
    icon: Layers,
  },
];

export const AboutPage: React.FC = () => {
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-14 animate-fade-in">
      {/* Intro Hero */}
      <section className="space-y-5 text-center max-w-3xl mx-auto">
        <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#6C8CFF]/25 to-[#43D9C5]/20 border border-white/10 shadow-glow">
          <Globe2 className="h-7 w-7 text-[#43D9C5]" />
        </div>
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#6C8CFF]">
          About WORLD EXPLORER
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#F8FAFC]">
          Geography designed with clarity and calm.
        </h1>
        <p className="text-base text-[#94A3B8] leading-relaxed">
          WORLD EXPLORER is a modern location discovery platform built to make exploring the globe
          feel effortless, accurate, and visually inspiring — combining open geographic data with
          refined, high-craft interface engineering.
        </p>
      </section>

      {/* Principles */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <GlassCard className="p-6 space-y-2.5">
          <Database className="h-5 w-5 text-[#6C8CFF]" />
          <h2 className="font-display text-base font-semibold text-[#F8FAFC]">Real Open Data</h2>
          <p className="text-xs text-[#94A3B8] leading-relaxed">
            Every search suggestion, map pin, nearby attraction, and route is fetched live from open
            worldwide geographic APIs — never mocked or hardcoded.
          </p>
        </GlassCard>
        <GlassCard className="p-6 space-y-2.5">
          <Lock className="h-5 w-5 text-[#43D9C5]" />
          <h2 className="font-display text-base font-semibold text-[#F8FAFC]">Privacy First</h2>
          <p className="text-xs text-[#94A3B8] leading-relaxed">
            Your saved places, notes, and search history remain exclusively in your browser&apos;s
            local storage. Geolocation is only requested when you explicitly click Locate Me.
          </p>
        </GlassCard>
        <GlassCard className="p-6 space-y-2.5">
          <ShieldCheck className="h-5 w-5 text-[#6C8CFF]" />
          <h2 className="font-display text-base font-semibold text-[#F8FAFC]">Zero Exposed Keys</h2>
          <p className="text-xs text-[#94A3B8] leading-relaxed">
            Built with open, keyless geographic providers that respect fair-use limits via
            debouncing, throttling, caching, and graceful fallbacks.
          </p>
        </GlassCard>
      </section>

      {/* Data Sources & Attribution */}
      <section className="space-y-5">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#F8FAFC]">
            Data Sources &amp; Attribution
          </h2>
          <p className="mt-1 text-sm text-[#94A3B8]">
            WORLD EXPLORER gratefully relies on these open-data communities and services.
          </p>
        </div>

        <div className="space-y-3">
          {DATA_SOURCES.map(({ name, role, desc, url, icon: Icon }) => (
            <GlassCard key={name} interactive className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-[#6C8CFF]">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-sm font-semibold text-[#F8FAFC]">{name}</h3>
                    <span className="rounded-full bg-white/[0.05] px-2 py-0.5 text-[10px] font-medium text-[#43D9C5]">
                      {role}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#94A3B8] leading-relaxed max-w-2xl">{desc}</p>
                </div>
              </div>
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex shrink-0 items-center gap-1 rounded-xl glass-button px-3.5 py-2 text-xs font-medium text-[#CBD5E1] self-start sm:self-center"
              >
                Visit <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </GlassCard>
          ))}
        </div>
      </section>

      {/* CTA */}
      <div className="text-center pt-4">
        <Link
          to="/explore"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#6C8CFF] to-[#43D9C5] px-6 py-3 text-sm font-semibold text-[#080D19] transition hover:brightness-110 hover:shadow-glow"
        >
          Open Explore Map <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
};
