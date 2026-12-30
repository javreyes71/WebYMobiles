import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { HelperText, Text, TextInput } from 'react-native-paper';
import AppButton from '../atoms/AppButton';
import { spacing, ventoColors } from '../../theme';
import { PASSWORD_RULES, validatePassword } from '../../utils/validators';

const PASSWORD_HELP = `Entre ${PASSWORD_RULES.minLength} y ${PASSWORD_RULES.maxLength} caracteres. Puedes usar espacios, símbolos, ñ, tildes y pegar.`;

export default function ChangePasswordForm({
  onSubmit,
  submitting = false,
  onDirtyChange,
}) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const inFlightRef = useRef(false);

  const isDirty = Boolean(currentPassword || newPassword || confirmPassword);

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  const clearMessages = (field) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    }
    if (generalError) setGeneralError('');
    if (successMessage) setSuccessMessage('');
  };

  const handleSubmit = async () => {
    if (submitting || inFlightRef.current) return; // Prevención de doble toque

    const nextErrors = {};
    if (!currentPassword) {
      nextErrors.currentPassword = 'Ingresa tu contraseña actual.';
    }
    const newPasswordError = validatePassword(newPassword);
    if (newPasswordError) {
      nextErrors.newPassword = newPasswordError;
    }
    if (!confirmPassword) {
      nextErrors.confirmPassword = 'Confirma tu nueva contraseña.';
    } else if (confirmPassword !== newPassword) {
      nextErrors.confirmPassword = 'Las contraseñas no coinciden.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setGeneralError('');
    setSuccessMessage('');
    inFlightRef.current = true;

    let result;
    try {
      result = await onSubmit({ currentPassword, newPassword });
    } catch {
      result = {
        success: false,
        message: 'No pudimos actualizar tu contraseña. Intenta nuevamente.',
      };
    } finally {
      inFlightRef.current = false;
    }

    if (result?.success) {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccessMessage(result.message || 'Contraseña actualizada correctamente.');
      return;
    }

    const detail = Array.isArray(result?.errors) ? result.errors.join(' ') : '';
    const combined = [result?.message, detail].filter(Boolean).join(' ');

    if (/actual/i.test(combined)) {
      setFieldErrors({
        currentPassword:
          'La contraseña actual no coincide. Revísala e intenta nuevamente.',
      });
      return;
    }

    if (/nueva contraseña|contraseña debe/i.test(combined)) {
      setFieldErrors({
        newPassword:
          combined || 'Revisa las reglas de la nueva contraseña e intenta nuevamente.',
      });
      return;
    }

    setGeneralError(
      combined || 'No pudimos actualizar tu contraseña. Intenta nuevamente.'
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.fieldGroup}>
        <TextInput
          label="Contraseña actual"
          value={currentPassword}
          onChangeText={(text) => {
            setCurrentPassword(text);
            clearMessages('currentPassword');
          }}
          mode="outlined"
          secureTextEntry={!showCurrent}
          autoCapitalize="none"
          autoCorrect={false}
          editable={!submitting}
          error={Boolean(fieldErrors.currentPassword)}
          left={<TextInput.Icon icon="lock-outline" />}
          right={
            <TextInput.Icon
              icon={showCurrent ? 'eye-off-outline' : 'eye-outline'}
              onPress={() => setShowCurrent((prev) => !prev)}
              accessibilityLabel={showCurrent ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              hitSlop={8}
            />
          }
          accessibilityLabel="Contraseña actual"
        />
        <HelperText type="error" visible={Boolean(fieldErrors.currentPassword)}>
          {fieldErrors.currentPassword}
        </HelperText>
      </View>

      <View style={styles.fieldGroup}>
        <TextInput
          label="Nueva contraseña"
          value={newPassword}
          onChangeText={(text) => {
            setNewPassword(text);
            clearMessages('newPassword');
          }}
          mode="outlined"
          secureTextEntry={!showNew}
          autoCapitalize="none"
          autoCorrect={false}
          editable={!submitting}
          error={Boolean(fieldErrors.newPassword)}
          left={<TextInput.Icon icon="lock-reset" />}
          right={
            <TextInput.Icon
              icon={showNew ? 'eye-off-outline' : 'eye-outline'}
              onPress={() => setShowNew((prev) => !prev)}
              accessibilityLabel={showNew ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              hitSlop={8}
            />
          }
          accessibilityLabel="Nueva contraseña"
        />
        <HelperText type={fieldErrors.newPassword ? 'error' : 'info'} visible>
          {fieldErrors.newPassword || PASSWORD_HELP}
        </HelperText>
      </View>

      <View style={styles.fieldGroup}>
        <TextInput
          label="Confirmar nueva contraseña"
          value={confirmPassword}
          onChangeText={(text) => {
            setConfirmPassword(text);
            clearMessages('confirmPassword');
          }}
          mode="outlined"
          secureTextEntry={!showConfirm}
          autoCapitalize="none"
          autoCorrect={false}
          editable={!submitting}
          error={Boolean(fieldErrors.confirmPassword)}
          left={<TextInput.Icon icon="lock-check-outline" />}
          right={
            <TextInput.Icon
              icon={showConfirm ? 'eye-off-outline' : 'eye-outline'}
              onPress={() => setShowConfirm((prev) => !prev)}
              accessibilityLabel={showConfirm ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              hitSlop={8}
            />
          }
          accessibilityLabel="Confirmar nueva contraseña"
        />
        <HelperText type="error" visible={Boolean(fieldErrors.confirmPassword)}>
          {fieldErrors.confirmPassword}
        </HelperText>
      </View>

      {Boolean(successMessage) && (
        <View style={styles.successBox} accessibilityLiveRegion="polite">
          <Text style={styles.successText}>{successMessage}</Text>
        </View>
      )}

      {Boolean(generalError) && (
        <View style={styles.errorBox} accessibilityLiveRegion="polite">
          <Text style={styles.errorText}>{generalError}</Text>
        </View>
      )}

      <AppButton
        label="Actualizar contraseña"
        icon="content-save-outline"
        onPress={handleSubmit}
        loading={submitting}
        style={styles.submitButton}
      />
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
  successBox: {
    backgroundColor: '#f0fdf4',
    borderColor: '#bbf7d0',
    borderWidth: 1,
    borderRadius: 8,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  successText: {
    color: ventoColors.successDark,
    fontSize: 13,
    lineHeight: 18,
  },
  submitButton: {
    marginTop: spacing.sm,
  },
});
