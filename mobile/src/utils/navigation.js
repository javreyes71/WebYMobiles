import { router } from 'expo-router';

// Deja Login como única pantalla en el historial: el botón atrás sale de la app
// y no puede volver a una pantalla privada.
export const resetToLogin = () => {
  if (router.canDismiss()) {
    router.dismissAll();
  }
  router.replace('/login');
};

// Deja la barra de pestañas (Inicio) como raíz del historial tras autenticarse.
export const resetToHome = () => {
  if (router.canDismiss()) {
    router.dismissAll();
  }
  router.replace('/(tabs)');
};
