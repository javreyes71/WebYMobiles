import { FlatList, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Card, Chip, Divider, Text } from 'react-native-paper';
import AppButton from '../src/components/atoms/AppButton';
import { useCart } from '../src/context/CartContext';
import { spacing, ventoColors } from '../src/theme';
import { formatCurrency } from '../src/utils/validators';

const STEPS = ['En Preparación', 'Despachado', 'En reparto', 'Entregado'];

function OrderStepper({ status }) {
  const normalized =
    status === 'Confirmado'
      ? 'En Preparación'
      : status === 'Enviado'
        ? 'Despachado'
        : status;
  const activeIdx = Math.max(0, STEPS.indexOf(normalized));
  return (
    <View style={styles.stepper}>
      {STEPS.map((step, idx) => {
        const done = idx <= activeIdx;
        return (
          <View key={step} style={styles.stepItem}>
            <View style={[styles.stepDot, done && styles.stepDotDone]}>
              <MaterialCommunityIcons
                name={done ? 'check' : 'clock-outline'}
                size={12}
                color={done ? ventoColors.white : ventoColors.textMuted}
              />
            </View>
            <Text style={[styles.stepLabel, done && styles.stepLabelDone]}>
              {step}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export default function PedidosScreen() {
  const { orders } = useCart();
  const insets = useSafeAreaInsets();

  if (orders.length === 0) {
    return (
      <View style={[styles.emptyWrap, { paddingBottom: insets.bottom + spacing.xl }]}>
        <MaterialCommunityIcons
          name="package-variant"
          size={64}
          color={ventoColors.textMuted}
        />
        <Text variant="titleLarge" style={styles.emptyTitle}>
          Aún no tienes pedidos
        </Text>
        <Text variant="bodyMedium" style={styles.emptyText}>
          Cuando confirmes una compra en el checkout, podrás seguir el estado aquí.
        </Text>
        <AppButton
          label="Explorar Tienda"
          icon="storefront-outline"
          onPress={() => router.push('/(tabs)/tienda')}
        />
      </View>
    );
  }

  return (
    <FlatList
      data={orders}
      keyExtractor={(ord) => ord.id}
      contentContainerStyle={[
        styles.list,
        { paddingBottom: insets.bottom + spacing.xl },
      ]}
      renderItem={({ item: ord }) => (
        <Card style={styles.card}>
          <Card.Title
            title={`Orden ${ord.id}`}
            subtitle={`${ord.fecha} · ${ord.paymentMethod}${ord.cardLast4 ? ` •••• ${ord.cardLast4}` : ''}`}
            right={() => (
              <Chip compact style={styles.statusChip} textStyle={styles.statusText}>
                {ord.estado}
              </Chip>
            )}
          />
          <Card.Content style={styles.content}>
            <OrderStepper status={ord.estado} />
            <Divider />
            {ord.items.map((it, idx) => (
              <View key={`${ord.id}-${it.sku}-${idx}`} style={styles.row}>
                <Text variant="bodySmall" style={styles.itemName} numberOfLines={1}>
                  {it.quantity}× {it.nombre}
                </Text>
                <Text variant="bodySmall" style={styles.itemPrice}>
                  {formatCurrency(it.precio * it.quantity)}
                </Text>
              </View>
            ))}
            <Divider />
            <View style={styles.row}>
              <Text style={styles.label}>Despacho</Text>
              <Text style={styles.value} numberOfLines={1}>
                {ord.address}, {ord.comuna}
              </Text>
            </View>
            <View style={styles.row}>
              <Text variant="titleSmall" style={styles.totalLabel}>
                Total pagado
              </Text>
              <Text variant="titleMedium" style={styles.totalValue}>
                {formatCurrency(ord.total)}
              </Text>
            </View>
          </Card.Content>
        </Card>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
    gap: spacing.md,
    backgroundColor: ventoColors.background,
  },
  emptyTitle: {
    fontWeight: '800',
    color: ventoColors.text,
  },
  emptyText: {
    color: ventoColors.textMuted,
    textAlign: 'center',
  },
  card: {
    backgroundColor: ventoColors.surface,
    borderRadius: 12,
  },
  statusChip: {
    marginRight: spacing.md,
    backgroundColor: '#dcfce7',
  },
  statusText: {
    color: ventoColors.successDark,
    fontSize: 11,
    fontWeight: '700',
  },
  content: {
    gap: spacing.sm,
  },
  stepper: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
  stepItem: {
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  stepDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: ventoColors.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotDone: {
    backgroundColor: ventoColors.success,
  },
  stepLabel: {
    fontSize: 10,
    color: ventoColors.textMuted,
    textAlign: 'center',
  },
  stepLabelDone: {
    color: ventoColors.text,
    fontWeight: '700',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  itemName: {
    flex: 1,
    color: ventoColors.text,
  },
  itemPrice: {
    color: ventoColors.text,
    fontWeight: '600',
  },
  label: {
    color: ventoColors.textMuted,
    fontSize: 12,
  },
  value: {
    color: ventoColors.text,
    fontSize: 12,
    flexShrink: 1,
    textAlign: 'right',
  },
  totalLabel: {
    color: ventoColors.text,
    fontWeight: '800',
  },
  totalValue: {
    color: ventoColors.primary,
    fontWeight: '800',
  },
});
