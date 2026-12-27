import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { LocationData, RouteResult, SavedPlace, ToastMessage } from '../types/location';
import { reverseGeocode } from '../services/geocoding';
import {
  loadRecentSearches,
  loadSavedPlaces,
  persistRecentSearches,
  persistSavedPlaces,
} from '../utils/storage';

interface ExplorerContextValue {
  selectedLocation: LocationData | null;
  setSelectedLocation: (loc: LocationData | null, options?: { recordRecent?: boolean }) => void;
  userLocation: LocationData | null;
  isLocating: boolean;
  locateUser: () => Promise<LocationData | null>;
  savedPlaces: SavedPlace[];
  isSaved: (idOrCoords: LocationData) => boolean;
  toggleSavePlace: (loc: LocationData, collection?: string) => boolean;
  removeSavedPlace: (id: string) => void;
  updateSavedNote: (id: string, notes: string, collection?: string) => void;
  clearSavedPlaces: () => void;
  recentSearches: LocationData[];
  clearRecentSearches: () => void;
  activeRoute: RouteResult | null;
  setActiveRoute: (route: RouteResult | null) => void;
  routeOrigin: LocationData | null;
  setRouteOrigin: (loc: LocationData | null) => void;
  routeDestination: LocationData | null;
  setRouteDestination: (loc: LocationData | null) => void;
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const ExplorerContext = createContext<ExplorerContextValue | null>(null);

function coordsMatch(a: LocationData, b: LocationData): boolean {
  if (a.id === b.id) return true;
  return Math.abs(a.lat - b.lat) < 0.0005 && Math.abs(a.lon - b.lon) < 0.0005;
}

export const ExplorerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [selectedLocation, setSelectedLocationState] = useState<LocationData | null>(null);
  const [userLocation, setUserLocation] = useState<LocationData | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [savedPlaces, setSavedPlaces] = useState<SavedPlace[]>(() => loadSavedPlaces());
  const [recentSearches, setRecentSearches] = useState<LocationData[]>(() => loadRecentSearches());
  const [activeRoute, setActiveRoute] = useState<RouteResult | null>(null);
  const [routeOrigin, setRouteOrigin] = useState<LocationData | null>(null);
  const [routeDestination, setRouteDestination] = useState<LocationData | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    persistSavedPlaces(savedPlaces);
  }, [savedPlaces]);

  useEffect(() => {
    persistRecentSearches(recentSearches);
  }, [recentSearches]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      window.setTimeout(() => dismissToast(id), 4200);
    },
    [dismissToast]
  );

  const setSelectedLocation = useCallback(
    (loc: LocationData | null, options?: { recordRecent?: boolean }) => {
      setSelectedLocationState(loc);
      if (loc && options?.recordRecent !== false) {
        setRecentSearches((prev) => {
          const filtered = prev.filter((item) => !coordsMatch(item, loc));
          return [loc, ...filtered].slice(0, 8);
        });
      }
    },
    []
  );

  const clearRecentSearches = useCallback(() => {
    setRecentSearches([]);
  }, []);

  const isSaved = useCallback(
    (loc: LocationData) => savedPlaces.some((item) => coordsMatch(item, loc)),
    [savedPlaces]
  );

  const toggleSavePlace = useCallback(
    (loc: LocationData, collection = 'Favourites'): boolean => {
      const existing = savedPlaces.find((item) => coordsMatch(item, loc));
      if (existing) {
        setSavedPlaces((prev) => prev.filter((item) => item.id !== existing.id));
        pushToast({
          title: 'Removed from Saved Places',
          description: loc.name,
          variant: 'info',
        });
        return false;
      }
      const next: SavedPlace = {
        ...loc,
        savedAt: new Date().toISOString(),
        collection,
      };
      setSavedPlaces((prev) => [next, ...prev]);
      pushToast({
        title: 'Saved to your collection',
        description: loc.name,
        variant: 'success',
      });
      return true;
    },
    [savedPlaces, pushToast]
  );

  const removeSavedPlace = useCallback(
    (id: string) => {
      const target = savedPlaces.find((p) => p.id === id);
      setSavedPlaces((prev) => prev.filter((p) => p.id !== id));
      if (target) {
        pushToast({
          title: 'Removed place',
          description: target.name,
          variant: 'info',
        });
      }
    },
    [savedPlaces, pushToast]
  );

  const updateSavedNote = useCallback((id: string, notes: string, collection?: string) => {
    setSavedPlaces((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              notes,
              ...(collection !== undefined ? { collection } : {}),
            }
          : item
      )
    );
  }, []);

  const clearSavedPlaces = useCallback(() => {
    setSavedPlaces([]);
    pushToast({
      title: 'Cleared saved places',
      variant: 'info',
    });
  }, [pushToast]);

  const locateUser = useCallback(async (): Promise<LocationData | null> => {
    if (!('geolocation' in navigator)) {
      pushToast({
        title: 'Geolocation unavailable',
        description: 'Your browser does not support location services.',
        variant: 'error',
      });
      return null;
    }

    setIsLocating(true);
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const { latitude, longitude } = pos.coords;
          try {
            const place = await reverseGeocode(latitude, longitude);
            const enriched: LocationData = {
              ...place,
              source: 'geolocation',
            };
            setUserLocation(enriched);
            setSelectedLocationState(enriched);
            pushToast({
              title: 'Location detected',
              description: enriched.city || enriched.name,
              variant: 'success',
            });
            setIsLocating(false);
            resolve(enriched);
          } catch {
            const fallback: LocationData = {
              id: `geo_${latitude.toFixed(4)}_${longitude.toFixed(4)}`,
              name: 'Your Current Location',
              displayName: `${latitude.toFixed(4)}°, ${longitude.toFixed(4)}°`,
              address: `Coordinates: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`,
              lat: latitude,
              lon: longitude,
              source: 'geolocation',
            };
            setUserLocation(fallback);
            setSelectedLocationState(fallback);
            setIsLocating(false);
            resolve(fallback);
          }
        },
        (error) => {
          setIsLocating(false);
          let description = 'Could not access your location.';
          if (error.code === error.PERMISSION_DENIED) {
            description = 'Location permission was denied. You can enable it in your browser settings.';
          } else if (error.code === error.POSITION_UNAVAILABLE) {
            description = 'Location information is currently unavailable.';
          } else if (error.code === error.TIMEOUT) {
            description = 'Location request timed out. Please try again.';
          }
          pushToast({
            title: 'Location access issue',
            description,
            variant: 'warning',
          });
          resolve(null);
        },
        {
          enableHighAccuracy: true,
          timeout: 12000,
          maximumAge: 60000,
        }
      );
    });
  }, [pushToast]);

  return (
    <ExplorerContext.Provider
      value={{
        selectedLocation,
        setSelectedLocation,
        userLocation,
        isLocating,
        locateUser,
        savedPlaces,
        isSaved,
        toggleSavePlace,
        removeSavedPlace,
        updateSavedNote,
        clearSavedPlaces,
        recentSearches,
        clearRecentSearches,
        activeRoute,
        setActiveRoute,
        routeOrigin,
        setRouteOrigin,
        routeDestination,
        setRouteDestination,
        toasts,
        pushToast,
        dismissToast,
      }}
    >
      {children}
    </ExplorerContext.Provider>
  );
};

export function useExplorer(): ExplorerContextValue {
  const ctx = useContext(ExplorerContext);
  if (!ctx) throw new Error('useExplorer must be used within ExplorerProvider');
  return ctx;
}
