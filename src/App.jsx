import React, { Suspense, useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Header from './components/Layout/Header';
import Footer from './components/Layout/Footer';
import ScrollToTop from './components/Layout/ScrollToTop';
import HomePage from './pages/HomePage/HomePage';
import BlogPage from './pages/BlogPage/BlogPage';
import BlogPostPage from './pages/BlogPostPage/BlogPostPage';
import GardenPage from './pages/GardenPage/GardenPage';
import GardenNotePage from './pages/GardenNotePage/GardenNotePage';
import FindingsPage from './pages/FindingsPage/FindingsPage';
import FindingDetailPage from './pages/FindingDetailPage/FindingDetailPage';
import TILPage from './pages/TILPage/TILPage';
import TILEntryPage from './pages/TILPage/TILEntryPage';
import ReviewsPage from './pages/ReviewsPage/ReviewsPage';
import ReviewDetailPage from './pages/ReviewDetailPage/ReviewDetailPage';
import AboutPage from './pages/AboutPage/AboutPage';
import NotFoundPage from './pages/NotFoundPage/NotFoundPage';

import DraftsPage from './pages/DraftsPage/DraftsPage';
import { useNoIndexPrivatePages } from './hooks/useNoIndexPrivatePages';
import ErrorBoundary from './components/ErrorBoundary/ErrorBoundary';
import { lazyWithReload } from './components/ErrorBoundary/lazyWithReload';
const EditorPage = lazyWithReload(() => import('./pages/EditorPage/EditorPage'));
const AdminPage = lazyWithReload(() => import('./pages/AdminPage/AdminPage'));
const ProfilePage = lazyWithReload(() => import('./pages/ProfilePage/ProfilePage'));
const PreviewPage = lazyWithReload(() => import('./pages/PreviewPage/PreviewPage'));

import './App.css';

const editorFallback = <p style={{ padding: '48px 24px', textAlign: 'center' }}>Loading editor...</p>;
const adminFallback = <p style={{ padding: '48px 24px', textAlign: 'center' }}>Loading...</p>;

const AdminRoute = () => {
  const { pathname } = useLocation();
  if (!/^\/admin(\/|$)/.test(pathname)) return <Navigate to="/admin" replace />;
  return <Suspense fallback={adminFallback}><AdminPage /></Suspense>;
};

const AppRoutes = () => {
  useNoIndexPrivatePages();
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/blog" element={<BlogPage />} />
      <Route path="/blog/:slug" element={<BlogPostPage />} />
      <Route path="/write" element={<Suspense fallback={editorFallback}><EditorPage /></Suspense>} />
      <Route path="/edit/:section/:slug" element={<Suspense fallback={editorFallback}><EditorPage /></Suspense>} />
      <Route path="/edit/:slug" element={<Suspense fallback={editorFallback}><EditorPage /></Suspense>} />
      <Route path="/drafts" element={<DraftsPage />} />
      <Route path="/preview" element={<Suspense fallback={editorFallback}><PreviewPage /></Suspense>} />
      <Route path="/admin/*" element={<AdminRoute />} />
      <Route path="/profile" element={<Suspense fallback={adminFallback}><ProfilePage /></Suspense>} />
      <Route path="/garden" element={<GardenPage />} />
      <Route path="/garden/:slug" element={<GardenNotePage />} />
      <Route path="/findings" element={<FindingsPage />} />
      <Route path="/findings/:slug" element={<FindingDetailPage />} />
      <Route path="/stories" element={<Navigate to="/findings" replace />} />
      <Route path="/stories/welcome-to-stories" element={<Navigate to="/findings/welcome-to-findings" replace />} />
      <Route path="/stories/:slug" element={<Navigate to="/findings" replace />} />
      <Route path="/til" element={<TILPage />} />
      <Route path="/til/:slug" element={<TILEntryPage />} />
      <Route path="/reviews" element={<ReviewsPage />} />
      <Route path="/reviews/:slug" element={<ReviewDetailPage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
};

const RoutedContent = () => {
  const { pathname } = useLocation();
  return (
    <ErrorBoundary resetKey={pathname} variant="page">
      <AppRoutes />
    </ErrorBoundary>
  );
};

function App() {
  const [theme, setTheme] = useState(() => {
    const savedTheme = localStorage.getItem('theme');
    return savedTheme ? savedTheme : 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prevTheme) => (prevTheme === 'light' ? 'dark' : 'light'));
  };

  return (
    <ErrorBoundary variant="app">
      <Router>
        <ScrollToTop />
        <div className="app-container">
          <Header toggleTheme={toggleTheme} currentTheme={theme} />
          <main>
            <RoutedContent />
          </main>
          <Footer />
        </div>
      </Router>
    </ErrorBoundary>
  );
}

export default App;
