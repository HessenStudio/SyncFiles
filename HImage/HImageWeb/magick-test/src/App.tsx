import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { ToastProvider } from './components/shared/Toast';
import { AboutPage } from './pages/AboutPage';
import { ExplorePage } from './pages/ExplorePage';
import { GalleryPage } from './pages/GalleryPage';
import { HomePage } from './pages/HomePage';
import { StudioPage } from './pages/StudioPage';

export default function App() {
  return <ToastProvider><Routes><Route element={<AppShell />}><Route index element={<HomePage />} /><Route path="studio" element={<StudioPage />} /><Route path="gallery" element={<GalleryPage />} /><Route path="explore" element={<ExplorePage />} /><Route path="about" element={<AboutPage />} /><Route path="*" element={<Navigate to="/" replace />} /></Route></Routes></ToastProvider>;
}
