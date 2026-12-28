import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api, { getApiError } from '../api/client';
import { useAuth } from './AuthContext';

const TimerContext = createContext(null);

/**
 * Global work timer backed by MongoDB WorkSession.
 * Accurately survives page refreshes, route navigation, and browser restarts.
 */
export const TimerProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [activeSession, setActiveSession] = useState(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [serverOffsetMs, setServerOffsetMs] = useState(0);
  const [loading, setLoading] = useState(false);

  const applySessionPayload = useCallback((session, serverNowIso) => {
    const offset = serverNowIso ? new Date(serverNowIso).getTime() - Date.now() : 0;
    setServerOffsetMs(offset);
    setActiveSession(session || null);
    if (!session) {
      setElapsedSeconds(0);
    } else if (session.status === 'running' && session.lastResumedAt) {
      const serverNow = Date.now() + offset;
      const seg = Math.max(
        0,
        Math.floor((serverNow - new Date(session.lastResumedAt).getTime()) / 1000)
      );
      setElapsedSeconds((session.accumulatedSeconds || 0) + seg);
    } else {
      setElapsedSeconds(session.accumulatedSeconds || session.elapsedSeconds || 0);
    }
  }, []);

  const refreshActiveSession = useCallback(async () => {
    if (!isAuthenticated) {
      setActiveSession(null);
      setElapsedSeconds(0);
      return;
    }
    try {
      const res = await api.get('/work/active');
      applySessionPayload(res.data.session, res.data.serverNow);
    } catch {
      // silent background sync
    }
  }, [isAuthenticated, applySessionPayload]);

  useEffect(() => {
    refreshActiveSession();
  }, [refreshActiveSession]);

  // Tick accurately every second against the server-synced lastResumedAt timestamp
  useEffect(() => {
    if (!activeSession || activeSession.status !== 'running' || !activeSession.lastResumedAt) {
      return undefined;
    }

    const computeNow = () => {
      const now = Date.now() + serverOffsetMs;
      const seg = Math.max(
        0,
        Math.floor((now - new Date(activeSession.lastResumedAt).getTime()) / 1000)
      );
      setElapsedSeconds((activeSession.accumulatedSeconds || 0) + seg);
    };

    computeNow();
    const id = setInterval(computeNow, 1000);
    return () => clearInterval(id);
  }, [activeSession, serverOffsetMs]);

  const startTimer = async ({ description, category }) => {
    setLoading(true);
    try {
      const res = await api.post('/work/start', { description, category });
      applySessionPayload(res.data.session, res.data.serverNow);
      toast.success('Work timer started!');
      return res.data.session;
    } catch (err) {
      toast.error(getApiError(err, 'Could not start timer'));
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const pauseTimer = async () => {
    if (!activeSession) return;
    setLoading(true);
    try {
      const res = await api.patch(`/work/${activeSession._id}/pause`);
      applySessionPayload(res.data.session, res.data.serverNow);
      toast.success('Timer paused');
    } catch (err) {
      toast.error(getApiError(err, 'Could not pause timer'));
    } finally {
      setLoading(false);
    }
  };

  const resumeTimer = async () => {
    if (!activeSession) return;
    setLoading(true);
    try {
      const res = await api.patch(`/work/${activeSession._id}/resume`);
      applySessionPayload(res.data.session, res.data.serverNow);
      toast.success('Timer resumed');
    } catch (err) {
      toast.error(getApiError(err, 'Could not resume timer'));
    } finally {
      setLoading(false);
    }
  };

  const updateActiveDetails = async ({ description, category }) => {
    if (!activeSession) return;
    try {
      const res = await api.patch(`/work/${activeSession._id}`, { description, category });
      setActiveSession(res.data.session);
    } catch (err) {
      toast.error(getApiError(err, 'Could not update session details'));
    }
  };

  const stopTimer = async (overrides = {}) => {
    if (!activeSession) return null;
    setLoading(true);
    try {
      const res = await api.post(`/work/${activeSession._id}/stop`, overrides);
      setActiveSession(null);
      setElapsedSeconds(0);
      toast.success(res.data.message || 'Work session saved!');
      return res.data.session;
    } catch (err) {
      toast.error(getApiError(err, 'Could not stop timer'));
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return (
    <TimerContext.Provider
      value={{
        activeSession,
        elapsedSeconds,
        loading,
        startTimer,
        pauseTimer,
        resumeTimer,
        stopTimer,
        updateActiveDetails,
        refreshActiveSession,
      }}
    >
      {children}
    </TimerContext.Provider>
  );
};

export const useTimer = () => {
  const ctx = useContext(TimerContext);
  if (!ctx) throw new Error('useTimer must be used within TimerProvider');
  return ctx;
};
