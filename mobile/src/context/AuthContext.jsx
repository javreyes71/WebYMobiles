import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { setUnauthorizedHandler, ventoApi } from '../services/api';
import { getToken, removeToken, saveToken } from '../services/storage';

const AuthContext = createContext(null);

const SESSION_EXPIRED_NOTICE =
  'Tu sesión expiró. Inicia sesión nuevamente para continuar.';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionNotice, setSessionNotice] = useState('');
  const [sessionError, setSessionError] = useState('');

  const clearSession = useCallback(async (notice = '') => {
    await removeToken();
    setUser(null);
    setSessionNotice(notice);
    setSessionError('');
  }, []);

  const persistSession = useCallback(async (data) => {
    const token = data?.token;
    if (!token) {
      return {
        ok: false,
        result: {
          success: false,
          status: 0,
          message: 'El servidor no devolvió un token de sesión válido.',
          data: null,
          errors: null,
        },
      };
    }

    try {
      await saveToken(token);
    } catch {
      return {
        ok: false,
        result: {
          success: false,
          status: 0,
          message: 'No pudimos guardar tu sesión de forma segura en el dispositivo.',
          data: null,
          errors: null,
        },
      };
    }

    const { token: _token, ...safeUser } = data;
    setUser(safeUser);
    setSessionNotice('');
    setSessionError('');
    return { ok: true, user: safeUser };
  }, []);

  const hydrateSession = useCallback(async () => {
    setLoading(true);
    setSessionError('');
    try {
      const token = await getToken();
      if (!token) {
        setUser(null);
        return;
      }

      // Solo se borra el token si la API confirma que expiró/es inválido (401) o fue revocado (403).
      // Ante corte de red o 5xx se conserva el token en SecureStore para permitir reintentar.
      const res = await ventoApi.me();
      if (res.success && res.data) {
        const { token: _token, ...safeUser } = res.data;
        setUser(safeUser);
        setSessionError('');
      } else if (res.status === 401) {
        await clearSession(SESSION_EXPIRED_NOTICE);
      } else if (res.status === 403) {
        const detail = Array.isArray(res.errors) ? res.errors.join(' ') : '';
        await clearSession(
          [res.message, detail].filter(Boolean).join(' ') ||
            'Tu cuenta no tiene acceso en este momento.'
        );
      } else {
        setSessionError(
          res.message ||
            'No pudimos verificar tu sesión por un problema de conexión. Reintenta cuando tengas red.'
        );
      }
    } catch {
      setSessionError(
        'No pudimos verificar tu sesión por un problema de conexión. Reintenta cuando tengas red.'
      );
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    hydrateSession();
  }, [hydrateSession]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession(SESSION_EXPIRED_NOTICE);
    });
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  const login = useCallback(
    async (rut, password) => {
      const res = await ventoApi.login(rut, password);
      if (!res.success || !res.data) {
        return res;
      }
      const stored = await persistSession(res.data);
      if (!stored.ok) return stored.result;
      return { ...res, data: stored.user };
    },
    [persistSession]
  );

  const register = useCallback(
    async (payload) => {
      const res = await ventoApi.register(payload);
      if (!res.success || !res.data) {
        return res;
      }
      const stored = await persistSession(res.data);
      if (!stored.ok) return stored.result;
      return { ...res, data: stored.user };
    },
    [persistSession]
  );

  const logout = useCallback(async () => {
    await clearSession('');
  }, [clearSession]);

  const expireSession = useCallback(async () => {
    await clearSession(SESSION_EXPIRED_NOTICE);
  }, [clearSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        loading,
        sessionNotice,
        sessionError,
        login,
        register,
        logout,
        expireSession,
        refreshSession: hydrateSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe usarse dentro de AuthProvider.');
  }
  return ctx;
}
