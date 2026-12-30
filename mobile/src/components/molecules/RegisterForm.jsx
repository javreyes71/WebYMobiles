import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { HelperText, Text, TextInput } from 'react-native-paper';
import AppButton from '../atoms/AppButton';
import { spacing, ventoColors } from '../../theme';
import {
  EMAIL_MAX_LENGTH,
  PASSWORD_RULES,
  PERSON_NAME_RULES,
  cleanDisplayText,
  cleanRUT,
  containsEmoji,
  formatChilePhoneLocal,
  formatRUT,
  normalizeChilePhone,
  normalizeEmail,
  sanitizePersonNameInput,
  validateChilePhone,
  validateEmail,
  validatePassword,
  validatePersonName,
  validateRUT,
} from '../../utils/validators';

const PASSWORD_HELP = `Entre ${PASSWORD_RULES.minLength} y ${PASSWORD_RULES.maxLength} caracteres. Puedes usar espacios, símbolos, ñ, tildes y pegar.`;

const isDuplicateOrInvalid = (lower, keywords) =>
  keywords.some((keyword) => lower.includes(keyword));

export default function RegisterForm({ onSubmit, submitting = false, onDirtyChange }) {
  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [rut, setRut] = useState('');
  const [correo, setCorreo] = useState('');
  const [telefono, setTelefono] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const inFlightRef = useRef(false);

  const isDirty = Boolean(
    nombre || apellido || rut || correo || telefono || password || confirmPassword
  );

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  const clearFieldError = (field) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    }
    if (generalError) setGeneralError('');
  };

  const handleRutChange = (text) => {
    setRut(cleanRUT(text).slice(0, 9));
    clearFieldError('rut');
  };

  const handleRutBlur = () => {
    if (rut.trim()) {
      setRut(formatRUT(rut));
    }
  };

  const applyServerErrors = (result) => {
    const list = [result?.message, ...(Array.isArray(result?.errors) ? result.errors : [])]
      .filter((entry) => typeof entry === 'string' && entry.trim().length > 0)
      .map((entry) => entry.trim());

    const nextFieldErrors = {};
    const unassigned = [];

    for (const text of list) {
      const lower = text.toLowerCase();
      if (lower.includes('rut')) {
        nextFieldErrors.rut = nextFieldErrors.rut || text;
      } else if (lower.includes('correo') || lower.includes('email')) {
        nextFieldErrors.correo = nextFieldErrors.correo || text;
      } else if (lower.includes('teléfono') || lower.includes('telefono')) {
        nextFieldErrors.telefono = nextFieldErrors.telefono || text;
      } else if (
        (lower.includes('confirm') || lower.includes('coincid')) &&
        (lower.includes('contraseña') || lower.includes('password'))
      ) {
        nextFieldErrors.confirmPassword = nextFieldErrors.confirmPassword || text;
      } else if (
        isDuplicateOrInvalid(lower, ['contraseña', 'password']) &&
        (lower.includes('caracter') || lower.includes('largo') || lower.includes('corta'))
      ) {
        nextFieldErrors.password = nextFieldErrors.password || text;
      } else if (lower.includes('nombre')) {
        nextFieldErrors.nombre = nextFieldErrors.nombre || text;
      } else {
        unassigned.push(text);
      }
    }

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      const actionableUnassigned = unassigned.filter(
        (text) => !/^datos (de .* )?inválidos\.?$/i.test(text)
      );
      setGeneralError(Array.from(new Set(actionableUnassigned)).join(' '));
      return;
    }

    setGeneralError(
      Array.from(new Set(list)).join(' ') ||
        'No pudimos crear tu cuenta. Revisa tus datos e intenta de nuevo.'
    );
  };

  const handleSubmit = async () => {
    if (submitting || inFlightRef.current) return;

    const nextErrors = {};
    const nombreClean = cleanDisplayText(nombre);
    if (!nombreClean) {
      nextErrors.nombre = 'Ingresa tu nombre.';
    } else if (containsEmoji(nombreClean)) {
      nextErrors.nombre = 'El nombre no puede contener emojis.';
    } else if (!validatePersonName(nombreClean)) {
      nextErrors.nombre = `Solo letras y espacios (${PERSON_NAME_RULES.minLength} a ${PERSON_NAME_RULES.maxLength} caracteres).`;
    }

    const apellidoClean = cleanDisplayText(apellido);
    if (!apellidoClean) {
      nextErrors.apellido = 'Ingresa tu apellido.';
    } else if (containsEmoji(apellidoClean)) {
      nextErrors.apellido = 'El apellido no puede contener emojis.';
    } else if (!validatePersonName(apellidoClean)) {
      nextErrors.apellido = `Solo letras y espacios (${PERSON_NAME_RULES.minLength} a ${PERSON_NAME_RULES.maxLength} caracteres).`;
    }

    if (!rut.trim()) {
      nextErrors.rut = 'Ingresa tu RUT.';
    } else if (!validateRUT(rut)) {
      nextErrors.rut = 'Ingresa un RUT chileno válido (ej: 12.345.678-5).';
    }

    const correoClean = normalizeEmail(correo);
    if (!correoClean) {
      nextErrors.correo = 'Ingresa tu correo electrónico.';
    } else if (containsEmoji(correoClean)) {
      nextErrors.correo = 'El correo no puede contener emojis.';
    } else if (!validateEmail(correoClean)) {
      nextErrors.correo = 'Ingresa un correo válido, por ejemplo nombre@dominio.cl.';
    }

    if (!telefono.trim()) {
      nextErrors.telefono = 'Ingresa tu teléfono móvil.';
    } else if (!validateChilePhone(telefono)) {
      nextErrors.telefono = 'Ingresa los 9 dígitos de tu celular chileno (debe empezar con 9).';
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
      nextErrors.password = passwordError;
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = 'Confirma tu contraseña.';
    } else if (confirmPassword !== password) {
      nextErrors.confirmPassword = 'Las contraseñas no coinciden.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setGeneralError('');
    inFlightRef.current = true;

    const payload = {
      nombre: `${nombreClean} ${apellidoClean}`.trim(),
      rut: formatRUT(rut),
      correo: correoClean,
      telefono: normalizeChilePhone(telefono),
      password,
      confirmPassword,
      tipoCuenta: 'Comprador',
    };

    let result;
    try {
      result = await onSubmit(payload);
    } catch {
      result = {
        success: false,
        message: 'No pudimos crear tu cuenta. Intenta nuevamente.',
      };
    } finally {
      inFlightRef.current = false;
    }

    if (result && !result.success) {
      applyServerErrors(result);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.fieldGroup}>
        <TextInput
          label="Nombre"
          value={nombre}
          onChangeText={(text) => {
            if (containsEmoji(text)) {
              setFieldErrors((prev) => ({
                ...prev,
                nombre: 'El nombre no puede contener emojis.',
              }));
            } else {
              clearFieldError('nombre');
            }
            setNombre(sanitizePersonNameInput(text));
          }}
          mode="outlined"
          placeholder="Ej: María"
          autoCapitalize="words"
          autoCorrect={false}
          maxLength={PERSON_NAME_RULES.maxLength}
          editable={!submitting}
          error={Boolean(fieldErrors.nombre)}
          left={<TextInput.Icon icon="account-outline" />}
          accessibilityLabel="Nombre"
        />
        <HelperText type={fieldErrors.nombre ? 'error' : 'info'} visible>
          {fieldErrors.nombre || `Solo letras y espacios (máx. ${PERSON_NAME_RULES.maxLength}).`}
        </HelperText>
      </View>

      <View style={styles.fieldGroup}>
        <TextInput
          label="Apellido"
          value={apellido}
          onChangeText={(text) => {
            if (containsEmoji(text)) {
              setFieldErrors((prev) => ({
                ...prev,
                apellido: 'El apellido no puede contener emojis.',
              }));
            } else {
              clearFieldError('apellido');
            }
            setApellido(sanitizePersonNameInput(text));
          }}
          mode="outlined"
          placeholder="Ej: Muñoz"
          autoCapitalize="words"
          autoCorrect={false}
          maxLength={PERSON_NAME_RULES.maxLength}
          editable={!submitting}
          error={Boolean(fieldErrors.apellido)}
          left={<TextInput.Icon icon="account-outline" />}
          accessibilityLabel="Apellido"
        />
        <HelperText type={fieldErrors.apellido ? 'error' : 'info'} visible>
          {fieldErrors.apellido || `Solo letras y espacios (máx. ${PERSON_NAME_RULES.maxLength}).`}
        </HelperText>
      </View>

      <View style={styles.fieldGroup}>
        <TextInput
          label="RUT"
          value={rut}
          onChangeText={handleRutChange}
          onBlur={handleRutBlur}
          mode="outlined"
          placeholder="123456785"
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
          {fieldErrors.rut || 'Sin puntos ni guion (máx. 9 dígitos/K). Se formatea al salir.'}
        </HelperText>
      </View>

      <View style={styles.fieldGroup}>
        <TextInput
          label="Correo electrónico"
          value={correo}
          onChangeText={(text) => {
            setCorreo(text);
            clearFieldError('correo');
          }}
          onBlur={() => setCorreo((prev) => prev.trim())}
          mode="outlined"
          placeholder="nombre@dominio.cl"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          maxLength={EMAIL_MAX_LENGTH}
          editable={!submitting}
          error={Boolean(fieldErrors.correo)}
          left={<TextInput.Icon icon="email-outline" />}
          accessibilityLabel="Correo electrónico"
        />
        <HelperText type={fieldErrors.correo ? 'error' : 'info'} visible>
          {fieldErrors.correo || `Ej: nombre@dominio.cl (máx. ${EMAIL_MAX_LENGTH} caracteres).`}
        </HelperText>
      </View>

      <View style={styles.fieldGroup}>
        <TextInput
          label="Teléfono móvil"
          value={telefono}
          onChangeText={(text) => {
            setTelefono(formatChilePhoneLocal(text));
            clearFieldError('telefono');
          }}
          mode="outlined"
          placeholder="9 1234 5678"
          keyboardType="phone-pad"
          maxLength={11}
          editable={!submitting}
          error={Boolean(fieldErrors.telefono)}
          left={<TextInput.Affix text="+56 " />}
          accessibilityLabel="Teléfono móvil chileno"
        />
        <HelperText type={fieldErrors.telefono ? 'error' : 'info'} visible>
          {fieldErrors.telefono || 'Solo números, 9 dígitos (ej: 9 1234 5678).'}
        </HelperText>
      </View>

      <View style={styles.fieldGroup}>
        <TextInput
          label="Contraseña"
          value={password}
          onChangeText={(text) => {
            setPassword(text);
            clearFieldError('password');
          }}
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
          {fieldErrors.password || PASSWORD_HELP}
        </HelperText>
      </View>

      <View style={styles.fieldGroup}>
        <TextInput
          label="Confirmar contraseña"
          value={confirmPassword}
          onChangeText={(text) => {
            setConfirmPassword(text);
            clearFieldError('confirmPassword');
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
          accessibilityLabel="Confirmar contraseña"
        />
        <HelperText type="error" visible={Boolean(fieldErrors.confirmPassword)}>
          {fieldErrors.confirmPassword}
        </HelperText>
      </View>

      {Boolean(generalError) && (
        <View style={styles.errorBox} accessibilityLiveRegion="polite">
          <Text style={styles.errorText}>{generalError}</Text>
        </View>
      )}

      <AppButton
        label="Crear cuenta"
        icon="account-plus-outline"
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
  submitButton: {
    marginTop: spacing.sm,
  },
});
