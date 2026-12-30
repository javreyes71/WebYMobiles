import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ActivityIndicator,
  Card,
  Chip,
  Dialog,
  FAB,
  HelperText,
  Portal,
  SegmentedButtons,
  Snackbar,
  Text,
  TextInput,
} from 'react-native-paper';
import AppButton from '../src/components/atoms/AppButton';
import { useAuth } from '../src/context/AuthContext';
import { ventoApi } from '../src/services/api';
import { spacing, ventoColors } from '../src/theme';
import { ROLES } from '../src/utils/roles';
import { formatCurrency } from '../src/utils/validators';

export default function AdminCuponesScreen() {
  const { user, isAuthenticated } = useAuth();
  const insets = useSafeAreaInsets();
  const isAdmin = isAuthenticated && user?.rol === ROLES.ADMIN;

  const [cupones, setCupones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [snackbar, setSnackbar] = useState('');

  const [dialogVisible, setDialogVisible] = useState(false);
  const [editingCode, setEditingCode] = useState(null);
  const [code, setCode] = useState('');
  const [tipo, setTipo] = useState('porcentaje');
  const [valor, setValor] = useState('10');
  const [minimo, setMinimo] = useState('0');
  const [label, setLabel] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');

    // incluirInactivos=true para poder ver y reactivar cupones desactivados
    const res = await ventoApi.getCupones(true);
    if (res.success && Array.isArray(res.data)) {
      setCupones(res.data);
    } else {
      setError(res.message || 'No pudimos cargar los cupones.');
    }
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    if (isAdmin) load();
  }, [isAdmin, load]);

  if (!isAdmin) {
    return (
      <View style={styles.centered}>
        <Text variant="titleMedium" style={styles.title}>
          Solo Administradores
        </Text>
        <AppButton label="Volver" mode="outlined" onPress={() => router.back()} />
      </View>
    );
  }

  const openCreate = () => {
    setEditingCode(null);
    setCode('');
    setTipo('porcentaje');
    setValor('10');
    setMinimo('0');
    setLabel('');
    setFormError('');
    setDialogVisible(true);
  };

  const openEdit = (c) => {
    const cCode = c.codigo || c.code || '';
    setEditingCode(cCode);
    setCode(cCode);
    setTipo(c.tipo || 'porcentaje');
    setValor(String(Math.round(Number(c.valor ?? 10))));
    setMinimo(String(Math.round(Number(c.minimoCompra ?? 0))));
    setLabel(c.label || c.descripcion || '');
    setFormError('');
    setDialogVisible(true);
  };

  const handleSave = async () => {
    if (saving) return;
    const cleanCode = (editingCode || code).trim().toUpperCase();
    const numVal = Number(valor);
    const numMin = Number(minimo || 0);

    if (cleanCode.length < 3) {
      setFormError('El código debe tener al menos 3 caracteres.');
      return;
    }
    if (!Number.isFinite(numVal) || numVal <= 0) {
      setFormError('Ingresa un valor mayor a 0.');
      return;
    }
    if (tipo === 'porcentaje' && numVal > 90) {
      setFormError('El porcentaje máximo es 90%.');
      return;
    }

    setSaving(true);
    setFormError('');

    const payload = {
      codigo: cleanCode,
      code: cleanCode,
      tipo,
      valor: numVal,
      rate: tipo === 'porcentaje' ? numVal / 100 : 0,
      minimoCompra: Math.max(0, numMin),
      label:
        label.trim() ||
        (tipo === 'porcentaje'
          ? `${numVal}% de descuento`
          : tipo === 'fijo'
            ? `${formatCurrency(numVal)} de descuento`
            : 'Envío gratis'),
      activo: true,
      active: true,
    };

    const res = editingCode
      ? await ventoApi.patchCupon(editingCode, payload)
      : await ventoApi.createCupon(payload);

    setSaving(false);

    if (res.success) {
      setDialogVisible(false);
      setSnackbar(
        editingCode ? `Cupón ${cleanCode} actualizado.` : `Cupón ${cleanCode} creado.`
      );
      load(true);
    } else {
      setFormError(res.message || 'No se pudo guardar el cupón.');
    }
  };

  const handleToggle = async (c) => {
    const codigo = c.codigo || c.code;
    const isActive = Boolean(c.activo ?? c.active ?? true);
    const res = await ventoApi.patchCupon(codigo, {
      activo: !isActive,
      active: !isActive,
    });
    setSnackbar(
      res.success
        ? `Cupón ${codigo} ${!isActive ? 'activado' : 'desactivado'}.`
        : res.message || 'Error al actualizar cupón.'
    );
    if (res.success) load(true);
  };

  const handleDelete = (c) => {
    const codigo = c.codigo || c.code;
    Alert.alert('Eliminar cupón', `¿Eliminar el cupón ${codigo}?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          const res = await ventoApi.deleteCupon(codigo);
          if (res.success) {
            setCupones((prev) =>
              prev.filter((x) => (x.codigo || x.code) !== codigo)
            );
            setSnackbar(`Cupón ${codigo} eliminado.`);
          } else {
            setSnackbar(res.message || 'No se pudo eliminar el cupón.');
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.screen}>
      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator animating size="large" color={ventoColors.primary} />
          <Text style={styles.muted}>Cargando cupones...</Text>
        </View>
      ) : error ? (
        <View style={styles.centered}>
          <Text style={styles.errorText}>{error}</Text>
          <AppButton label="Reintentar" icon="refresh" onPress={() => load()} />
        </View>
      ) : (
        <FlatList
          data={cupones}
          keyExtractor={(c, idx) => String(c.codigo || c.code || idx)}
          refreshing={refreshing}
          onRefresh={() => load(true)}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: insets.bottom + 88 },
          ]}
          ListEmptyComponent={
            <View style={styles.centered}>
              <Text style={styles.muted}>No hay cupones registrados.</Text>
            </View>
          }
          renderItem={({ item: c }) => {
            const codigo = c.codigo || c.code;
            const isActive = Boolean(c.activo ?? c.active ?? true);
            return (
              <Card style={styles.card}>
                <Card.Title
                  title={codigo}
                  subtitle={`${c.label || c.descripcion || ''} · Mín: ${formatCurrency(c.minimoCompra || 0)}`}
                  right={() => (
                    <Chip
                      compact
                      style={[
                        styles.chip,
                        isActive ? styles.chipOk : styles.chipOff,
                      ]}
                    >
                      {isActive ? 'Activo' : 'Inactivo'}
                    </Chip>
                  )}
                />
                <Card.Content style={styles.actionsCol}>
                  <View style={styles.actionsRow}>
                    <AppButton
                      label={isActive ? 'Desactivar' : 'Activar'}
                      mode="outlined"
                      onPress={() => handleToggle(c)}
                      style={styles.flexBtn}
                    />
                    <AppButton
                      label="Editar"
                      mode="outlined"
                      icon="pencil-outline"
                      onPress={() => openEdit(c)}
                      style={styles.flexBtn}
                    />
                  </View>
                  <AppButton
                    label="Eliminar"
                    mode="text"
                    icon="trash-can-outline"
                    onPress={() => handleDelete(c)}
                  />
                </Card.Content>
              </Card>
            );
          }}
        />
      )}

      <FAB
        icon="plus"
        label="Nuevo cupón"
        onPress={openCreate}
        style={[styles.fab, { bottom: insets.bottom + spacing.lg }]}
        color={ventoColors.white}
      />

      <Portal>
        <Dialog visible={dialogVisible} onDismiss={() => setDialogVisible(false)}>
          <Dialog.Title>
            {editingCode ? `Editar ${editingCode}` : 'Nuevo cupón'}
          </Dialog.Title>
          <Dialog.Content style={styles.dialogContent}>
            {!editingCode && (
              <TextInput
                label="Código (ej: VENTO15)"
                value={code}
                onChangeText={(t) => setCode(t.toUpperCase())}
                mode="outlined"
                autoCapitalize="characters"
                maxLength={20}
              />
            )}
            <SegmentedButtons
              value={tipo}
              onValueChange={setTipo}
              buttons={[
                { value: 'porcentaje', label: '%' },
                { value: 'fijo', label: '$ Fijo' },
                { value: 'envio', label: 'Envío' },
              ]}
            />
            <TextInput
              label={tipo === 'porcentaje' ? 'Porcentaje (%)' : 'Valor (CLP)'}
              value={valor}
              onChangeText={(t) => setValor(t.replace(/\D/g, '').slice(0, 6))}
              mode="outlined"
              keyboardType="number-pad"
            />
            <TextInput
              label="Mínimo de compra (CLP)"
              value={minimo}
              onChangeText={(t) => setMinimo(t.replace(/\D/g, '').slice(0, 8))}
              mode="outlined"
              keyboardType="number-pad"
            />
            <TextInput
              label="Descripción (opcional)"
              value={label}
              onChangeText={setLabel}
              mode="outlined"
              maxLength={60}
            />
            <HelperText type="error" visible={Boolean(formError)}>
              {formError}
            </HelperText>
          </Dialog.Content>
          <Dialog.Actions>
            <AppButton
              label="Cancelar"
              mode="text"
              onPress={() => setDialogVisible(false)}
            />
            <AppButton
              label="Guardar"
              loading={saving}
              onPress={handleSave}
            />
          </Dialog.Actions>
        </Dialog>
      </Portal>

      <Snackbar
        visible={Boolean(snackbar)}
        onDismiss={() => setSnackbar('')}
        duration={2500}
      >
        {snackbar}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: ventoColors.background,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  title: {
    fontWeight: '800',
    color: ventoColors.text,
  },
  muted: {
    color: ventoColors.textMuted,
    textAlign: 'center',
  },
  errorText: {
    color: ventoColors.error,
    textAlign: 'center',
  },
  list: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  card: {
    backgroundColor: ventoColors.surface,
    borderRadius: 12,
  },
  chip: {
    marginRight: spacing.md,
  },
  chipOk: {
    backgroundColor: '#dcfce7',
  },
  chipOff: {
    backgroundColor: ventoColors.surfaceVariant,
  },
  actionsCol: {
    gap: spacing.xs,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  flexBtn: {
    flex: 1,
  },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    backgroundColor: ventoColors.primary,
  },
  dialogContent: {
    gap: spacing.sm,
  },
});
