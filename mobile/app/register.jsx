import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card, Text } from 'react-native-paper';
import AppButton from '../src/components/atoms/AppButton';
import RegisterForm from '../src/components/molecules/RegisterForm';
import { useAuth } from '../src/context/AuthContext';
import { useUnsavedChangesGuard } from '../src/hooks/useUnsavedChangesGuard';
import { spacing, ventoColors } from '../src/theme';
import { resetToHome } from '../src/utils/navigation';

export default function RegisterScreen() {
  const { register } = useAuth();
  const insets = useSafeAreaInsets();
  const [submitting, setSubmitting] = useState(false);
  const [dirty, setDirty] = useState(false);
  const disableLeaveGuard = useUnsavedChangesGuard(dirty);

  const handleRegister = async (payload) => {
    setSubmitting(true);
    try {
      const res = await register(payload);
      if (res.success) {
        disableLeaveGuard();
        setDirty(false);
        resetToHome();
      }
      return res;
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoToLogin = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/login');
    }
  };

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
          <Image
            source={require('../assets/vento-logo.png')}
            style={styles.logo}
            resizeMode="contain"
            accessibilityLabel="Logo Vento Marketplace"
          />
          <Text variant="headlineSmall" style={styles.title}>
            Crea tu cuenta Vento
          </Text>
          <Text variant="bodyMedium" style={styles.subtitle}>
            Regístrate como comprador para guardar tus datos y revisar tus pedidos.
          </Text>
        </View>

        <Card style={styles.card}>
          <Card.Content>
            <RegisterForm
              onSubmit={handleRegister}
              submitting={submitting}
              onDirtyChange={setDirty}
            />
          </Card.Content>
        </Card>

        <View style={styles.footer}>
          <Text variant="bodyMedium" style={styles.footerText}>
            ¿Ya tienes una cuenta?
          </Text>
          <AppButton
            label="Inicia sesión"
            mode="text"
            icon="login"
            onPress={handleGoToLogin}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    padding: spacing.lg,
    gap: spacing.lg,
  },
  header: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  logo: {
    width: 64,
    height: 64,
    marginBottom: spacing.xs,
  },
  title: {
    color: ventoColors.text,
    fontWeight: '800',
    textAlign: 'center',
  },
  subtitle: {
    color: ventoColors.textMuted,
    textAlign: 'center',
  },
  card: {
    backgroundColor: ventoColors.surface,
    borderRadius: 12,
  },
  footer: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  footerText: {
    color: ventoColors.textMuted,
  },
});
