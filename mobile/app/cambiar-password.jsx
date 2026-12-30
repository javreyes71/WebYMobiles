import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActivityIndicator, Card, Text } from 'react-native-paper';
import ChangePasswordForm from '../src/components/molecules/ChangePasswordForm';
import SessionErrorState from '../src/components/molecules/SessionErrorState';
import { useAuth } from '../src/context/AuthContext';
import { useRequireAuth } from '../src/hooks/useRequireAuth';
import { useUnsavedChangesGuard } from '../src/hooks/useUnsavedChangesGuard';
import { ventoApi } from '../src/services/api';
import { spacing, ventoColors } from '../src/theme';
import { resetToLogin } from '../src/utils/navigation';

export default function ChangePasswordScreen() {
  const { expireSession } = useAuth();
  const { isAuthenticated, loading, sessionError } = useRequireAuth();
  const insets = useSafeAreaInsets();
  const [submitting, setSubmitting] = useState(false);
  const [dirty, setDirty] = useState(false);
  const disableLeaveGuard = useUnsavedChangesGuard(dirty);

  const handleChangePassword = async ({ currentPassword, newPassword }) => {
    setSubmitting(true);
    try {
      const res = await ventoApi.changePassword({ currentPassword, newPassword });
      if (res.status === 401) {
        const combined = [res.message, ...(res.errors || [])].filter(Boolean).join(' ');
        if (!/actual/i.test(combined)) {
          disableLeaveGuard();
          setDirty(false);
          resetToLogin();
          await expireSession();
        }
      }
      return res;
    } finally {
      setSubmitting(false);
    }
  };

  if (sessionError && !isAuthenticated) {
    return <SessionErrorState />;
  }

  if (loading || !isAuthenticated) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator animating size="large" color={ventoColors.primary} />
        <Text style={styles.muted}>Verificando sesión...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingBottom: insets.bottom + spacing.lg },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Text variant="headlineSmall" style={styles.title}>
            Cambiar contraseña
          </Text>
          <Text variant="bodyMedium" style={styles.subtitle}>
            Ingresa tu contraseña actual y elige una nueva. Las reglas son las mismas
            que usaste al registrarte.
          </Text>
        </View>

        <Card style={styles.card}>
          <Card.Content>
            <ChangePasswordForm
              onSubmit={handleChangePassword}
              submitting={submitting}
              onDirtyChange={setDirty}
            />
          </Card.Content>
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  header: {
    gap: spacing.xs,
  },
  title: {
    color: ventoColors.text,
    fontWeight: '800',
  },
  subtitle: {
    color: ventoColors.textMuted,
    lineHeight: 20,
  },
  card: {
    backgroundColor: ventoColors.surface,
    borderRadius: 12,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.xl,
  },
  muted: {
    color: ventoColors.textMuted,
  },
});
