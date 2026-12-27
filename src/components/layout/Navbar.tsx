import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  Bookmark,
  Compass,
  Globe2,
  Info,
  MapPin,
  Menu,
  Navigation,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useExplorer } from '../../context/ExplorerContext';

const NAV_ITEMS = [
  { label: 'Explore', to: '/explore', icon: Compass },
  { label: 'Discover', to: '/nearby', icon: MapPin },
  { label: 'Saved Places', to: '/saved', icon: Bookmark },
  { label: 'About', to: '/about', icon: Info },
];

export const Navbar: React.FC = () => {
  const { savedPlaces, recentSearches, userLocation, locateUser, isLocating, clearRecentSearches } =
    useExplorer();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const profileRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMobileOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    if (profileOpen) document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [profileOpen]);

  return (
    <header
      className={`sticky top-0 z-[1000] transition-all duration-300 ${
        scrolled
          ? 'bg-[#080D19]/85 backdrop-blur-xl border-b border-white/[0.08] shadow-[0_8px_32px_rgba(0,0,0,0.4)]'
          : 'bg-[#080D19]/55 backdrop-blur-md border-b border-white/[0.04]'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link
          to="/"
          className="group flex items-center gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6C8CFF] rounded-lg"
          aria-label="WORLD EXPLORER Home"
        >
          <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#6C8CFF] to-[#43D9C5] p-[1px] shadow-glow transition-transform duration-300 group-hover:scale-105">
            <div className="flex h-full w-full items-center justify-center rounded-[11px] bg-[#0B1221]">
              <Globe2 className="h-4.5 w-4.5 text-[#43D9C5] transition-transform duration-500 group-hover:rotate-12" />
            </div>
          </div>
          <div className="flex flex-col leading-none">
            <span className="font-display text-[15px] font-bold tracking-[0.14em] text-[#F8FAFC]">
              WORLD
            </span>
            <span className="font-display text-[10px] font-semibold tracking-[0.26em] text-[#6C8CFF] mt-0.5">
              EXPLORER
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1">
          {NAV_ITEMS.map(({ label, to }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `relative px-3.5 py-2 text-sm font-medium rounded-xl transition-all duration-200 ${
                  isActive
                    ? 'text-[#F8FAFC] bg-white/[0.08]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/[0.04]'
                }`
              }
            >
              {({ isActive }) => (
                <span className="flex items-center gap-2">
                  {label}
                  {label === 'Saved Places' && savedPlaces.length > 0 && (
                    <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#6C8CFF]/20 px-1.5 text-[11px] font-semibold text-[#6C8CFF]">
                      {savedPlaces.length}
                    </span>
                  )}
                  {isActive && (
                    <span className="absolute inset-x-3 -bottom-[1px] h-[2px] rounded-full bg-gradient-to-r from-[#6C8CFF] to-[#43D9C5]" />
                  )}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => locateUser()}
            disabled={isLocating}
            title="Use my current location"
            aria-label="Use my current location"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-xs font-medium text-[#CBD5E1] transition hover:border-[#43D9C5]/40 hover:bg-[#43D9C5]/10 hover:text-[#43D9C5] disabled:opacity-60"
          >
            <Navigation className={`h-3.5 w-3.5 ${isLocating ? 'animate-pulse text-[#43D9C5]' : ''}`} />
            <span className="hidden lg:inline">{isLocating ? 'Locating...' : 'Locate Me'}</span>
          </button>

          {/* Profile Popover */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => setProfileOpen((v) => !v)}
              aria-expanded={profileOpen}
              aria-label="Explorer profile menu"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.12] bg-gradient-to-br from-[#6C8CFF]/20 to-[#43D9C5]/15 text-[#F8FAFC] transition hover:border-[#6C8CFF]/50 hover:shadow-glow"
            >
              <User className="h-4 w-4" />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2.5 w-72 rounded-2xl glass-panel-strong p-4 animate-scale-in z-[1100]">
                <div className="flex items-center gap-3 pb-3 border-b border-white/[0.07]">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#6C8CFF] to-[#43D9C5] text-[#080D19] font-display font-bold text-sm">
                    WE
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#F8FAFC]">Guest Explorer</p>
                    <p className="text-xs text-[#94A3B8] truncate">
                      {userLocation ? userLocation.city || userLocation.name : 'Stored locally on device'}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 py-3 border-b border-white/[0.07]">
                  <Link
                    to="/saved"
                    className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-2.5 hover:bg-white/[0.07] transition"
                  >
                    <p className="text-[11px] uppercase tracking-wider text-[#94A3B8]">Saved</p>
                    <p className="mt-0.5 font-display text-lg font-bold text-[#F8FAFC]">
                      {savedPlaces.length}
                    </p>
                  </Link>
                  <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-2.5">
                    <p className="text-[11px] uppercase tracking-wider text-[#94A3B8]">Recent</p>
                    <p className="mt-0.5 font-display text-lg font-bold text-[#F8FAFC]">
                      {recentSearches.length}
                    </p>
                  </div>
                </div>

                <div className="pt-2.5 space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      locateUser();
                      setProfileOpen(false);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#CBD5E1] hover:bg-white/[0.06] hover:text-white transition"
                  >
                    <Navigation className="h-3.5 w-3.5 text-[#43D9C5]" />
                    Detect Current Location
                  </button>
                  <Link
                    to="/saved"
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#CBD5E1] hover:bg-white/[0.06] hover:text-white transition"
                  >
                    <Bookmark className="h-3.5 w-3.5 text-[#6C8CFF]" />
                    Manage Saved Places
                  </Link>
                  {recentSearches.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        clearRecentSearches();
                        setProfileOpen(false);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#94A3B8] hover:bg-rose-500/10 hover:text-rose-300 transition"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Clear Search History
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="flex md:hidden h-9 w-9 items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.04] text-[#F8FAFC] hover:bg-white/[0.08] transition"
          >
            {mobileOpen ? <X className="h-4.5 w-4.5" /> : <Menu className="h-4.5 w-4.5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-white/[0.07] bg-[#080D19]/95 backdrop-blur-xl px-4 pb-5 pt-3 animate-fade-in">
          <nav className="flex flex-col gap-1">
            {NAV_ITEMS.map(({ label, to, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-xl px-3.5 py-3 text-sm font-medium transition ${
                    isActive
                      ? 'bg-[#6C8CFF]/15 text-[#F8FAFC] border border-[#6C8CFF]/25'
                      : 'text-[#94A3B8] hover:bg-white/[0.04] hover:text-white'
                  }`
                }
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 text-[#6C8CFF]" />
                  {label}
                </span>
                {label === 'Saved Places' && savedPlaces.length > 0 && (
                  <span className="rounded-full bg-[#6C8CFF]/20 px-2 py-0.5 text-xs font-semibold text-[#6C8CFF]">
                    {savedPlaces.length}
                  </span>
                )}
              </NavLink>
            ))}
            <button
              type="button"
              onClick={() => {
                locateUser();
                setMobileOpen(false);
              }}
              className="mt-2 flex items-center gap-3 rounded-xl border border-[#43D9C5]/25 bg-[#43D9C5]/10 px-3.5 py-3 text-sm font-medium text-[#43D9C5]"
            >
              <Navigation className="h-4 w-4" />
              {isLocating ? 'Detecting location...' : 'Use Current Location'}
            </button>
          </nav>
        </div>
      )}
    </header>
  );
};
