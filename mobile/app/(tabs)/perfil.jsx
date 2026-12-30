import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActivityIndicator, Avatar, Card, Divider, Text } from 'react-native-paper';
import AppButton from '../../src/components/atoms/AppButton';
import { useAuth } from '../../src/context/AuthContext';
import { useCart } from '../../src/context/CartContext';
import { API_BASE_URL, ventoApi } from '../../src/services/api';
import { spacing, ventoColors } from '../../src/theme';
import { resetToLogin } from '../../src/utils/navigation';
import { getRoleLabel, ROLES } from '../../src/utils/roles';
import { formatCurrency, getInitials } from '../../src/utils/validators';

export default function PerfilScreen() {
  const { user, isAuthenticated, loading, logout } = useAuth();
  const { wishlist, orders, quotes, addresses } = useCart();
  const insets = useSafeAreaInsets();
  const [loggingOut, setLoggingOut] = useState(false);
  const [apiStatus, setApiStatus] = useState('Verificando...');

  useEffect(() => {
    ventoApi.health().then((res) => {
      if (res.success && res.data) {
        setApiStatus(res.data.databaseConnected ? 'Conectado' : 'API activa');
      } else {
        setApiStatus('Sin conexión');
      }
    });
  }, []);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      resetToLogin();
      await logout();
    } finally {
      setLoggingOut(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.emptyContainer}>
        <ActivityIndicator animating size="large" color={ventoColors.primary} />
        <Text variant="bodyMedium" style={styles.emptyText}>
          Verificando sesión...
        </Text>
      </View>
    );
  }

  if (!isAuthenticated) {
    return (
      <View style={[styles.emptyContainer, { paddingBottom: insets.bottom + spacing.xl }]}>
        <Avatar.Icon size={72} icon="account-outline" style={styles.avatar} />
        <Text variant="titleLarge" style={styles.emptyTitle}>
          Tu cuenta Vento
        </Text>
        <Text variant="bodyMedium" style={styles.emptyText}>
          Inicia sesión o regístrate para ver tus datos, cambiar tu contraseña y gestionar tus pedidos.
        </Text>
        <View style={styles.guestButtons}>
          <AppButton
            label={`Lista de deseos (${wishlist.length})`}
            mode="outlined"
            icon="heart-outline"
            onPress={() => router.push('/favoritos')}
          />
          <AppButton
            label="Contacto y soporte"
            mode="outlined"
            icon="help-circle-outline"
            onPress={() => router.push('/contacto')}
          />
          <AppButton
            label="Iniciar sesión"
            icon="login"
            onPress={() => router.push('/login')}
          />
          <AppButton
            label="Crear cuenta"
            mode="outlined"
            icon="account-plus-outline"
            onPress={() => router.push('/register')}
          />
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={[
        styles.container,
        { paddingBottom: insets.bottom + spacing.lg },
      ]}
    >
      <Card style={styles.card}>
        <Card.Content style={styles.profileHeader}>
          <Avatar.Text
            size={64}
            label={getInitials(user?.nombre)}
            style={styles.avatar}
          />
          <View style={styles.profileInfo}>
            <Text variant="titleLarge" style={styles.name}>
              {user?.nombre}
            </Text>
            <Text variant="bodyMedium" style={styles.role}>
              {getRoleLabel(user?.rol)}
            </Text>
          </View>
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Title title="Datos de la cuenta" />
        <Card.Content style={styles.details}>
          <View style={styles.row}>
            <Text style={styles.label}>RUT</Text>
            <Text style={styles.value}>{user?.rut || '—'}</Text>
          </View>
          <Divider />
          <View style={styles.row}>
            <Text style={styles.label}>Correo</Text>
            <Text style={styles.value}>{user?.correo || '—'}</Text>
          </View>
          <Divider />
          <View style={styles.row}>
            <Text style={styles.label}>Estado</Text>
            <Text style={styles.value}>{user?.estadoCuenta || 'Activo'}</Text>
          </View>
        </Card.Content>
      </Card>

      <AppButton
        label={`Lista de deseos (${wishlist.length})`}
        mode="outlined"
        icon="heart-outline"
        onPress={() => router.push('/favoritos')}
      />

      <AppButton
        label={`Mis pedidos (${orders.length})`}
        mode="outlined"
        icon="package-variant"
        onPress={() => router.push('/pedidos')}
      />

      <AppButton
        label={`Mis cotizaciones (${quotes.length})`}
        mode="outlined"
        icon="file-document-outline"
        onPress={() => router.push('/cotizaciones')}
      />

      <AppButton
        label={`Libreta de direcciones (${addresses.length})`}
        mode="outlined"
        icon="map-marker-outline"
        onPress={() => router.push('/direcciones')}
      />

      {user?.rol && user.rol !== ROLES.COMPRADOR && (
        <AppButton
          label="Panel de gestión"
          icon="view-dashboard-outline"
          onPress={() => router.push('/panel-rol')}
        />
      )}

      <AppButton
        label="Contacto y soporte"
        mode="outlined"
        icon="help-circle-outline"
        onPress={() => router.push('/contacto')}
      />

      {orders.length > 0 && (
        <Card style={styles.card}>
          <Card.Title title={`Últimos pedidos (${orders.length})`} />
          <Card.Content style={styles.details}>
            {orders.slice(0, 3).map((ord) => (
              <View key={ord.id} style={styles.row}>
                <Text style={styles.label}>
                  {ord.id} · {ord.fecha}
                </Text>
                <Text style={styles.value}>{formatCurrency(ord.total)}</Text>
              </View>
            ))}
          </Card.Content>
        </Card>
      )}

      <AppButton
        label="Cambiar contraseña"
        mode="outlined"
        icon="lock-reset"
        onPress={() => router.push('/cambiar-password')}
      />

      <AppButton
        label="Cerrar sesión"
        mode="outlined"
        icon="logout"
        onPress={handleLogout}
        loading={loggingOut}
      />

      <Text variant="labelSmall" style={styles.apiFoot}>
        Estado servidor: {apiStatus} · {API_BASE_URL || 'local'}
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  emptyTitle: {
    fontWeight: '800',
    color: ventoColors.text,
  },
  emptyText: {
    color: ventoColors.textMuted,
    textAlign: 'center',
    lineHeight: 20,
  },
  guestButtons: {
    width: '100%',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  card: {
    backgroundColor: ventoColors.surface,
    borderRadius: 12,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  avatar: {
    backgroundColor: ventoColors.primary,
  },
  profileInfo: {
    flex: 1,
    gap: spacing.xs,
  },
  name: {
    fontWeight: '700',
    color: ventoColors.text,
  },
  role: {
    color: ventoColors.secondary,
    fontWeight: '600',
  },
  details: {
    gap: spacing.md,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
  },
  label: {
    color: ventoColors.textMuted,
    fontWeight: '600',
  },
  value: {
    color: ventoColors.text,
    flexShrink: 1,
    textAlign: 'right',
  },
  apiFoot: {
    color: ventoColors.textMuted,
    textAlign: 'center',
    paddingTop: spacing.xs,
  },
});
