import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Card, Chip, HelperText, Text, TextInput } from 'react-native-paper';
import AppButton from '../src/components/atoms/AppButton';
import { useCart } from '../src/context/CartContext';
import { spacing, ventoColors } from '../src/theme';
import { containsEmoji } from '../src/utils/validators';

export default function DireccionesScreen() {
  const { addresses, addAddress, removeAddress, setDefaultAddress } = useCart();
  const insets = useSafeAreaInsets();

  const [alias, setAlias] = useState('');
  const [direccion, setDireccion] = useState('');
  const [comuna, setComuna] = useState('');
  const [errors, setErrors] = useState({});

  const handleAdd = () => {
    const next = {};
    const a = alias.trim();
    const d = direccion.trim();
    const c = comuna.trim();

    if (a.length < 2) next.alias = 'Ej: Casa, Trabajo, Depto.';
    else if (containsEmoji(a)) next.alias = 'Sin emojis.';

    if (d.length < 5) next.direccion = 'Ingresa calle y número (mín. 5 caracteres).';
    else if (containsEmoji(d)) next.direccion = 'Sin emojis.';

    if (c.length < 2) next.comuna = 'Ingresa la comuna o ciudad.';
    else if (containsEmoji(c)) next.comuna = 'Sin emojis.';

    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }

    addAddress({ alias: a, direccion: d, comuna: c });
    setAlias('');
    setDireccion('');
    setComuna('');
    setErrors({});
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingBottom: insets.bottom + spacing.xxl },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <Card style={styles.card}>
          <Card.Title title="Agregar nueva dirección" />
          <Card.Content style={styles.form}>
            <TextInput
              label="Alias (ej: Casa)"
              value={alias}
              onChangeText={(t) => {
                setAlias(t);
                if (errors.alias) setErrors((p) => ({ ...p, alias: '' }));
              }}
              mode="outlined"
              maxLength={30}
              error={Boolean(errors.alias)}
            />
            <HelperText type="error" visible={Boolean(errors.alias)}>
              {errors.alias}
            </HelperText>

            <TextInput
              label="Dirección (calle y número)"
              value={direccion}
              onChangeText={(t) => {
                setDireccion(t);
                if (errors.direccion) setErrors((p) => ({ ...p, direccion: '' }));
              }}
              mode="outlined"
              maxLength={120}
              error={Boolean(errors.direccion)}
            />
            <HelperText type="error" visible={Boolean(errors.direccion)}>
              {errors.direccion}
            </HelperText>

            <TextInput
              label="Comuna / Ciudad"
              value={comuna}
              onChangeText={(t) => {
                setComuna(t);
                if (errors.comuna) setErrors((p) => ({ ...p, comuna: '' }));
              }}
              mode="outlined"
              maxLength={60}
              error={Boolean(errors.comuna)}
            />
            <HelperText type="error" visible={Boolean(errors.comuna)}>
              {errors.comuna}
            </HelperText>

            <AppButton
              label="Guardar dirección"
              icon="map-marker-plus-outline"
              onPress={handleAdd}
            />
          </Card.Content>
        </Card>

        {addresses.map((addr) => (
          <Card key={addr.id} style={styles.card}>
            <Card.Title
              title={addr.alias}
              subtitle={`${addr.direccion}, ${addr.comuna}`}
              right={() => (
                <Pressable
                  onPress={() => removeAddress(addr.id)}
                  style={styles.deleteBtn}
                  accessibilityLabel={`Eliminar ${addr.alias}`}
                >
                  <MaterialCommunityIcons
                    name="trash-can-outline"
                    size={20}
                    color={ventoColors.error}
                  />
                </Pressable>
              )}
            />
            <Card.Content style={styles.actionsRow}>
              {addr.isDefault ? (
                <Chip compact icon="check" style={styles.defaultChip}>
                  Predeterminada
                </Chip>
              ) : (
                <AppButton
                  label="Usar como predeterminada"
                  mode="outlined"
                  onPress={() => setDefaultAddress(addr.id)}
                />
              )}
            </Card.Content>
          </Card>
        ))}

        {addresses.length === 0 && (
          <Text variant="bodyMedium" style={styles.muted}>
            Aún no tienes direcciones guardadas. Se usarán para autocompletar tu próximo pago.
          </Text>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: ventoColors.background,
  },
  container: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  card: {
    backgroundColor: ventoColors.surface,
    borderRadius: 12,
  },
  form: {
    gap: 2,
  },
  deleteBtn: {
    padding: spacing.md,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  defaultChip: {
    backgroundColor: '#dcfce7',
  },
  muted: {
    color: ventoColors.textMuted,
    textAlign: 'center',
    paddingVertical: spacing.md,
  },
});
