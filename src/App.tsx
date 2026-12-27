import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ExplorerProvider } from './context/ExplorerContext';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { ToastContainer } from './components/ui/ToastContainer';
import { HomePage } from './pages/HomePage';
import { ExplorePage } from './pages/ExplorePage';
import { LocationDetailsPage } from './pages/LocationDetailsPage';
import { NearbyPlacesPage } from './pages/NearbyPlacesPage';
import { SavedPlacesPage } from './pages/SavedPlacesPage';
import { AboutPage } from './pages/AboutPage';

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
};

const AppShell: React.FC = () => {
  const { pathname } = useLocation();
  const isFullscreenMap = pathname === '/explore';

  return (
    <div className="min-h-screen flex flex-col bg-[#080D19] text-[#F8FAFC]">
      <ScrollToTop />
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/explore" element={<ExplorePage />} />
          <Route path="/location" element={<LocationDetailsPage />} />
          <Route path="/nearby" element={<NearbyPlacesPage />} />
          <Route path="/saved" element={<SavedPlacesPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {!isFullscreenMap && <Footer />}
      <ToastContainer />
    </div>
  );
};

export function App() {
  return (
    <BrowserRouter>
      <ExplorerProvider>
        <AppShell />
      </ExplorerProvider>
    </BrowserRouter>
  );
}

export default App;
