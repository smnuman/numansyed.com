import React, { Suspense, lazy, useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Header from './components/Layout/Header';
import Footer from './components/Layout/Footer';
import HomePage from './pages/HomePage/HomePage';
import BlogPage from './pages/BlogPage/BlogPage';
import BlogPostPage from './pages/BlogPostPage/BlogPostPage';
import GardenPage from './pages/GardenPage/GardenPage';
import GardenNotePage from './pages/GardenNotePage/GardenNotePage';
import FindingsPage from './pages/FindingsPage/FindingsPage';
import FindingDetailPage from './pages/FindingDetailPage/FindingDetailPage';
import TILPage from './pages/TILPage/TILPage';
import ReviewsPage from './pages/ReviewsPage/ReviewsPage';
import ReviewDetailPage from './pages/ReviewDetailPage/ReviewDetailPage';
import AboutPage from './pages/AboutPage/AboutPage';
import NotFoundPage from './pages/NotFoundPage/NotFoundPage';

import DraftsPage from './pages/DraftsPage/DraftsPage';
const EditorPage = lazy(() => import('./pages/EditorPage/EditorPage'));

import './App.css';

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
    <Router>
      <div className="app-container">
        <Header toggleTheme={toggleTheme} currentTheme={theme} />
        <main>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/blog" element={<BlogPage />} />
            <Route path="/blog/:slug" element={<BlogPostPage />} />
            <Route path="/write" element={<Suspense fallback={<p style={{ padding: '48px 24px', textAlign: 'center' }}>Loading editor...</p>}><EditorPage /></Suspense>} />
            <Route path="/edit/:section/:slug" element={<Suspense fallback={<p style={{ padding: '48px 24px', textAlign: 'center' }}>Loading editor...</p>}><EditorPage /></Suspense>} />
            <Route path="/edit/:slug" element={<Suspense fallback={<p style={{ padding: '48px 24px', textAlign: 'center' }}>Loading editor...</p>}><EditorPage /></Suspense>} />
            <Route path="/drafts" element={<DraftsPage />} />
            <Route path="/garden" element={<GardenPage />} />
            <Route path="/garden/:slug" element={<GardenNotePage />} />
            <Route path="/findings" element={<FindingsPage />} />
            <Route path="/findings/:slug" element={<FindingDetailPage />} />
            <Route path="/stories" element={<Navigate to="/findings" replace />} />
            <Route path="/stories/welcome-to-stories" element={<Navigate to="/findings/welcome-to-findings" replace />} />
            <Route path="/stories/:slug" element={<Navigate to="/findings" replace />} />
            <Route path="/til" element={<TILPage />} />
            <Route path="/reviews" element={<ReviewsPage />} />
            <Route path="/reviews/:slug" element={<ReviewDetailPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </Router>
  );
}

export default App;