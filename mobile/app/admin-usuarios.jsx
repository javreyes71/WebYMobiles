import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ActivityIndicator,
  Card,
  Chip,
  Dialog,
  Portal,
  RadioButton,
  Searchbar,
  SegmentedButtons,
  Snackbar,
  Text,
  TextInput,
} from 'react-native-paper';
import AppButton from '../src/components/atoms/AppButton';
import { useAuth } from '../src/context/AuthContext';
import { ventoApi } from '../src/services/api';
import { spacing, ventoColors } from '../src/theme';
import { getRoleLabel, ROLES } from '../src/utils/roles';

const ROLE_OPTIONS = [
  ROLES.COMPRADOR,
  ROLES.VENDEDOR_PRODUCTO,
  ROLES.PROVEEDOR_SERVICIO,
  ROLES.ADMIN,
];

export default function AdminUsuariosScreen() {
  const { user, isAuthenticated } = useAuth();
  const insets = useSafeAreaInsets();
  const isAdmin = isAuthenticated && user?.rol === ROLES.ADMIN;

  const [tab, setTab] = useState('usuarios');
  const [busqueda, setBusqueda] = useState('');
  const [usuarios, setUsuarios] = useState([]);
  const [pendientes, setPendientes] = useState([]);
  const [catalogo, setCatalogo] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [snackbar, setSnackbar] = useState('');

  // Modal cambiar rol
  const [roleTarget, setRoleTarget] = useState(null);
  const [selectedRole, setSelectedRole] = useState(ROLES.COMPRADOR);
  const [savingRole, setSavingRole] = useState(false);

  // Modal rechazo con motivo
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectMotivo, setRejectMotivo] = useState('');

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');

    const [usersRes, pendRes, prodsRes, servsRes] = await Promise.all([
      ventoApi.getUsuarios(),
      ventoApi.getCatalogoPendientes(),
      ventoApi.getAllProductosAdmin(),
      ventoApi.getAllServiciosAdmin(),
    ]);

    if (usersRes.success && Array.isArray(usersRes.data)) {
      setUsuarios(usersRes.data);
    } else {
      setError(usersRes.message || 'No pudimos cargar los usuarios.');
    }

    if (pendRes.success && pendRes.data) {
      const prods = (pendRes.data.productos || []).map((p) => ({
        ...p,
        _tipo: 'producto',
      }));
      const servs = (pendRes.data.servicios || []).map((s) => ({
        ...s,
        _tipo: 'servicio',
      }));
      setPendientes([...prods, ...servs]);
    } else if (Array.isArray(pendRes.data)) {
      setPendientes(pendRes.data);
    } else {
      setPendientes([]);
    }

    const allProds =
      prodsRes.success && Array.isArray(prodsRes.data)
        ? prodsRes.data.map((p) => ({ ...p, _tipo: 'producto' }))
        : [];
    const allServs =
      servsRes.success && Array.isArray(servsRes.data)
        ? servsRes.data.map((s) => ({ ...s, _tipo: 'servicio' }))
        : [];
    setCatalogo([...allProds, ...allServs]);

    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    if (isAdmin) load();
  }, [isAdmin, load]);

  const filteredUsers = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return usuarios;
    return usuarios.filter((u) =>
      [u.nombre, u.rut, u.run, u.correo, u.rol]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [usuarios, busqueda]);

  const filteredCatalog = useMemo(() => {
    const list = tab === 'pendientes' ? pendientes : catalogo;
    const q = busqueda.trim().toLowerCase();
    if (!q) return list;
    return list.filter((it) =>
      [it.sku, it.nombre, it.title, it.categoria, it.vendedorNombre]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [tab, pendientes, catalogo, busqueda]);

  if (!isAdmin) {
    return (
      <View style={styles.centered}>
        <Text variant="titleMedium" style={styles.title}>
          Solo Administradores
        </Text>
        <Text variant="bodyMedium" style={styles.muted}>
          Necesitas perfil Administrador para gestionar usuarios y moderación.
        </Text>
        <AppButton label="Volver" mode="outlined" onPress={() => router.back()} />
      </View>
    );
  }

  const handleAprobacion = async (u, decision) => {
    const res = await ventoApi.setUsuarioAprobacion(u.id || u.run, {
      decision,
      verificado: decision === 'Aprobado',
    });
    setSnackbar(
      res.success
        ? `Usuario ${decision.toLowerCase()}.`
        : res.message || 'Error al actualizar aprobación.'
    );
    if (res.success) load(true);
  };

  const handleToggleEstado = async (u) => {
    const nextEstado = u.estadoCuenta === 'Suspendido' ? 'Activo' : 'Suspendido';
    const res = await ventoApi.setUsuarioEstado(u.id || u.run, {
      estadoCuenta: nextEstado,
    });
    setSnackbar(
      res.success
        ? `Cuenta ahora ${nextEstado}.`
        : res.message || 'Error al cambiar estado.'
    );
    if (res.success) load(true);
  };

  const handleSaveRole = async () => {
    if (!roleTarget || savingRole) return;
    setSavingRole(true);
    const res = await ventoApi.setUsuarioEstado(roleTarget.id || roleTarget.run, {
      rol: selectedRole,
    });
    setSavingRole(false);
    setRoleTarget(null);
    setSnackbar(
      res.success
        ? `Rol actualizado a ${getRoleLabel(selectedRole)}.`
        : res.message || 'No se pudo cambiar el rol.'
    );
    if (res.success) load(true);
  };

  const handleDeleteUser = (u) => {
    Alert.alert(
      'Eliminar usuario',
      `¿Eliminar a ${u.nombre} (${u.rut || u.run})? Esta acción es irreversible.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            const res = await ventoApi.deleteUsuario(u.id || u.run);
            setSnackbar(
              res.success
                ? `Usuario ${u.nombre} eliminado.`
                : res.message || 'No se pudo eliminar.'
            );
            if (res.success) load(true);
          },
        },
      ]
    );
  };

  const handleModerar = async (item, payload) => {
    const isService =
      item._tipo === 'servicio' || String(item.tipo || '').toLowerCase() === 'servicio';
    const res = isService
      ? await ventoApi.moderarServicio(item.sku, payload)
      : await ventoApi.moderarProducto(item.sku, payload);

    setSnackbar(
      res.success
        ? res.message || `${item.sku} actualizado.`
        : res.message || 'No se pudo moderar el ítem.'
    );
    if (res.success) load(true);
  };

  const handleConfirmReject = async () => {
    if (!rejectTarget) return;
    await handleModerar(rejectTarget, {
      estadoModeracion: 'Rechazado',
      motivoRechazo: rejectMotivo.trim() || 'Publicación observada por Moderación.',
    });
    setRejectTarget(null);
    setRejectMotivo('');
  };

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Searchbar
          placeholder="Buscar usuario, RUT o publicación..."
          value={busqueda}
          onChangeText={setBusqueda}
          style={styles.search}
        />
        <SegmentedButtons
          value={tab}
          onValueChange={setTab}
          buttons={[
            { value: 'usuarios', label: `Usuarios (${usuarios.length})` },
            { value: 'pendientes', label: `Cola (${pendientes.length})` },
            { value: 'catalogo', label: `Catálogo (${catalogo.length})` },
          ]}
        />
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator animating size="large" color={ventoColors.primary} />
          <Text style={styles.muted}>Cargando datos de gobierno...</Text>
        </View>
      ) : error && tab === 'usuarios' ? (
        <View style={styles.centered}>
          <Text style={styles.errorText}>{error}</Text>
          <AppButton label="Reintentar" icon="refresh" onPress={() => load()} />
        </View>
      ) : tab === 'usuarios' ? (
        <FlatList
          data={filteredUsers}
          keyExtractor={(u, idx) => String(u.id || u.run || idx)}
          refreshing={refreshing}
          onRefresh={() => load(true)}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: insets.bottom + spacing.xl },
          ]}
          ListEmptyComponent={
            <View style={styles.centered}>
              <Text style={styles.muted}>No se encontraron usuarios.</Text>
            </View>
          }
          renderItem={({ item: u }) => {
            const isSelf =
              String(u.run || u.id || '').toUpperCase() ===
              String(user?.run || user?.id || '').toUpperCase();
            return (
              <Card style={styles.card}>
                <Card.Title
                  title={u.nombre}
                  subtitle={`${u.rut || u.run} · ${getRoleLabel(u.rol)}`}
                  right={() => (
                    <Chip
                      compact
                      style={[
                        styles.chip,
                        u.estadoCuenta === 'Suspendido' ? styles.chipDanger : styles.chipOk,
                      ]}
                    >
                      {u.estadoCuenta || 'Activo'}
                    </Chip>
                  )}
                />
                <Card.Content style={styles.body}>
                  <Text variant="bodySmall" style={styles.meta}>
                    {u.correo || 'Sin correo'} · Aprobación: {u.estadoAprobacion || 'NoAplica'}
                  </Text>

                  {u.estadoAprobacion === 'Pendiente' && (
                    <View style={styles.actionsRow}>
                      <AppButton
                        label="Aprobar"
                        onPress={() => handleAprobacion(u, 'Aprobado')}
                        style={styles.flexBtn}
                      />
                      <AppButton
                        label="Rechazar"
                        mode="outlined"
                        onPress={() => handleAprobacion(u, 'Rechazado')}
                        style={styles.flexBtn}
                      />
                    </View>
                  )}

                  {!isSelf && (
                    <>
                      <View style={styles.actionsRow}>
                        <AppButton
                          label="Cambiar rol"
                          mode="outlined"
                          onPress={() => {
                            setRoleTarget(u);
                            setSelectedRole(u.rol || ROLES.COMPRADOR);
                          }}
                          style={styles.flexBtn}
                        />
                        <AppButton
                          label={u.estadoCuenta === 'Suspendido' ? 'Reactivar' : 'Suspender'}
                          mode="outlined"
                          onPress={() => handleToggleEstado(u)}
                          style={styles.flexBtn}
                        />
                      </View>
                      <AppButton
                        label="Eliminar usuario"
                        mode="text"
                        icon="trash-can-outline"
                        onPress={() => handleDeleteUser(u)}
                      />
                    </>
                  )}
                </Card.Content>
              </Card>
            );
          }}
        />
      ) : (
        <FlatList
          data={filteredCatalog}
          keyExtractor={(item, idx) => String(item.sku || idx)}
          refreshing={refreshing}
          onRefresh={() => load(true)}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: insets.bottom + spacing.xl },
          ]}
          ListEmptyComponent={
            <View style={styles.centered}>
              <Text style={styles.muted}>
                {tab === 'pendientes'
                  ? 'No hay publicaciones pendientes de moderación.'
                  : 'No hay publicaciones en el catálogo.'}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <Card style={styles.card}>
              <Card.Title
                title={item.nombre || item.title || item.sku}
                subtitle={`${item.sku} · ${item.categoria || item._tipo}`}
                right={() => (
                  <Chip compact style={styles.chip}>
                    {item.estadoModeracion || 'Pendiente'}
                  </Chip>
                )}
              />
              <Card.Content style={styles.body}>
                <View style={styles.actionsRow}>
                  <AppButton
                    label="Aprobar"
                    onPress={() =>
                      handleModerar(item, { estadoModeracion: 'Aprobado' })
                    }
                    style={styles.flexBtn}
                  />
                  <AppButton
                    label="Rechazar"
                    mode="outlined"
                    onPress={() => {
                      setRejectTarget(item);
                      setRejectMotivo('');
                    }}
                    style={styles.flexBtn}
                  />
                </View>
                <View style={styles.actionsRow}>
                  <AppButton
                    label={item.estadoModeracion === 'Pausado' ? 'Reactivar' : 'Pausar'}
                    mode="outlined"
                    onPress={() =>
                      handleModerar(item, {
                        estadoModeracion:
                          item.estadoModeracion === 'Pausado' ? 'Aprobado' : 'Pausado',
                      })
                    }
                    style={styles.flexBtn}
                  />
                  <AppButton
                    label={item.destacado ? 'Quitar ⭐' : 'Destacar'}
                    mode="outlined"
                    onPress={() =>
                      handleModerar(item, { destacado: !item.destacado })
                    }
                    style={styles.flexBtn}
                  />
                </View>
              </Card.Content>
            </Card>
          )}
        />
      )}

      <Portal>
        <Dialog visible={Boolean(roleTarget)} onDismiss={() => setRoleTarget(null)}>
          <Dialog.Title>Cambiar rol</Dialog.Title>
          <Dialog.Content>
            <RadioButton.Group
              value={selectedRole}
              onValueChange={setSelectedRole}
            >
              {ROLE_OPTIONS.map((r) => (
                <RadioButton.Item key={r} label={getRoleLabel(r)} value={r} />
              ))}
            </RadioButton.Group>
          </Dialog.Content>
          <Dialog.Actions>
            <AppButton label="Cancelar" mode="text" onPress={() => setRoleTarget(null)} />
            <AppButton label="Guardar" loading={savingRole} onPress={handleSaveRole} />
          </Dialog.Actions>
        </Dialog>

        <Dialog visible={Boolean(rejectTarget)} onDismiss={() => setRejectTarget(null)}>
          <Dialog.Title>Rechazar publicación</Dialog.Title>
          <Dialog.Content>
            <TextInput
              label="Motivo del rechazo"
              value={rejectMotivo}
              onChangeText={setRejectMotivo}
              mode="outlined"
              multiline
              maxLength={200}
            />
          </Dialog.Content>
          <Dialog.Actions>
            <AppButton label="Cancelar" mode="text" onPress={() => setRejectTarget(null)} />
            <AppButton label="Confirmar rechazo" onPress={handleConfirmReject} />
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
  header: {
    padding: spacing.lg,
    paddingBottom: spacing.sm,
    gap: spacing.sm,
  },
  search: {
    backgroundColor: ventoColors.surface,
    borderRadius: 8,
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
  chip: {
    marginRight: spacing.md,
    backgroundColor: ventoColors.surfaceVariant,
  },
  chipOk: {
    backgroundColor: '#dcfce7',
  },
  chipDanger: {
    backgroundColor: '#fee2e2',
  },
  body: {
    gap: spacing.sm,
  },
  meta: {
    color: ventoColors.textMuted,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  flexBtn: {
    flex: 1,
  },
});
