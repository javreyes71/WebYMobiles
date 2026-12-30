import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { HelperText, Text, TextInput } from 'react-native-paper';
import AppButton from '../atoms/AppButton';
import { spacing, ventoColors } from '../../theme';
import {
  PASSWORD_RULES,
  cleanRUT,
  formatRUT,
  validatePassword,
  validateRUT,
} from '../../utils/validators';

const DEMO_ACCOUNTS = [
  { label: 'Admin', rut: '12.345.678-5', pass: 'admin1234', bg: '#eef2ff', border: '#c7d2fe', text: '#312e81' },
  { label: 'Vendedor', rut: '16.234.567-2', pass: 'vento1234', bg: '#ffffff', border: '#d1d5db', text: '#1f2937' },
  { label: 'Proveedor', rut: '18.345.678-4', pass: 'servicio1234', bg: '#f0f9ff', border: '#bae6fd', text: '#0c4a6e' },
  { label: 'Comprador', rut: '15.932.486-9', pass: 'compra1234', bg: '#ecfdf5', border: '#a7f3d0', text: '#064e3b' },
  { label: 'Pendiente', rut: '19.876.543-0', pass: 'pendiente1234', bg: '#fffbeb', border: '#fde68a', text: '#78350f' },
];

export default function LoginForm({
  onSubmit,
  initialRut = '',
  submitting = false,
  onDirtyChange,
}) {
  const [rut, setRut] = useState(initialRut);
  // No hacer trim() en la contraseña para no modificarla en silencio
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [edited, setEdited] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const inFlightRef = useRef(false);

  const isDirty = edited && (rut.length > 0 || password.length > 0);

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  useEffect(() => {
    if (initialRut) {
      setRut((prev) => prev || formatRUT(initialRut));
    }
  }, [initialRut]);

  const handleRutChange = (text) => {
    setEdited(true);
    // Mientras el usuario escribe, solo se permiten dígitos y K (máx. 9) sin insertar puntos ni guion.
    // Evita duplicación de dígitos en teclados Android / EMUI (composition bug).
    setRut(cleanRUT(text).slice(0, 9));
    if (fieldErrors.rut) {
      setFieldErrors((prev) => ({ ...prev, rut: '' }));
    }
    if (generalError) setGeneralError('');
  };

  const handleRutBlur = () => {
    if (rut.trim()) {
      setRut(formatRUT(rut));
    }
  };

  const handlePasswordChange = (text) => {
    setEdited(true);
    setPassword(text);
    if (fieldErrors.password) {
      setFieldErrors((prev) => ({ ...prev, password: '' }));
    }
    if (generalError) setGeneralError('');
  };

  const fillDemoAccount = (demoRut, demoPass) => {
    setEdited(true);
    setRut(demoRut);
    setPassword(demoPass);
    setFieldErrors({});
    setGeneralError('');
  };

  const handleSubmit = async () => {
    if (submitting || inFlightRef.current) return; // Prevención de doble toque

    const nextErrors = {};
    if (!rut.trim() || !validateRUT(rut)) {
      nextErrors.rut = 'Ingresa un RUT chileno válido (ej: 15.555.555-6).';
    }
    const passwordError = validatePassword(password);
    if (passwordError) {
      nextErrors.password = passwordError;
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setGeneralError('');
    inFlightRef.current = true;

    let result;
    try {
      result = await onSubmit(formatRUT(rut), password);
    } catch {
      result = {
        success: false,
        message: 'No pudimos iniciar sesión. Intenta nuevamente.',
      };
    } finally {
      inFlightRef.current = false;
    }

    if (result && !result.success) {
      const detail = Array.isArray(result.errors) ? result.errors.join(' ') : '';
      setGeneralError(
        [result.message, detail].filter(Boolean).join(' ') ||
          'No pudimos iniciar sesión. Revisa tus datos e intenta de nuevo.'
      );
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.fieldGroup}>
        <TextInput
          label="RUT"
          value={rut}
          onChangeText={handleRutChange}
          onBlur={handleRutBlur}
          mode="outlined"
          placeholder="12345678-5"
          autoCapitalize="characters"
          autoCorrect={false}
          autoComplete="off"
          maxLength={12}
          editable={!submitting}
          error={Boolean(fieldErrors.rut)}
          left={<TextInput.Icon icon="card-account-details-outline" />}
          accessibilityLabel="RUT chileno"
        />
        <HelperText type={fieldErrors.rut ? 'error' : 'info'} visible>
          {fieldErrors.rut || 'Sin puntos ni guion (máx. 9 dígitos/K). Se formatea al salir del campo.'}
        </HelperText>
      </View>

      <View style={styles.fieldGroup}>
        <TextInput
          label="Contraseña"
          value={password}
          onChangeText={handlePasswordChange}
          mode="outlined"
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          autoCorrect={false}
          editable={!submitting}
          error={Boolean(fieldErrors.password)}
          left={<TextInput.Icon icon="lock-outline" />}
          right={
            <TextInput.Icon
              icon={showPassword ? 'eye-off-outline' : 'eye-outline'}
              onPress={() => setShowPassword((prev) => !prev)}
              accessibilityLabel={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              hitSlop={8}
            />
          }
          accessibilityLabel="Contraseña"
        />
        <HelperText type={fieldErrors.password ? 'error' : 'info'} visible>
          {fieldErrors.password ||
            `Mínimo ${PASSWORD_RULES.minLength} caracteres. Puedes usar espacios y símbolos.`}
        </HelperText>
      </View>

      {Boolean(generalError) && (
        <View style={styles.errorBox} accessibilityLiveRegion="polite">
          <Text style={styles.errorText}>{generalError}</Text>
        </View>
      )}

      <AppButton
        label="Ingresar"
        icon="login"
        onPress={handleSubmit}
        loading={submitting}
        style={styles.submitButton}
      />

      <View style={styles.demoBox}>
        <Text style={styles.demoTitle}>Perfiles rápidos de prueba:</Text>
        <View style={styles.demoRow}>
          {DEMO_ACCOUNTS.map((acc) => (
            <Pressable
              key={acc.label}
              disabled={submitting}
              onPress={() => fillDemoAccount(acc.rut, acc.pass)}
              style={({ pressed }) => [
                styles.demoChip,
                { backgroundColor: acc.bg, borderColor: acc.border },
                pressed && styles.demoPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel={`Autocompletar cuenta ${acc.label}`}
            >
              <Text style={[styles.demoChipText, { color: acc.text }]}>
                {acc.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    gap: spacing.xs,
  },
  fieldGroup: {
    width: '100%',
  },
  errorBox: {
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
    borderWidth: 1,
    borderRadius: 8,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  errorText: {
    color: ventoColors.error,
    fontSize: 13,
    lineHeight: 18,
  },
  submitButton: {
    marginTop: spacing.sm,
  },
  demoBox: {
    marginTop: spacing.md,
    backgroundColor: ventoColors.surfaceVariant,
    borderColor: ventoColors.border,
    borderWidth: 1,
    borderRadius: 10,
    padding: spacing.md,
    gap: spacing.sm,
  },
  demoTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: ventoColors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  demoRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  demoChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  demoPressed: {
    opacity: 0.75,
  },
  demoChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
