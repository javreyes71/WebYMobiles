import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActivityIndicator, Card, Chip, Text } from 'react-native-paper';
import AppButton from '../src/components/atoms/AppButton';
import { useAuth } from '../src/context/AuthContext';
import { ventoApi } from '../src/services/api';
import { spacing, ventoColors } from '../src/theme';
import { getRoleLabel, ROLES } from '../src/utils/roles';

export default function PanelRolScreen() {
  const { user, isAuthenticated } = useAuth();
  const insets = useSafeAreaInsets();
  const isAdmin = user?.rol === ROLES.ADMIN;
  const canProducts = isAdmin || user?.rol === ROLES.VENDEDOR_PRODUCTO;
  const canServices = isAdmin || user?.rol === ROLES.PROVEEDOR_SERVICIO;
  const allowed = isAuthenticated && (canProducts || canServices);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    productos: 0,
    servicios: 0,
    stockCritico: 0,
    pendientes: 0,
    usuarios: 0,
    cupones: 0,
    tickets: 0,
  });

  const loadStats = useCallback(
    async (isRefresh = false) => {
      if (!allowed) return;
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const [prodRes, servRes, pendRes, usersRes, cupRes, tickRes] = await Promise.all([
        canProducts ? ventoApi.getMisProductos() : Promise.resolve(null),
        canServices ? ventoApi.getMisServicios() : Promise.resolve(null),
        isAdmin ? ventoApi.getCatalogoPendientes() : Promise.resolve(null),
        isAdmin ? ventoApi.getUsuarios() : Promise.resolve(null),
        isAdmin ? ventoApi.getCupones(true) : Promise.resolve(null),
        isAdmin ? ventoApi.getTicketsAdmin() : Promise.resolve(null),
      ]);

      const prods =
        prodRes?.success && Array.isArray(prodRes.data) ? prodRes.data : [];
      const servs =
        servRes?.success && Array.isArray(servRes.data) ? servRes.data : [];
      const pendCount = pendRes?.success && pendRes.data
        ? (pendRes.data.productos?.length || 0) + (pendRes.data.servicios?.length || 0)
        : 0;

      setStats({
        productos: prods.length,
        servicios: servs.length,
        stockCritico: prods.filter((p) => Number(p.stock ?? 0) <= 3).length,
        pendientes: pendCount,
        usuarios:
          usersRes?.success && Array.isArray(usersRes.data)
            ? usersRes.data.length
            : 0,
        cupones:
          cupRes?.success && Array.isArray(cupRes.data)
            ? cupRes.data.length
            : 0,
        tickets:
          tickRes?.success && Array.isArray(tickRes.data)
            ? tickRes.data.length
            : 0,
      });

      setLoading(false);
      setRefreshing(false);
    },
    [allowed, canProducts, canServices, isAdmin]
  );

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  if (!allowed) {
    return (
      <View style={styles.emptyWrap}>
        <Text variant="titleMedium" style={styles.title}>
          Acceso restringido por rol
        </Text>
        <Text variant="bodyMedium" style={styles.muted}>
          Este panel está disponible para cuentas de Vendedor, Proveedor de Servicios o Administrador.
        </Text>
        <AppButton label="Volver" mode="outlined" onPress={() => router.back()} />
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={[
        styles.container,
        { paddingBottom: insets.bottom + spacing.xxl },
      ]}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => loadStats(true)} />
      }
    >
      <Card style={styles.card}>
        <Card.Title
          title={user?.nombreTienda || user?.nombre}
          subtitle={getRoleLabel(user?.rol)}
          right={() => (
            <Chip
              compact
              style={[
                styles.roleChip,
                user?.estadoAprobacion === 'Pendiente' && styles.chipWarn,
                user?.estadoAprobacion === 'Rechazado' && styles.chipDanger,
              ]}
              textStyle={styles.roleChipText}
            >
              {user?.estadoAprobacion || 'Aprobado'}
            </Chip>
          )}
        />
        {user?.estadoAprobacion === 'Pendiente' && (
          <Card.Content>
            <Text variant="bodySmall" style={styles.warnText}>
              Tu cuenta comercial está en revisión. El Administrador debe aprobarla antes de publicar.
            </Text>
          </Card.Content>
        )}
      </Card>

      {loading ? (
        <ActivityIndicator animating size="small" color={ventoColors.primary} />
      ) : (
        <View style={styles.kpiGrid}>
          {canProducts && (
            <Card style={styles.kpiCard}>
              <Card.Content style={styles.kpiContent}>
                <Text variant="labelSmall" style={styles.kpiLabel}>
                  Mis productos
                </Text>
                <Text variant="headlineSmall" style={styles.kpiValue}>
                  {stats.productos}
                </Text>
              </Card.Content>
            </Card>
          )}

          {canServices && (
            <Card style={styles.kpiCard}>
              <Card.Content style={styles.kpiContent}>
                <Text variant="labelSmall" style={styles.kpiLabel}>
                  Mis servicios
                </Text>
                <Text variant="headlineSmall" style={styles.kpiValue}>
                  {stats.servicios}
                </Text>
              </Card.Content>
            </Card>
          )}

          {canProducts && (
            <Card style={styles.kpiCard}>
              <Card.Content style={styles.kpiContent}>
                <Text variant="labelSmall" style={styles.kpiLabel}>
                  Stock crítico (≤3)
                </Text>
                <Text
                  variant="headlineSmall"
                  style={[styles.kpiValue, { color: ventoColors.warning }]}
                >
                  {stats.stockCritico}
                </Text>
              </Card.Content>
            </Card>
          )}

          {isAdmin && (
            <>
              <Card style={styles.kpiCard}>
                <Card.Content style={styles.kpiContent}>
                  <Text variant="labelSmall" style={styles.kpiLabel}>
                    Pendientes mod.
                  </Text>
                  <Text
                    variant="headlineSmall"
                    style={[styles.kpiValue, { color: ventoColors.secondary }]}
                  >
                    {stats.pendientes}
                  </Text>
                </Card.Content>
              </Card>

              <Card style={styles.kpiCard}>
                <Card.Content style={styles.kpiContent}>
                  <Text variant="labelSmall" style={styles.kpiLabel}>
                    Usuarios
                  </Text>
                  <Text variant="headlineSmall" style={styles.kpiValue}>
                    {stats.usuarios}
                  </Text>
                </Card.Content>
              </Card>

              <Card style={styles.kpiCard}>
                <Card.Content style={styles.kpiContent}>
                  <Text variant="labelSmall" style={styles.kpiLabel}>
                    Cupones / Tickets
                  </Text>
                  <Text variant="headlineSmall" style={styles.kpiValue}>
                    {stats.cupones} / {stats.tickets}
                  </Text>
                </Card.Content>
              </Card>
            </>
          )}
        </View>
      )}

      <Card style={styles.card}>
        <Card.Title title="Herramientas de gestión (API real)" />
        <Card.Content style={styles.summary}>
          {canProducts && (
            <AppButton
              label="Gestionar productos (CRUD)"
              icon="package-variant-closed"
              onPress={() => router.push('/admin-productos')}
            />
          )}
          {canServices && (
            <AppButton
              label="Gestionar servicios (CRUD)"
              icon="tools"
              onPress={() => router.push('/admin-servicios')}
            />
          )}
          {isAdmin && (
            <>
              <AppButton
                label="Usuarios y moderación"
                icon="account-cog-outline"
                mode="outlined"
                onPress={() => router.push('/admin-usuarios')}
              />
              <AppButton
                label="Gestionar cupones (CRUD)"
                icon="ticket-percent-outline"
                mode="outlined"
                onPress={() => router.push('/admin-cupones')}
              />
              <AppButton
                label="Tickets de soporte"
                icon="lifebuoy"
                mode="outlined"
                onPress={() => router.push('/admin-tickets')}
              />
            </>
          )}
        </Card.Content>
      </Card>

      <AppButton
        label="Ver catálogo de productos"
        mode="outlined"
        icon="storefront-outline"
        onPress={() => router.push('/(tabs)/tienda')}
      />
      <AppButton
        label="Ver directorio de servicios"
        mode="outlined"
        icon="tools"
        onPress={() => router.push('/(tabs)/servicios')}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  emptyWrap: {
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
  card: {
    backgroundColor: ventoColors.surface,
    borderRadius: 12,
  },
  roleChip: {
    marginRight: spacing.md,
    backgroundColor: '#dcfce7',
  },
  chipWarn: {
    backgroundColor: '#fef3c7',
  },
  chipDanger: {
    backgroundColor: '#fee2e2',
  },
  roleChipText: {
    color: ventoColors.text,
    fontSize: 11,
    fontWeight: '700',
  },
  warnText: {
    color: ventoColors.warning,
    fontWeight: '600',
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  kpiCard: {
    width: '47.5%',
    backgroundColor: ventoColors.surface,
    borderRadius: 12,
  },
  kpiContent: {
    gap: 4,
  },
  kpiLabel: {
    color: ventoColors.textMuted,
    fontWeight: '600',
  },
  kpiValue: {
    color: ventoColors.primary,
    fontWeight: '800',
  },
  summary: {
    gap: spacing.sm,
  },
});
