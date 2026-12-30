import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Appbar, Text } from 'react-native-paper';
import AppButton from '../../src/components/atoms/AppButton';
import CatalogCard from '../../src/components/molecules/CatalogCard';
import { useAuth } from '../../src/context/AuthContext';
import { useCart } from '../../src/context/CartContext';
import {
  HOME_PRODUCT_CATEGORIES,
  HOME_SERVICE_CATEGORIES,
} from '../../src/data/categories';
import { ventoApi } from '../../src/services/api';
import { spacing, ventoColors } from '../../src/theme';

// Selecciona 1 ítem distinto por categoría para que Destacados sea balanceado
const pickBalancedByCategory = (items, limit = 10) => {
  const seenCats = new Set();
  const picked = [];
  const rest = [];

  for (const item of items) {
    const cat = String(item?.categoria || item?.categoriaNombre || 'Otros').trim().toLowerCase();
    if (!seenCats.has(cat)) {
      seenCats.add(cat);
      picked.push(item);
    } else {
      rest.push(item);
    }
    if (picked.length >= limit) break;
  }

  for (const item of rest) {
    if (picked.length >= limit) break;
    picked.push(item);
  }
  return picked;
};

export default function HomeScreen() {
  const { user, isAuthenticated } = useAuth();
  const { wishlist } = useCart();
  const insets = useSafeAreaInsets();

  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [featuredServices, setFeaturedServices] = useState([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const loadHomeData = useCallback(async () => {
    setLoadingCatalog(true);
    try {
      const [prodRes, servRes] = await Promise.all([
        ventoApi.getProductos(),
        ventoApi.getServicios(),
      ]);

      if (prodRes.success && Array.isArray(prodRes.data)) {
        // Prioriza ítems con imagen externa real y reparte 1 por cada categoría
        const withImageFirst = [
          ...prodRes.data.filter((p) => typeof p.image === 'string' && p.image.startsWith('http')),
          ...prodRes.data.filter((p) => !(typeof p.image === 'string' && p.image.startsWith('http'))),
        ];
        setFeaturedProducts(pickBalancedByCategory(withImageFirst, 10));
      }
      if (servRes.success && Array.isArray(servRes.data)) {
        const servicesWithImageFirst = [
          ...servRes.data.filter((s) => typeof s.image === 'string' && s.image.startsWith('http')),
          ...servRes.data.filter((s) => !(typeof s.image === 'string' && s.image.startsWith('http'))),
        ];
        setFeaturedServices(pickBalancedByCategory(servicesWithImageFirst, 7));
      }
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    loadHomeData();
  }, [loadHomeData]);

  const openDetail = (item, type) => {
    router.push({
      pathname: '/detalle',
      params: {
        type,
        payload: JSON.stringify(item),
      },
    });
  };

  return (
    <View style={styles.screen}>
      <Appbar.Header style={styles.appbar} dark>
        <View style={styles.brandRow}>
          <View style={styles.brandLogoWrap}>
            <Image
              source={require('../../assets/vento-logo.png')}
              style={styles.brandLogo}
              resizeMode="contain"
            />
          </View>
          <Text variant="titleLarge" style={styles.brandTitle}>
            Vento
          </Text>
        </View>
        <Appbar.Action
          icon={wishlist.length > 0 ? 'heart' : 'heart-outline'}
          color={wishlist.length > 0 ? '#f87171' : ventoColors.white}
          onPress={() => router.push('/favoritos')}
          accessibilityLabel="Lista de deseos"
        />
        <Appbar.Action
          icon="magnify"
          color={ventoColors.white}
          onPress={() => router.push('/(tabs)/tienda')}
          accessibilityLabel="Buscar en tienda"
        />
        <Appbar.Action
          icon={isAuthenticated ? 'account-check-outline' : 'login'}
          color={ventoColors.white}
          onPress={() =>
            router.push(isAuthenticated ? '/(tabs)/perfil' : '/login')
          }
          accessibilityLabel={isAuthenticated ? 'Mi perfil' : 'Iniciar sesión'}
        />
      </Appbar.Header>

      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingBottom: insets.bottom + spacing.xl },
        ]}
      >
        <ImageBackground
          source={require('../../assets/inicio/hero_banner.png')}
          style={styles.heroBanner}
          imageStyle={styles.heroImage}
          resizeMode="cover"
        >
          <View style={styles.heroOverlay}>
            <Text variant="headlineSmall" style={styles.heroTitle}>
              {isAuthenticated
                ? `Hola, ${user?.nombre?.split(' ')[0] || 'Vento'}`
                : 'Descubre Vento Marketplace'}
            </Text>
            <Text variant="bodyMedium" style={styles.heroSubtitle}>
              Productos físicos y servicios profesionales en un solo lugar.
            </Text>
            <View style={styles.heroActions}>
              <AppButton
                label="Explorar Tienda"
                icon="storefront-outline"
                onPress={() => router.push('/(tabs)/tienda')}
                style={styles.heroBtn}
              />
              <AppButton
                label="Servicios"
                mode="outlined"
                icon="tools"
                onPress={() => router.push('/(tabs)/servicios')}
                style={styles.heroBtnOutline}
              />
            </View>
          </View>
        </ImageBackground>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text variant="titleMedium" style={styles.sectionTitle}>
              Categorías de productos ({HOME_PRODUCT_CATEGORIES.length})
            </Text>
            <Pressable onPress={() => router.push('/(tabs)/tienda')}>
              <Text variant="labelLarge" style={styles.seeAll}>
                Ver todas
              </Text>
            </Pressable>
          </View>

          <View style={styles.categoryGrid}>
            {HOME_PRODUCT_CATEGORIES.map((cat) => (
              <Pressable
                key={cat.id}
                style={({ pressed }) => [
                  styles.categoryTile,
                  pressed && styles.pressed,
                ]}
                onPress={() =>
                  router.push({
                    pathname: '/(tabs)/tienda',
                    params: { categoria: cat.nombre },
                  })
                }
              >
                <View style={[styles.iconCircle, { backgroundColor: `${cat.color}18` }]}>
                  <MaterialCommunityIcons
                    name={cat.icon}
                    size={22}
                    color={cat.color}
                  />
                </View>
                <Text
                  variant="labelSmall"
                  style={styles.categoryTileLabel}
                  numberOfLines={2}
                >
                  {cat.nombre}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text variant="titleMedium" style={styles.sectionTitle}>
              Categorías de servicios ({HOME_SERVICE_CATEGORIES.length})
            </Text>
            <Pressable onPress={() => router.push('/(tabs)/servicios')}>
              <Text variant="labelLarge" style={styles.seeAll}>
                Ver todos
              </Text>
            </Pressable>
          </View>

          <View style={styles.categoryGrid}>
            {HOME_SERVICE_CATEGORIES.map((cat) => (
              <Pressable
                key={cat.id}
                style={({ pressed }) => [
                  styles.categoryTile,
                  pressed && styles.pressed,
                ]}
                onPress={() =>
                  router.push({
                    pathname: '/(tabs)/servicios',
                    params: { categoria: cat.nombre },
                  })
                }
              >
                <View style={[styles.iconCircle, { backgroundColor: `${cat.color}18` }]}>
                  <MaterialCommunityIcons
                    name={cat.icon}
                    size={22}
                    color={cat.color}
                  />
                </View>
                <Text
                  variant="labelSmall"
                  style={styles.categoryTileLabel}
                  numberOfLines={2}
                >
                  {cat.shortLabel || cat.nombre}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text variant="titleMedium" style={styles.sectionTitle}>
              Productos destacados
            </Text>
            <Pressable onPress={() => router.push('/(tabs)/tienda')}>
              <Text variant="labelLarge" style={styles.seeAll}>
                Ver tienda
              </Text>
            </Pressable>
          </View>

          {loadingCatalog ? (
            <ActivityIndicator
              animating
              size="small"
              color={ventoColors.primary}
              style={styles.loader}
            />
          ) : featuredProducts.length > 0 ? (
            <View style={styles.grid}>
              {featuredProducts.map((item, idx) => (
                <CatalogCard
                  key={String(item.sku || item.id || idx)}
                  item={item}
                  type="producto"
                  compact
                  style={styles.gridItem}
                  onPress={() => openDetail(item, 'producto')}
                />
              ))}
            </View>
          ) : (
            <Text variant="bodySmall" style={styles.muted}>
              Aún no hay productos disponibles.
            </Text>
          )}
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text variant="titleMedium" style={styles.sectionTitle}>
              Servicios destacados
            </Text>
            <Pressable onPress={() => router.push('/(tabs)/servicios')}>
              <Text variant="labelLarge" style={styles.seeAll}>
                Ver servicios
              </Text>
            </Pressable>
          </View>

          {loadingCatalog ? (
            <ActivityIndicator
              animating
              size="small"
              color={ventoColors.secondary}
              style={styles.loader}
            />
          ) : featuredServices.length > 0 ? (
            <View style={styles.grid}>
              {featuredServices.map((item, idx) => (
                <CatalogCard
                  key={String(item.sku || item.codigo || item.id || idx)}
                  item={item}
                  type="servicio"
                  compact
                  style={styles.gridItem}
                  onPress={() => openDetail(item, 'servicio')}
                />
              ))}
            </View>
          ) : (
            <Text variant="bodySmall" style={styles.muted}>
              Aún no hay servicios disponibles.
            </Text>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: ventoColors.background,
  },
  appbar: {
    backgroundColor: ventoColors.primary,
    paddingHorizontal: spacing.xs,
  },
  brandRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingLeft: spacing.xs,
  },
  brandLogoWrap: {
    backgroundColor: ventoColors.white,
    borderRadius: 8,
    padding: 3,
  },
  brandLogo: {
    width: 26,
    height: 26,
  },
  brandTitle: {
    color: ventoColors.white,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  container: {
    gap: spacing.xl,
  },
  heroBanner: {
    width: '100%',
    minHeight: 210,
    justifyContent: 'flex-end',
  },
  heroImage: {
    opacity: 0.92,
  },
  heroOverlay: {
    backgroundColor: 'rgba(17, 24, 39, 0.72)',
    padding: spacing.lg,
    gap: spacing.sm,
  },
  heroTitle: {
    color: ventoColors.white,
    fontWeight: '800',
  },
  heroSubtitle: {
    color: '#e5e7eb',
    lineHeight: 20,
  },
  heroActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  heroBtn: {
    flex: 1,
  },
  heroBtnOutline: {
    flex: 1,
    backgroundColor: ventoColors.white,
  },
  section: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  sectionTitle: {
    color: ventoColors.text,
    fontWeight: '800',
    flexShrink: 1,
  },
  seeAll: {
    color: ventoColors.secondary,
    fontWeight: '700',
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  categoryTile: {
    width: '48.5%',
    backgroundColor: ventoColors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: ventoColors.border,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  pressed: {
    opacity: 0.85,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryTileLabel: {
    flex: 1,
    color: ventoColors.text,
    fontWeight: '700',
    lineHeight: 15,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  gridItem: {
    width: '48.5%',
  },
  loader: {
    paddingVertical: spacing.lg,
  },
  muted: {
    color: ventoColors.textMuted,
  },
});
