import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { HOME_PRODUCT_CATEGORIES } from '../src/data/categories';
import { ventoApi } from '../src/services/api';
import { spacing, ventoColors } from '../src/theme';
import { ROLES } from '../src/utils/roles';
import { formatCurrency } from '../src/utils/validators';

const EMPTY_FORM = {
  sku: '',
  nombre: '',
  marca: '',
  categoria: 'Tecnología',
  precio: '',
  descuentoPorcentaje: '0',
  stock: '1',
  descripcion: '',
};

const sortBySku = (list) =>
  [...list].sort((a, b) =>
    String(a?.sku || '').localeCompare(String(b?.sku || ''))
  );

export default function AdminProductosScreen() {
  const { user, isAuthenticated } = useAuth();
  const insets = useSafeAreaInsets();
  const isAdmin = user?.rol === ROLES.ADMIN;
  const allowed =
    isAuthenticated &&
    (isAdmin || user?.rol === ROLES.VENDEDOR_PRODUCTO);

  const [items, setItems] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [statusFilter, setStatusFilter] = useState('Todos');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [snackbar, setSnackbar] = useState('');
  const [busySku, setBusySku] = useState(null);
  const stockLockRef = useRef(false);

  const [dialogVisible, setDialogVisible] = useState(false);
  const [editingSku, setEditingSku] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');

    const res = await ventoApi.getMisProductos();
    if (res.success && Array.isArray(res.data)) {
      setItems(sortBySku(res.data));
    } else {
      setError(res.message || 'No pudimos cargar tus productos.');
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
      if (statusFilter === 'Stock crítico') {
        if (Number(item.stock ?? 0) > 3) return false;
      } else if (statusFilter !== 'Todos') {
        if (String(item.estadoModeracion || '') !== statusFilter) return false;
      }
      if (!q) return true;
      return [item.sku, item.nombre, item.marca, item.categoria]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [items, busqueda, statusFilter]);

  if (!allowed) {
    return (
      <View style={styles.centered}>
        <Text variant="titleMedium" style={styles.title}>
          Acceso restringido
        </Text>
        <Text variant="bodyMedium" style={styles.muted}>
          Solo Vendedores de Productos y Administradores pueden gestionar productos.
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
      marca: item.marca || item.brand || '',
      categoria: item.categoria || 'Tecnología',
      precio: String(Math.round(Number(item.precio ?? item.price ?? 0))),
      descuentoPorcentaje: String(item.descuentoPorcentaje ?? 0),
      stock: String(item.stock ?? '0'),
      descripcion: item.descripcion || item.description || '',
    });
    setFormError('');
    setDialogVisible(true);
  };

  const handleSave = async () => {
    if (saving) return;
    const nombre = form.nombre.trim();
    const precio = Number(form.precio);
    const stock = Math.floor(Number(form.stock));
    const descuento = Math.floor(Number(form.descuentoPorcentaje || 0));

    if (nombre.length < 3) {
      setFormError('El nombre debe tener al menos 3 caracteres.');
      return;
    }
    if (!Number.isFinite(precio) || precio <= 0) {
      setFormError('Ingresa un precio mayor a 0.');
      return;
    }
    if (!Number.isFinite(stock) || stock < 0) {
      setFormError('El stock no puede ser negativo.');
      return;
    }
    if (!Number.isFinite(descuento) || descuento < 0 || descuento > 90) {
      setFormError('El descuento debe estar entre 0% y 90%.');
      return;
    }

    setFormError('');
    setSaving(true);

    const payload = {
      sku: editingSku || form.sku.trim().toUpperCase() || undefined,
      nombre,
      marca: form.marca.trim() || 'Vento',
      categoria: form.categoria.trim() || 'Otros',
      precio,
      descuentoPorcentaje: descuento,
      ofertaActiva: descuento > 0,
      stock,
      descripcion: form.descripcion.trim(),
    };

    const res = editingSku
      ? await ventoApi.updateProducto(editingSku, payload)
      : await ventoApi.createProducto(payload);

    setSaving(false);

    if (res.success) {
      setDialogVisible(false);
      if (res.data?.sku) {
        setItems((prev) => {
          const exists = prev.some((p) => p.sku === res.data.sku);
          const next = exists
            ? prev.map((p) => (p.sku === res.data.sku ? res.data : p))
            : [res.data, ...prev];
          return sortBySku(next);
        });
      } else {
        load(true);
      }
      setSnackbar(
        res.message || (editingSku ? 'Producto actualizado.' : 'Producto creado.')
      );
    } else {
      setFormError(
        [res.message, ...(res.errors || [])].filter(Boolean).join(' ')
      );
    }
  };

  const handleQuickStock = async (item, delta) => {
    if (stockLockRef.current) return;
    const currentStock = Number(item.stock ?? 0);
    const nextStock = Math.max(0, currentStock + delta);
    if (nextStock === currentStock) return;

    stockLockRef.current = true;
    setBusySku(item.sku);
    try {
      const res = await ventoApi.patchProductoStock(item.sku, nextStock);
      if (res.success && res.data) {
        // Actualización determinística en sitio con el DTO devuelto por el servidor
        setItems((prev) =>
          prev.map((p) => (p.sku === item.sku ? res.data : p))
        );
        setSnackbar(`Stock de ${item.sku}: ${res.data.stock}`);
      } else {
        setSnackbar(res.message || 'No se pudo actualizar el stock.');
      }
    } finally {
      stockLockRef.current = false;
      setBusySku(null);
    }
  };

  const handleTogglePause = async (item) => {
    if (busySku) return;
    const nextEstado = item.estadoModeracion === 'Pausado' ? 'Aprobado' : 'Pausado';
    setBusySku(item.sku);
    try {
      const res = await ventoApi.updateProducto(item.sku, {
        estadoModeracion: nextEstado,
      });
      if (res.success && res.data) {
        setItems((prev) =>
          prev.map((p) => (p.sku === item.sku ? res.data : p))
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
      const res = await ventoApi.moderarProducto(item.sku, {
        destacado: nextDestacado,
      });
      if (res.success && res.data) {
        setItems((prev) =>
          prev.map((p) => (p.sku === item.sku ? res.data : p))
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
      'Eliminar producto',
      `¿Eliminar "${item.nombre || item.sku}"? Esta acción no se puede deshacer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            const res = await ventoApi.deleteProducto(item.sku);
            if (res.success) {
              setItems((prev) => prev.filter((p) => p.sku !== item.sku));
              setSnackbar(`Producto ${item.sku} eliminado.`);
            } else {
              setSnackbar(res.message || 'No se pudo eliminar.');
            }
          },
        },
      ]
    );
  };

  const categoryChoices = useMemo(() => {
    const base = HOME_PRODUCT_CATEGORIES.map((c) => c.nombre);
    if (form.categoria && !base.includes(form.categoria)) {
      return [form.categoria, ...base];
    }
    return base;
  }, [form.categoria]);

  return (
    <View style={styles.screen}>
      <View style={styles.topControls}>
        <Searchbar
          placeholder="Buscar por SKU, nombre o marca..."
          value={busqueda}
          onChangeText={setBusqueda}
          style={styles.search}
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {['Todos', 'Aprobado', 'Pendiente', 'Pausado', 'Stock crítico'].map((st) => (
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
          <ActivityIndicator animating size="large" color={ventoColors.primary} />
          <Text style={styles.muted}>Cargando publicaciones...</Text>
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
              {filteredItems.length} producto{filteredItems.length === 1 ? '' : 's'}
            </Text>
          }
          ListEmptyComponent={
            <View style={styles.centered}>
              <Text style={styles.muted}>No hay productos que coincidan.</Text>
            </View>
          }
          renderItem={({ item }) => {
            const isBusy = busySku === item.sku;
            const stockVal = Number(item.stock ?? 0);
            const canPause =
              item.estadoModeracion === 'Aprobado' ||
              item.estadoModeracion === 'Pausado';

            return (
              <Card style={styles.card}>
                <Card.Title
                  title={item.nombre || item.sku}
                  subtitle={`${item.sku} · ${item.categoria || 'Producto'}`}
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

                  <View style={styles.infoRow}>
                    <Text variant="titleMedium" style={styles.price}>
                      {formatCurrency(item.precio ?? item.price ?? 0)}
                      {Number(item.descuentoPorcentaje) > 0
                        ? ` (-${item.descuentoPorcentaje}%)`
                        : ''}
                    </Text>
                    <Text
                      variant="bodyMedium"
                      style={[styles.stock, stockVal <= 3 && styles.lowStock]}
                    >
                      Stock: {stockVal}
                    </Text>
                  </View>

                  <View style={styles.actionsRow}>
                    <AppButton
                      label="−1 Stock"
                      mode="outlined"
                      disabled={isBusy || stockVal <= 0}
                      loading={isBusy}
                      onPress={() => handleQuickStock(item, -1)}
                      style={styles.flexBtn}
                    />
                    <AppButton
                      label="+1 Stock"
                      mode="outlined"
                      disabled={isBusy}
                      loading={isBusy}
                      onPress={() => handleQuickStock(item, 1)}
                      style={styles.flexBtn}
                    />
                  </View>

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
            {editingSku ? `Editar ${editingSku}` : 'Nuevo producto'}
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
                label="Nombre"
                value={form.nombre}
                onChangeText={(t) => setForm((p) => ({ ...p, nombre: t }))}
                mode="outlined"
                maxLength={100}
              />
              <TextInput
                label="Marca"
                value={form.marca}
                onChangeText={(t) => setForm((p) => ({ ...p, marca: t }))}
                mode="outlined"
                maxLength={50}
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
              <TextInput
                label="Precio (CLP)"
                value={form.precio}
                onChangeText={(t) => setForm((p) => ({ ...p, precio: t.replace(/\D/g, '') }))}
                mode="outlined"
                keyboardType="number-pad"
              />
              <TextInput
                label="Descuento % (0 a 90)"
                value={form.descuentoPorcentaje}
                onChangeText={(t) =>
                  setForm((p) => ({
                    ...p,
                    descuentoPorcentaje: t.replace(/\D/g, '').slice(0, 2),
                  }))
                }
                mode="outlined"
                keyboardType="number-pad"
              />
              <TextInput
                label="Stock"
                value={form.stock}
                onChangeText={(t) => setForm((p) => ({ ...p, stock: t.replace(/\D/g, '') }))}
                mode="outlined"
                keyboardType="number-pad"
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
    backgroundColor: ventoColors.primary,
    borderColor: ventoColors.primary,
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
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  price: {
    color: ventoColors.primary,
    fontWeight: '800',
  },
  stock: {
    color: ventoColors.text,
    fontWeight: '700',
  },
  lowStock: {
    color: ventoColors.warning,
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
