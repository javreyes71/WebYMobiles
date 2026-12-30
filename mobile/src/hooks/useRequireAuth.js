import { useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { resetToLogin } from '../utils/navigation';

// Guardián de rutas privadas: redirige a Login cuando no hay sesión válida.
// Se evalúa solo en la pantalla enfocada para evitar redirecciones duplicadas
// desde pantallas que quedan montadas debajo en el stack.
export function useRequireAuth() {
  const { isAuthenticated, loading, sessionError } = useAuth();

  useFocusEffect(
    useCallback(() => {
      if (!loading && !isAuthenticated && !sessionError) {
        resetToLogin();
      }
    }, [loading, isAuthenticated, sessionError])
  );

  return { isAuthenticated, loading, sessionError };
}
