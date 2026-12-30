import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Chip, Searchbar, Text } from 'react-native-paper';
import AppButton from '../../src/components/atoms/AppButton';
import CatalogCard from '../../src/components/molecules/CatalogCard';
import { PRODUCT_CATEGORIES } from '../../src/data/categories';
import { ventoApi } from '../../src/services/api';
import { spacing, ventoColors } from '../../src/theme';

export default function TiendaScreen() {
  const params = useLocalSearchParams();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const numColumns = width > 600 ? 2 : 1;

  const [selectedCategory, setSelectedCategory] = useState(
    typeof params.categoria === 'string' && params.categoria ? params.categoria : 'Todos'
  );
  const [sortBy, setSortBy] = useState('relevancia'); // relevancia | precio_asc | precio_desc
  const [onlyOffers, setOnlyOffers] = useState(false);
  const [onlyFreeShip, setOnlyFreeShip] = useState(false);
  const [productos, setProductos] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [searchError, setSearchError] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (typeof params.categoria === 'string' && params.categoria) {
      setSelectedCategory(params.categoria);
    }
  }, [params.categoria]);

  const loadProductos = useCallback(
    async (query = '', category = 'Todos', isRefresh = false) => {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError('');

      try {
        const res = await ventoApi.getProductos({
          busqueda: query.trim() || undefined,
          categoria: category !== 'Todos' ? category : undefined,
        });

        if (res.success && Array.isArray(res.data)) {
          setProductos(res.data);
        } else {
          setProductos([]);
          setError(
            res?.message ||
              'No pudimos cargar los productos. Revisa tu conexión e intenta nuevamente.'
          );
        }
      } catch {
        setProductos([]);
        setError(
          'No pudimos cargar los productos. Revisa tu conexión e intenta nuevamente.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      loadProductos(busqueda, selectedCategory);
    }, 250);
    return () => clearTimeout(timer);
  }, [busqueda, selectedCategory, loadProductos]);

  const handleSearch = () => {
    const query = busqueda.trim();
    if (query.length > 100) {
      setSearchError('La búsqueda no puede superar los 100 caracteres.');
      return;
    }
    setSearchError('');
    Keyboard.dismiss();
    loadProductos(busqueda, selectedCategory);
  };

  const handleClearSearch = () => {
    setBusqueda('');
    setSearchError('');
    loadProductos('', selectedCategory);
  };

  const displayedProductos = useMemo(() => {
    let list = [...productos];
    if (onlyOffers) {
      list = list.filter((p) => Boolean(p.ofertaActiva) || Number(p.descuentoPorcentaje) > 0);
    }
    if (onlyFreeShip) {
      list = list.filter((p) => Boolean(p.freeShipping) || Number(p.precio ?? p.price ?? 0) >= 50000);
    }
    if (sortBy === 'precio_asc') {
      list.sort((a, b) => Number(a.precio ?? a.price ?? 0) - Number(b.precio ?? b.price ?? 0));
    } else if (sortBy === 'precio_desc') {
      list.sort((a, b) => Number(b.precio ?? b.price ?? 0) - Number(a.precio ?? a.price ?? 0));
    }
    return list;
  }, [productos, onlyOffers, onlyFreeShip, sortBy]);

  const openDetail = (item) => {
    router.push({
      pathname: '/detalle',
      params: {
        type: 'producto',
        payload: JSON.stringify(item),
      },
    });
  };

  const renderItem = ({ item }) => (
    <CatalogCard
      item={item}
      type="producto"
      style={numColumns > 1 ? styles.cardColumn : undefined}
      onPress={() => openDetail(item)}
    />
  );

  return (
    <View style={styles.container}>
      <View style={styles.topControls}>
        <Searchbar
          placeholder="Buscar productos o marca..."
          value={busqueda}
          onChangeText={(text) => {
            setBusqueda(text);
            if (searchError) setSearchError('');
          }}
          onSubmitEditing={handleSearch}
          onClearIconPress={handleClearSearch}
          style={styles.search}
          accessibilityLabel="Buscar productos"
        />
        {Boolean(searchError) && (
          <Text variant="bodySmall" style={styles.searchErrorText}>
            {searchError}
          </Text>
        )}

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          {PRODUCT_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.nombre;
            return (
              <Chip
                key={cat.id}
                selected={active}
                onPress={() => setSelectedCategory(cat.nombre)}
                style={[styles.chip, active && styles.chipActive]}
                textStyle={[styles.chipText, active && styles.chipTextActive]}
              >
                {cat.nombre}
              </Chip>
            );
          })}
        </ScrollView>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          <Chip
            compact
            selected={sortBy === 'precio_asc'}
            onPress={() => setSortBy((s) => (s === 'precio_asc' ? 'relevancia' : 'precio_asc'))}
            icon="sort-ascending"
            style={[styles.filterChip, sortBy === 'precio_asc' && styles.filterChipActive]}
            textStyle={sortBy === 'precio_asc' ? styles.chipTextActive : styles.chipText}
          >
            Menor precio
          </Chip>
          <Chip
            compact
            selected={sortBy === 'precio_desc'}
            onPress={() => setSortBy((s) => (s === 'precio_desc' ? 'relevancia' : 'precio_desc'))}
            icon="sort-descending"
            style={[styles.filterChip, sortBy === 'precio_desc' && styles.filterChipActive]}
            textStyle={sortBy === 'precio_desc' ? styles.chipTextActive : styles.chipText}
          >
            Mayor precio
          </Chip>
          <Chip
            compact
            selected={onlyOffers}
            onPress={() => setOnlyOffers((v) => !v)}
            icon="tag-outline"
            style={[styles.filterChip, onlyOffers && styles.filterChipActive]}
            textStyle={onlyOffers ? styles.chipTextActive : styles.chipText}
          >
            Ofertas
          </Chip>
          <Chip
            compact
            selected={onlyFreeShip}
            onPress={() => setOnlyFreeShip((v) => !v)}
            icon="truck-fast-outline"
            style={[styles.filterChip, onlyFreeShip && styles.filterChipActive]}
            textStyle={onlyFreeShip ? styles.chipTextActive : styles.chipText}
          >
            Envío gratis
          </Chip>
        </ScrollView>
      </View>

      {loading ? (
        <View style={[styles.centered, { paddingBottom: insets.bottom }]}>
          <ActivityIndicator animating size="large" color={ventoColors.primary} />
          <Text style={styles.muted}>Cargando catálogo...</Text>
        </View>
      ) : error ? (
        <View style={[styles.centered, { paddingBottom: insets.bottom }]}>
          <Text style={styles.errorText}>{error}</Text>
          <AppButton
            label="Reintentar"
            icon="refresh"
            onPress={() => loadProductos(busqueda, selectedCategory)}
          />
        </View>
      ) : (
        <FlatList
          key={`productos-${numColumns}`}
          data={displayedProductos}
          numColumns={numColumns}
          keyExtractor={(item, idx) => String(item.sku || item.id || idx)}
          renderItem={renderItem}
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={7}
          removeClippedSubviews
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          columnWrapperStyle={numColumns > 1 ? styles.row : undefined}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: insets.bottom + spacing.xl },
          ]}
          ListHeaderComponent={
            <Text variant="labelMedium" style={styles.countLabel}>
              {displayedProductos.length} producto{displayedProductos.length === 1 ? '' : 's'} en {selectedCategory}
            </Text>
          }
          refreshing={refreshing}
          onRefresh={() => loadProductos(busqueda, selectedCategory, true)}
          ListEmptyComponent={
            <View style={styles.centered}>
              <Text style={styles.muted}>
                No se encontraron productos en esta categoría.
              </Text>
              {selectedCategory !== 'Todos' && (
                <AppButton
                  label="Ver todos"
                  mode="outlined"
                  onPress={() => setSelectedCategory('Todos')}
                />
              )}
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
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
  searchErrorText: {
    color: ventoColors.error,
  },
  chipsRow: {
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  chip: {
    backgroundColor: ventoColors.surface,
    borderColor: ventoColors.border,
    borderWidth: 1,
  },
  chipActive: {
    backgroundColor: ventoColors.primary,
    borderColor: ventoColors.primary,
  },
  filterChip: {
    backgroundColor: ventoColors.surfaceVariant,
    borderColor: ventoColors.border,
    borderWidth: 1,
  },
  filterChipActive: {
    backgroundColor: ventoColors.secondary,
    borderColor: ventoColors.secondary,
  },
  chipText: {
    color: ventoColors.text,
    fontSize: 12,
  },
  chipTextActive: {
    color: ventoColors.white,
  },
  list: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    gap: spacing.md,
  },
  row: {
    gap: spacing.md,
  },
  cardColumn: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.xl,
  },
  muted: {
    color: ventoColors.textMuted,
    textAlign: 'center',
  },
  countLabel: {
    color: ventoColors.textMuted,
    fontWeight: '700',
  },
  errorText: {
    color: ventoColors.error,
    textAlign: 'center',
  },
});
