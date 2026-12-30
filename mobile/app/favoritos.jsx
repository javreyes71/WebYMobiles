import { FlatList, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text } from 'react-native-paper';
import AppButton from '../src/components/atoms/AppButton';
import CatalogCard from '../src/components/molecules/CatalogCard';
import { useCart } from '../src/context/CartContext';
import { spacing, ventoColors } from '../src/theme';

export default function FavoritosScreen() {
  const { wishlist } = useCart();
  const insets = useSafeAreaInsets();

  if (wishlist.length === 0) {
    return (
      <View style={[styles.emptyWrap, { paddingBottom: insets.bottom + spacing.xl }]}>
        <MaterialCommunityIcons
          name="heart-outline"
          size={64}
          color={ventoColors.textMuted}
        />
        <Text variant="titleLarge" style={styles.emptyTitle}>
          Tu lista de deseos está vacía
        </Text>
        <Text variant="bodyMedium" style={styles.emptyText}>
          Toca el ícono de corazón en cualquier producto o servicio para guardarlo aquí.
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
      data={wishlist}
      keyExtractor={(entry) => entry.key}
      contentContainerStyle={[
        styles.list,
        { paddingBottom: insets.bottom + spacing.xl },
      ]}
      renderItem={({ item: entry }) => (
        <CatalogCard
          item={entry.item}
          type={entry.type}
          onPress={() =>
            router.push({
              pathname: '/detalle',
              params: {
                type: entry.type,
                payload: JSON.stringify(entry.item),
              },
            })
          }
        />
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
    lineHeight: 20,
  },
});
