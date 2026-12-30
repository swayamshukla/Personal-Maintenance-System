import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { TimerProvider } from './context/TimerContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import LoadingSpinner from './components/LoadingSpinner';
import ErrorBoundary from './components/ErrorBoundary';

const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const DocumentsPage = lazy(() => import('./pages/DocumentsPage'));
const PicturesPage = lazy(() => import('./pages/PicturesPage'));
const NotesPage = lazy(() => import('./pages/NotesPage'));
const WorkTrackerPage = lazy(() => import('./pages/WorkTrackerPage'));
const GymTrackerPage = lazy(() => import('./pages/GymTrackerPage'));
const HabitsPage = lazy(() => import('./pages/HabitsPage'));
const ExpensesPage = lazy(() => import('./pages/ExpensesPage'));
const TasksPage = lazy(() => import('./pages/TasksPage'));
const CodingPracticePage = lazy(() => import('./pages/CodingPracticePage'));
const ActivityHistoryPage = lazy(() => import('./pages/ActivityHistoryPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));

const App = () => (
  <ErrorBoundary>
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
          <Suspense fallback={<LoadingSpinner fullScreen label="Loading page..." />}>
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
                <Route path="/habits" element={<HabitsPage />} />
                <Route path="/expenses" element={<ExpensesPage />} />
                <Route path="/tasks" element={<TasksPage />} />
                <Route path="/coding" element={<CodingPracticePage />} />
                <Route path="/history" element={<ActivityHistoryPage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Route>

              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </TimerProvider>
    </AuthProvider>
  </ThemeProvider>
  </ErrorBoundary>
);

export default App;
