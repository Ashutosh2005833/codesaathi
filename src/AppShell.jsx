import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { DashboardPage } from './pages/DashboardPage';
import { DebuggerPage } from './pages/DebuggerPage';
import { AssistantPage } from './pages/AssistantPage';
import { AboutPage } from './pages/AboutPage';
import LegacyDebugger from './App';

function RouteLayout() {
  const location = useLocation();
  useEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
    else if (typeof window.scrollTo === 'function') window.scrollTo(0, 0);
  }, [location.pathname, location.hash]);
  return <div className="app-shell min-h-screen flex flex-col">
    <a className="skip-link" href="#main-content">Skip to content</a>
    <Navbar />
    <main id="main-content" className="min-w-0 flex-1 flex flex-col">
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/debugger" element={<DebuggerPage />} />
        <Route path="/assistant" element={<AssistantPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signin" element={<Navigate to="/login" replace />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/signup" element={<Navigate to="/register" replace />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path="/profile" element={<Navigate to="/dashboard?tab=profile" replace />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/classic-debugger" element={<LegacyDebugger />} />
        <Route path="*" element={<section className="mx-auto p-12 text-center"><h1 className="text-3xl font-bold">Page not found</h1><Link className="mt-4 inline-block text-indigo-500 underline" to="/">Return home</Link></section>} />
      </Routes>
    </main>
    <Footer />
  </div>;
}
export default function AppShell() {
  return <BrowserRouter><ThemeProvider><AuthProvider><RouteLayout /></AuthProvider></ThemeProvider></BrowserRouter>;
}
