import { Alert } from 'react-native';
import { usePreventRemove } from 'expo-router';

// Evita perder datos escritos en un formulario al retroceder o cambiar de pantalla sin aviso.
// Devuelve una función para desactivar la protección cuando el envío fue exitoso.
export function useUnsavedChangesGuard(isDirty) {
  const disablePrevention = usePreventRemove(Boolean(isDirty), ({ repeat }) => {
    Alert.alert(
      '¿Descartar cambios?',
      'Si sales ahora, se perderán los datos que escribiste en el formulario.',
      [
        { text: 'Seguir editando', style: 'cancel' },
        {
          text: 'Salir sin guardar',
          style: 'destructive',
          onPress: repeat,
        },
      ]
    );
  });

  return disablePrevention;
}
