import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppButton from '../atoms/AppButton';
import { useAuth } from '../../context/AuthContext';
import { spacing, ventoColors } from '../../theme';
import { resetToLogin } from '../../utils/navigation';

// Pantalla reutilizable para cuando existe un token guardado pero no se pudo
// verificar la sesión por falta de red o error del servidor. Conserva el token
// para permitir reintentar o salir explícitamente hacia Login.
export default function SessionErrorState() {
  const { sessionError, refreshSession, logout } = useAuth();
  const insets = useSafeAreaInsets();

  const handleGoToLogin = async () => {
    resetToLogin();
    await logout();
  };

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom + spacing.xl }]}>
      <Text variant="titleMedium" style={styles.title}>
        Sin conexión para verificar tu sesión
      </Text>
      <Text style={styles.message}>
        {sessionError ||
          'No pudimos verificar tu sesión. Revisa tu conexión e intenta nuevamente.'}
      </Text>
      <AppButton label="Reintentar" icon="refresh" onPress={refreshSession} />
      <AppButton
        label="Ir a iniciar sesión"
        mode="outlined"
        icon="login"
        onPress={handleGoToLogin}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.xl,
    backgroundColor: ventoColors.background,
  },
  title: {
    color: ventoColors.error,
    textAlign: 'center',
    fontWeight: '700',
  },
  message: {
    color: ventoColors.textMuted,
    textAlign: 'center',
    lineHeight: 20,
  },
});
