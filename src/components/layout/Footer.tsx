import React from 'react';
import { Link } from 'react-router-dom';
import { Globe2 } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-white/[0.06] bg-[#060A14]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-5">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#6C8CFF] to-[#43D9C5] p-[1px]">
                <div className="flex h-full w-full items-center justify-center rounded-[7px] bg-[#080D19]">
                  <Globe2 className="h-4 w-4 text-[#43D9C5]" />
                </div>
              </div>
              <span className="font-display text-sm font-bold tracking-[0.18em] text-[#F8FAFC]">
                WORLD EXPLORER
              </span>
            </Link>
            <p className="mt-3 max-w-sm text-sm text-[#94A3B8] leading-relaxed">
              A worldwide location discovery platform built on open geographic data. Search any
              destination, explore rich maps, uncover nearby places, and chart your next route.
            </p>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#F8FAFC]">Platform</p>
            <ul className="space-y-2 text-sm text-[#94A3B8]">
              <li>
                <Link to="/explore" className="hover:text-[#F8FAFC] transition">
                  Explore Map
                </Link>
              </li>
              <li>
                <Link to="/nearby" className="hover:text-[#F8FAFC] transition">
                  Nearby Places
                </Link>
              </li>
              <li>
                <Link to="/saved" className="hover:text-[#F8FAFC] transition">
                  Saved Places
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-[#F8FAFC] transition">
                  About & Attribution
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#F8FAFC]">
              Open Data Sources
            </p>
            <p className="text-xs text-[#94A3B8] leading-relaxed">
              Map data ©{' '}
              <a
                href="https://www.openstreetmap.org/copyright"
                target="_blank"
                rel="noreferrer"
                className="text-[#CBD5E1] hover:text-[#6C8CFF] underline underline-offset-2"
              >
                OpenStreetMap
              </a>{' '}
              contributors. Tiles by CARTO &amp; OpenStreetMap. Geocoding powered by Photon (Komoot)
              &amp; Nominatim. POIs via Overpass API. Routing via OSRM. Weather via Open-Meteo.
            </p>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#64748B]">
          <p>© {new Date().getFullYear()} WORLD EXPLORER. All rights reserved.</p>
          <p>Zero private API keys exposed · Local-first favourites storage</p>
        </div>
      </div>
    </footer>
  );
};
