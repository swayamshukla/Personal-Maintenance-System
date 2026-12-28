import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { TimerProvider } from './context/TimerContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import DocumentsPage from './pages/DocumentsPage';
import PicturesPage from './pages/PicturesPage';
import NotesPage from './pages/NotesPage';
import WorkTrackerPage from './pages/WorkTrackerPage';
import GymTrackerPage from './pages/GymTrackerPage';
import ActivityHistoryPage from './pages/ActivityHistoryPage';

const App = () => (
  <ThemeProvider>
    <AuthProvider>
      <TimerProvider>
        <BrowserRouter>
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 3200,
              className:
                '!rounded-xl !border !border-slate-200 !bg-white !text-slate-900 !text-sm !shadow-lg dark:!border-slate-700 dark:!bg-slate-900 dark:!text-slate-100',
            }}
          />
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            <Route
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/documents" element={<DocumentsPage />} />
              <Route path="/pictures" element={<PicturesPage />} />
              <Route path="/notes" element={<NotesPage />} />
              <Route path="/work-tracker" element={<WorkTrackerPage />} />
              <Route path="/gym-tracker" element={<GymTrackerPage />} />
              <Route path="/history" element={<ActivityHistoryPage />} />
            </Route>

            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </TimerProvider>
    </AuthProvider>
  </ThemeProvider>
);

export default App;
