import { useEffect, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card, Dialog, HelperText, Portal, Snackbar, Text, TextInput } from 'react-native-paper';
import AppButton from '../src/components/atoms/AppButton';
import LoginForm from '../src/components/molecules/LoginForm';
import { useAuth } from '../src/context/AuthContext';
import { useUnsavedChangesGuard } from '../src/hooks/useUnsavedChangesGuard';
import { ventoApi } from '../src/services/api';
import { getRememberedRut, saveRememberedRut } from '../src/services/storage';
import { spacing, ventoColors } from '../src/theme';
import { resetToHome } from '../src/utils/navigation';

export default function LoginScreen() {
  const { login, sessionNotice } = useAuth();
  const insets = useSafeAreaInsets();
  const [submitting, setSubmitting] = useState(false);
  const [initialRut, setInitialRut] = useState('');
  const [dirty, setDirty] = useState(false);
  const disableLeaveGuard = useUnsavedChangesGuard(dirty);

  const [recoverVisible, setRecoverVisible] = useState(false);
  const [recoverInput, setRecoverInput] = useState('');
  const [recoverError, setRecoverError] = useState('');
  const [recovering, setRecovering] = useState(false);
  const [snackbar, setSnackbar] = useState('');

  useEffect(() => {
    getRememberedRut().then((saved) => {
      if (saved) setInitialRut(saved);
    });
  }, []);

  const handleLogin = async (rut, password) => {
    setSubmitting(true);
    try {
      const res = await login(rut, password);
      if (res.success) {
        await saveRememberedRut(rut);
        disableLeaveGuard();
        setDirty(false);
        resetToHome();
      }
      return res;
    } finally {
      setSubmitting(false);
    }
  };

  const handleRecover = async () => {
    const clean = recoverInput.trim();
    if (clean.length < 4) {
      setRecoverError('Ingresa tu correo o RUT.');
      return;
    }
    setRecovering(true);
    setRecoverError('');
    const res = await ventoApi.recuperarPassword(clean);
    setRecovering(false);
    if (res.success) {
      setRecoverVisible(false);
      setRecoverInput('');
      setSnackbar(
        res.message ||
          'Si la cuenta existe, enviamos las instrucciones de recuperación.'
      );
    } else {
      setRecoverError(res.message || 'No pudimos procesar la solicitud.');
    }
  };

  return (
    <View style={styles.flex}>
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
              Bienvenido a Vento
            </Text>
            <Text variant="bodyMedium" style={styles.subtitle}>
              Ingresa con tu RUT y contraseña para acceder a tu cuenta.
            </Text>
          </View>

          {Boolean(sessionNotice) && (
            <View style={styles.noticeBox} accessibilityLiveRegion="polite">
              <Text style={styles.noticeText}>{sessionNotice}</Text>
            </View>
          )}

          <Card style={styles.card}>
            <Card.Content>
              <LoginForm
                onSubmit={handleLogin}
                initialRut={initialRut}
                submitting={submitting}
                onDirtyChange={setDirty}
              />
            </Card.Content>
          </Card>

          <AppButton
            label="¿Olvidaste tu contraseña?"
            mode="text"
            icon="lock-question"
            onPress={() => {
              setRecoverError('');
              setRecoverVisible(true);
            }}
          />

          <AppButton
            label="¿No tienes cuenta? Regístrate"
            mode="text"
            icon="account-plus-outline"
            onPress={() => router.push('/register')}
          />
        </ScrollView>
      </KeyboardAvoidingView>

      <Portal>
        <Dialog visible={recoverVisible} onDismiss={() => setRecoverVisible(false)}>
          <Dialog.Title>Recuperar contraseña</Dialog.Title>
          <Dialog.Content>
            <TextInput
              label="Correo o RUT"
              value={recoverInput}
              onChangeText={(t) => {
                setRecoverInput(t);
                if (recoverError) setRecoverError('');
              }}
              mode="outlined"
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={100}
              error={Boolean(recoverError)}
            />
            <HelperText type="error" visible={Boolean(recoverError)}>
              {recoverError}
            </HelperText>
          </Dialog.Content>
          <Dialog.Actions>
            <AppButton
              label="Cancelar"
              mode="text"
              onPress={() => setRecoverVisible(false)}
            />
            <AppButton
              label="Enviar"
              loading={recovering}
              onPress={handleRecover}
            />
          </Dialog.Actions>
        </Dialog>
      </Portal>

      <Snackbar
        visible={Boolean(snackbar)}
        onDismiss={() => setSnackbar('')}
        duration={3000}
      >
        {snackbar}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.lg,
    gap: spacing.lg,
  },
  header: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  logo: {
    width: 88,
    height: 88,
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
  noticeBox: {
    backgroundColor: '#fffbeb',
    borderColor: '#fde68a',
    borderWidth: 1,
    borderRadius: 8,
    padding: spacing.md,
  },
  noticeText: {
    color: ventoColors.warning,
    fontSize: 13,
    lineHeight: 18,
  },
  card: {
    backgroundColor: ventoColors.surface,
    borderRadius: 12,
  },
});
