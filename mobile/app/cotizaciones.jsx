import { FlatList, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Card, Chip, Divider, Text } from 'react-native-paper';
import AppButton from '../src/components/atoms/AppButton';
import { useCart } from '../src/context/CartContext';
import { spacing, ventoColors } from '../src/theme';
import { formatCurrency } from '../src/utils/validators';

export default function CotizacionesScreen() {
  const { quotes } = useCart();
  const insets = useSafeAreaInsets();

  if (quotes.length === 0) {
    return (
      <View style={[styles.emptyWrap, { paddingBottom: insets.bottom + spacing.xl }]}>
        <MaterialCommunityIcons
          name="file-document-outline"
          size={64}
          color={ventoColors.textMuted}
        />
        <Text variant="titleLarge" style={styles.emptyTitle}>
          Sin cotizaciones todavía
        </Text>
        <Text variant="bodyMedium" style={styles.emptyText}>
          Explora los servicios profesionales y solicita tu primera cotización personalizada.
        </Text>
        <AppButton
          label="Ver Servicios"
          icon="tools"
          onPress={() => router.push('/(tabs)/servicios')}
        />
      </View>
    );
  }

  return (
    <FlatList
      data={quotes}
      keyExtractor={(q) => q.id}
      contentContainerStyle={[
        styles.list,
        { paddingBottom: insets.bottom + spacing.xl },
      ]}
      renderItem={({ item: q }) => (
        <Card style={styles.card}>
          <Card.Title
            title={q.serviceName}
            subtitle={`${q.id} · Solicitada el ${q.creadaEl}`}
            right={() => (
              <Chip compact style={styles.chip} textStyle={styles.chipText}>
                {q.estado}
              </Chip>
            )}
          />
          <Card.Content style={styles.content}>
            <Text variant="bodyMedium" style={styles.detail}>
              {q.detalle}
            </Text>
            <Divider />
            <View style={styles.row}>
              <Text style={styles.label}>Fecha estimada</Text>
              <Text style={styles.value}>{q.fecha || 'Por coordinar'}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Comuna</Text>
              <Text style={styles.value}>{q.comuna}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Tarifa referencial</Text>
              <Text style={styles.price}>
                {q.precioRef > 0 ? `Desde ${formatCurrency(q.precioRef)}` : 'A convenir'}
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
  chip: {
    marginRight: spacing.md,
    backgroundColor: '#fef3c7',
  },
  chipText: {
    color: ventoColors.warning,
    fontSize: 11,
    fontWeight: '700',
  },
  content: {
    gap: spacing.sm,
  },
  detail: {
    color: ventoColors.text,
    lineHeight: 20,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    color: ventoColors.textMuted,
    fontSize: 12,
  },
  value: {
    color: ventoColors.text,
    fontWeight: '600',
  },
  price: {
    color: ventoColors.secondary,
    fontWeight: '700',
  },
});
