import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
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
  Searchbar,
  Snackbar,
  Text,
  TextInput,
} from 'react-native-paper';
import AppButton from '../src/components/atoms/AppButton';
import { useAuth } from '../src/context/AuthContext';
import { HOME_SERVICE_CATEGORIES } from '../src/data/categories';
import { ventoApi } from '../src/services/api';
import { spacing, ventoColors } from '../src/theme';
import { ROLES } from '../src/utils/roles';
import { formatCurrency } from '../src/utils/validators';

const MODALITIES = ['Presencial', 'A domicilio', 'Remoto'];

const EMPTY_FORM = {
  sku: '',
  nombre: '',
  categoria: 'Computación y Tecnología',
  modalidad: 'Presencial',
  cobertura: 'Todo Chile',
  garantia: '30 días de garantía sobre el servicio realizado',
  precio: '',
  descripcion: '',
};

const sortBySku = (list) =>
  [...list].sort((a, b) =>
    String(a?.sku || '').localeCompare(String(b?.sku || ''))
  );

export default function AdminServiciosScreen() {
  const { user, isAuthenticated } = useAuth();
  const insets = useSafeAreaInsets();
  const isAdmin = user?.rol === ROLES.ADMIN;
  const allowed =
    isAuthenticated &&
    (isAdmin || user?.rol === ROLES.PROVEEDOR_SERVICIO);

  const [items, setItems] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [statusFilter, setStatusFilter] = useState('Todos');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [snackbar, setSnackbar] = useState('');
  const [busySku, setBusySku] = useState(null);

  const [dialogVisible, setDialogVisible] = useState(false);
  const [editingSku, setEditingSku] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');

    const res = await ventoApi.getMisServicios();
    if (res.success && Array.isArray(res.data)) {
      setItems(sortBySku(res.data));
    } else {
      setError(res.message || 'No pudimos cargar tus servicios.');
    }
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    if (allowed) load();
  }, [allowed, load]);

  const filteredItems = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter !== 'Todos' && String(item.estadoModeracion || '') !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return [item.sku, item.nombre, item.categoria, item.modalidad]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [items, busqueda, statusFilter]);

  const categoryChoices = useMemo(() => {
    const base = HOME_SERVICE_CATEGORIES.map((c) => c.nombre);
    if (form.categoria && !base.includes(form.categoria)) {
      return [form.categoria, ...base];
    }
    return base;
  }, [form.categoria]);

  if (!allowed) {
    return (
      <View style={styles.centered}>
        <Text variant="titleMedium" style={styles.title}>
          Acceso restringido
        </Text>
        <Text variant="bodyMedium" style={styles.muted}>
          Solo Proveedores de Servicios y Administradores pueden gestionar servicios.
        </Text>
        <AppButton label="Volver" mode="outlined" onPress={() => router.back()} />
      </View>
    );
  }

  const openCreate = () => {
    setEditingSku(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setDialogVisible(true);
  };

  const openEdit = (item) => {
    setEditingSku(item.sku);
    setForm({
      sku: item.sku || '',
      nombre: item.nombre || item.title || '',
      categoria: item.categoria || 'Otros',
      modalidad: item.modalidad || 'Presencial',
      cobertura: item.cobertura || 'Todo Chile',
      garantia: item.garantia || 'Garantía profesional incluida',
      precio: String(Math.round(Number(item.precio ?? item.price ?? 0))),
      descripcion: item.descripcion || item.description || '',
    });
    setFormError('');
    setDialogVisible(true);
  };

  const handleSave = async () => {
    if (saving) return;
    const nombre = form.nombre.trim();
    const precio = Number(form.precio);

    if (nombre.length < 3) {
      setFormError('El título debe tener al menos 3 caracteres.');
      return;
    }
    if (!Number.isFinite(precio) || precio <= 0) {
      setFormError('Ingresa una tarifa referencial mayor a 0.');
      return;
    }

    setFormError('');
    setSaving(true);

    const payload = {
      sku: editingSku || form.sku.trim().toUpperCase() || undefined,
      nombre,
      categoria: form.categoria.trim() || 'Otros',
      modalidad: form.modalidad.trim() || 'Presencial',
      cobertura: form.cobertura.trim() || 'Todo Chile',
      garantia: form.garantia.trim() || 'Garantía profesional incluida',
      precio,
      descripcion: form.descripcion.trim(),
    };

    const res = editingSku
      ? await ventoApi.updateServicio(editingSku, payload)
      : await ventoApi.createServicio(payload);

    setSaving(false);

    if (res.success) {
      setDialogVisible(false);
      if (res.data?.sku) {
        setItems((prev) => {
          const exists = prev.some((s) => s.sku === res.data.sku);
          const next = exists
            ? prev.map((s) => (s.sku === res.data.sku ? res.data : s))
            : [res.data, ...prev];
          return sortBySku(next);
        });
      } else {
        load(true);
      }
      setSnackbar(
        res.message || (editingSku ? 'Servicio actualizado.' : 'Servicio creado.')
      );
    } else {
      setFormError(
        [res.message, ...(res.errors || [])].filter(Boolean).join(' ')
      );
    }
  };

  const handleTogglePause = async (item) => {
    if (busySku) return;
    const nextEstado = item.estadoModeracion === 'Pausado' ? 'Aprobado' : 'Pausado';
    setBusySku(item.sku);
    try {
      const res = await ventoApi.updateServicio(item.sku, {
        estadoModeracion: nextEstado,
      });
      if (res.success && res.data) {
        setItems((prev) =>
          prev.map((s) => (s.sku === item.sku ? res.data : s))
        );
        setSnackbar(`${item.sku} marcado como ${nextEstado}.`);
      } else {
        setSnackbar(res.message || 'No se pudo cambiar el estado.');
      }
    } finally {
      setBusySku(null);
    }
  };

  const handleToggleFeatured = async (item) => {
    if (!isAdmin || busySku) return;
    const nextDestacado = !item.destacado;
    setBusySku(item.sku);
    try {
      const res = await ventoApi.moderarServicio(item.sku, {
        destacado: nextDestacado,
      });
      if (res.success && res.data) {
        setItems((prev) =>
          prev.map((s) => (s.sku === item.sku ? res.data : s))
        );
        setSnackbar(
          nextDestacado
            ? `${item.sku} ahora es Destacado.`
            : `${item.sku} quitado de Destacados.`
        );
      } else {
        setSnackbar(res.message || 'No se pudo actualizar destacado.');
      }
    } finally {
      setBusySku(null);
    }
  };

  const handleDelete = (item) => {
    Alert.alert(
      'Eliminar servicio',
      `¿Eliminar "${item.nombre || item.sku}"? Esta acción no se puede deshacer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            const res = await ventoApi.deleteServicio(item.sku);
            if (res.success) {
              setItems((prev) => prev.filter((s) => s.sku !== item.sku));
              setSnackbar(`Servicio ${item.sku} eliminado.`);
            } else {
              setSnackbar(res.message || 'No se pudo eliminar.');
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.screen}>
      <View style={styles.topControls}>
        <Searchbar
          placeholder="Buscar por SKU, título o categoría..."
          value={busqueda}
          onChangeText={setBusqueda}
          style={styles.search}
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {['Todos', 'Aprobado', 'Pendiente', 'Pausado'].map((st) => (
            <Chip
              key={st}
              compact
              selected={statusFilter === st}
              onPress={() => setStatusFilter(st)}
              style={[styles.filterChip, statusFilter === st && styles.filterChipActive]}
              textStyle={statusFilter === st ? styles.filterTextActive : styles.filterText}
            >
              {st}
            </Chip>
          ))}
        </ScrollView>
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator animating size="large" color={ventoColors.secondary} />
          <Text style={styles.muted}>Cargando servicios...</Text>
        </View>
      ) : error ? (
        <View style={styles.centered}>
          <Text style={styles.errorText}>{error}</Text>
          <AppButton label="Reintentar" icon="refresh" onPress={() => load()} />
        </View>
      ) : (
        <FlatList
          data={filteredItems}
          keyExtractor={(item, idx) => String(item.sku || item.id || idx)}
          refreshing={refreshing}
          onRefresh={() => load(true)}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: insets.bottom + 88 },
          ]}
          ListHeaderComponent={
            <Text variant="labelMedium" style={styles.countText}>
              {filteredItems.length} servicio{filteredItems.length === 1 ? '' : 's'}
            </Text>
          }
          ListEmptyComponent={
            <View style={styles.centered}>
              <Text style={styles.muted}>No hay servicios que coincidan.</Text>
            </View>
          }
          renderItem={({ item }) => {
            const isBusy = busySku === item.sku;
            const canPause =
              item.estadoModeracion === 'Aprobado' ||
              item.estadoModeracion === 'Pausado';

            return (
              <Card style={styles.card}>
                <Card.Title
                  title={item.nombre || item.sku}
                  subtitle={`${item.sku} · ${item.modalidad || 'Presencial'}`}
                  right={() => (
                    <Chip
                      compact
                      style={[
                        styles.statusChip,
                        item.estadoModeracion === 'Aprobado' && styles.chipOk,
                        item.estadoModeracion === 'Pendiente' && styles.chipWarn,
                        item.estadoModeracion === 'Rechazado' && styles.chipDanger,
                      ]}
                      textStyle={styles.statusText}
                    >
                      {item.estadoModeracion || 'Aprobado'}
                    </Chip>
                  )}
                />
                <Card.Content style={styles.cardBody}>
                  {Boolean(item.motivoRechazo) && item.estadoModeracion === 'Rechazado' && (
                    <Text variant="bodySmall" style={styles.rejectReason}>
                      Motivo rechazo: {item.motivoRechazo}
                    </Text>
                  )}
                  <Text variant="titleMedium" style={styles.price}>
                    Desde {formatCurrency(item.precio ?? item.price ?? 0)}
                  </Text>

                  {(canPause || isAdmin) && (
                    <View style={styles.actionsRow}>
                      {canPause && (
                        <AppButton
                          label={item.estadoModeracion === 'Pausado' ? 'Reactivar' : 'Pausar'}
                          mode="outlined"
                          icon={item.estadoModeracion === 'Pausado' ? 'play-outline' : 'pause'}
                          disabled={isBusy}
                          onPress={() => handleTogglePause(item)}
                          style={styles.flexBtn}
                        />
                      )}
                      {isAdmin && (
                        <AppButton
                          label={item.destacado ? 'Quitar ⭐' : 'Destacar'}
                          mode="outlined"
                          disabled={isBusy}
                          onPress={() => handleToggleFeatured(item)}
                          style={styles.flexBtn}
                        />
                      )}
                    </View>
                  )}

                  <View style={styles.actionsRow}>
                    <AppButton
                      label="Editar"
                      icon="pencil-outline"
                      mode="outlined"
                      onPress={() => openEdit(item)}
                      style={styles.flexBtn}
                    />
                    <AppButton
                      label="Eliminar"
                      icon="trash-can-outline"
                      mode="outlined"
                      onPress={() => handleDelete(item)}
                      style={styles.flexBtn}
                    />
                  </View>
                </Card.Content>
              </Card>
            );
          }}
        />
      )}

      <FAB
        icon="plus"
        label="Nuevo"
        onPress={openCreate}
        style={[styles.fab, { bottom: insets.bottom + spacing.lg }]}
        color={ventoColors.white}
      />

      <Portal>
        <Dialog visible={dialogVisible} onDismiss={() => setDialogVisible(false)}>
          <Dialog.Title>
            {editingSku ? `Editar ${editingSku}` : 'Nuevo servicio'}
          </Dialog.Title>
          <Dialog.ScrollArea style={styles.scrollArea}>
            <ScrollView
              contentContainerStyle={styles.dialogForm}
              keyboardShouldPersistTaps="handled"
            >
              {!editingSku && (
                <TextInput
                  label="SKU (opcional)"
                  value={form.sku}
                  onChangeText={(t) => setForm((p) => ({ ...p, sku: t }))}
                  mode="outlined"
                  autoCapitalize="characters"
                  maxLength={12}
                />
              )}
              <TextInput
                label="Título"
                value={form.nombre}
                onChangeText={(t) => setForm((p) => ({ ...p, nombre: t }))}
                mode="outlined"
                maxLength={100}
              />
              <Text variant="labelMedium" style={styles.fieldLabel}>
                Categoría
              </Text>
              <View style={styles.chipsWrap}>
                {categoryChoices.map((cat) => (
                  <Chip
                    key={cat}
                    compact
                    selected={form.categoria === cat}
                    onPress={() => setForm((p) => ({ ...p, categoria: cat }))}
                    style={[
                      styles.catChip,
                      form.categoria === cat && styles.filterChipActive,
                    ]}
                    textStyle={
                      form.categoria === cat ? styles.filterTextActive : styles.filterText
                    }
                  >
                    {cat}
                  </Chip>
                ))}
              </View>

              <Text variant="labelMedium" style={styles.fieldLabel}>
                Modalidad
              </Text>
              <View style={styles.chipsWrap}>
                {MODALITIES.map((mod) => (
                  <Chip
                    key={mod}
                    compact
                    selected={form.modalidad === mod}
                    onPress={() => setForm((p) => ({ ...p, modalidad: mod }))}
                    style={[
                      styles.catChip,
                      form.modalidad === mod && styles.filterChipActive,
                    ]}
                    textStyle={
                      form.modalidad === mod ? styles.filterTextActive : styles.filterText
                    }
                  >
                    {mod}
                  </Chip>
                ))}
              </View>

              <TextInput
                label="Tarifa referencial (CLP)"
                value={form.precio}
                onChangeText={(t) => setForm((p) => ({ ...p, precio: t.replace(/\D/g, '') }))}
                mode="outlined"
                keyboardType="number-pad"
              />
              <TextInput
                label="Cobertura"
                value={form.cobertura}
                onChangeText={(t) => setForm((p) => ({ ...p, cobertura: t }))}
                mode="outlined"
                maxLength={80}
              />
              <TextInput
                label="Garantía"
                value={form.garantia}
                onChangeText={(t) => setForm((p) => ({ ...p, garantia: t }))}
                mode="outlined"
                maxLength={100}
              />
              <TextInput
                label="Descripción"
                value={form.descripcion}
                onChangeText={(t) => setForm((p) => ({ ...p, descripcion: t }))}
                mode="outlined"
                multiline
                numberOfLines={3}
                maxLength={300}
              />
              <HelperText type="error" visible={Boolean(formError)}>
                {formError}
              </HelperText>
            </ScrollView>
          </Dialog.ScrollArea>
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
  topControls: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.sm,
  },
  search: {
    backgroundColor: ventoColors.surface,
    borderRadius: 8,
  },
  filterRow: {
    gap: spacing.sm,
    paddingVertical: 2,
  },
  filterChip: {
    backgroundColor: ventoColors.surface,
    borderColor: ventoColors.border,
    borderWidth: 1,
  },
  filterChipActive: {
    backgroundColor: ventoColors.secondary,
    borderColor: ventoColors.secondary,
  },
  filterText: {
    color: ventoColors.text,
    fontSize: 12,
  },
  filterTextActive: {
    color: ventoColors.white,
    fontSize: 12,
  },
  countText: {
    color: ventoColors.textMuted,
    fontWeight: '700',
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
    paddingTop: spacing.sm,
    gap: spacing.md,
  },
  card: {
    backgroundColor: ventoColors.surface,
    borderRadius: 12,
  },
  statusChip: {
    marginRight: spacing.md,
    backgroundColor: ventoColors.surfaceVariant,
  },
  chipOk: {
    backgroundColor: '#dcfce7',
  },
  chipWarn: {
    backgroundColor: '#fef3c7',
  },
  chipDanger: {
    backgroundColor: '#fee2e2',
  },
  statusText: {
    fontSize: 11,
  },
  cardBody: {
    gap: spacing.sm,
  },
  rejectReason: {
    color: ventoColors.error,
    fontWeight: '600',
  },
  price: {
    color: ventoColors.secondary,
    fontWeight: '800',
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
    backgroundColor: ventoColors.secondary,
  },
  scrollArea: {
    maxHeight: 400,
    paddingHorizontal: 0,
  },
  dialogForm: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  fieldLabel: {
    color: ventoColors.text,
    fontWeight: '700',
    marginTop: spacing.xs,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  catChip: {
    backgroundColor: ventoColors.surfaceVariant,
  },
});
