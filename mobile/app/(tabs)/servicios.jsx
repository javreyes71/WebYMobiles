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
import { SERVICE_CATEGORIES } from '../../src/data/categories';
import { ventoApi } from '../../src/services/api';
import { spacing, ventoColors } from '../../src/theme';

export default function ServiciosScreen() {
  const params = useLocalSearchParams();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const numColumns = width > 600 ? 2 : 1;

  const [selectedCategory, setSelectedCategory] = useState(
    typeof params.categoria === 'string' && params.categoria ? params.categoria : 'Todos'
  );
  const [sortBy, setSortBy] = useState('relevancia');
  const [modalityFilter, setModalityFilter] = useState('Todas'); // Todas | A domicilio | Presencial | Remoto
  const [servicios, setServicios] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [searchError, setSearchError] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadServicios = useCallback(
    async (query = '', category = 'Todos', isRefresh = false) => {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError('');

      try {
        const res = await ventoApi.getServicios({
          busqueda: query.trim() || undefined,
          categoria: category !== 'Todos' ? category : undefined,
        });

        if (res.success && Array.isArray(res.data)) {
          setServicios(res.data);
        } else {
          setServicios([]);
          setError(
            res?.message ||
              'No pudimos cargar los servicios. Revisa tu conexión e intenta nuevamente.'
          );
        }
      } catch {
        setServicios([]);
        setError(
          'No pudimos cargar los servicios. Revisa tu conexión e intenta nuevamente.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    if (typeof params.categoria === 'string' && params.categoria) {
      setSelectedCategory(params.categoria);
    }
  }, [params.categoria]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadServicios(busqueda, selectedCategory);
    }, 250);
    return () => clearTimeout(timer);
  }, [busqueda, selectedCategory, loadServicios]);

  const handleSearch = () => {
    const query = busqueda.trim();
    if (query.length > 100) {
      setSearchError('La búsqueda no puede superar los 100 caracteres.');
      return;
    }
    setSearchError('');
    Keyboard.dismiss();
    loadServicios(busqueda, selectedCategory);
  };

  const handleClearSearch = () => {
    setBusqueda('');
    setSearchError('');
    loadServicios('', selectedCategory);
  };

  const displayedServicios = useMemo(() => {
    let list = [...servicios];
    if (modalityFilter !== 'Todas') {
      list = list.filter(
        (s) => String(s.modalidad || '').toLowerCase() === modalityFilter.toLowerCase()
      );
    }
    if (sortBy === 'precio_asc') {
      list.sort((a, b) => Number(a.precio ?? a.price ?? 0) - Number(b.precio ?? b.price ?? 0));
    } else if (sortBy === 'precio_desc') {
      list.sort((a, b) => Number(b.precio ?? b.price ?? 0) - Number(a.precio ?? a.price ?? 0));
    }
    return list;
  }, [servicios, modalityFilter, sortBy]);

  const openDetail = (item) => {
    router.push({
      pathname: '/detalle',
      params: {
        type: 'servicio',
        payload: JSON.stringify(item),
      },
    });
  };

  const renderItem = ({ item }) => (
    <CatalogCard
      item={item}
      type="servicio"
      style={numColumns > 1 ? styles.cardColumn : undefined}
      onPress={() => openDetail(item)}
    />
  );

  return (
    <View style={styles.container}>
      <View style={styles.topControls}>
        <Searchbar
          placeholder="Buscar servicios profesionales..."
          value={busqueda}
          onChangeText={(text) => {
            setBusqueda(text);
            if (searchError) setSearchError('');
          }}
          onSubmitEditing={handleSearch}
          onClearIconPress={handleClearSearch}
          style={styles.search}
          accessibilityLabel="Buscar servicios"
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
          {SERVICE_CATEGORIES.map((cat) => {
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
          {['Todas', 'A domicilio', 'Presencial', 'Remoto'].map((mod) => (
            <Chip
              key={mod}
              compact
              selected={modalityFilter === mod}
              onPress={() => setModalityFilter(mod)}
              style={[styles.filterChip, modalityFilter === mod && styles.filterChipActive]}
              textStyle={modalityFilter === mod ? styles.chipTextActive : styles.chipText}
            >
              {mod}
            </Chip>
          ))}
          <Chip
            compact
            selected={sortBy === 'precio_asc'}
            onPress={() => setSortBy((s) => (s === 'precio_asc' ? 'relevancia' : 'precio_asc'))}
            icon="sort-ascending"
            style={[styles.filterChip, sortBy === 'precio_asc' && styles.filterChipActive]}
            textStyle={sortBy === 'precio_asc' ? styles.chipTextActive : styles.chipText}
          >
            Menor tarifa
          </Chip>
          <Chip
            compact
            selected={sortBy === 'precio_desc'}
            onPress={() => setSortBy((s) => (s === 'precio_desc' ? 'relevancia' : 'precio_desc'))}
            icon="sort-descending"
            style={[styles.filterChip, sortBy === 'precio_desc' && styles.filterChipActive]}
            textStyle={sortBy === 'precio_desc' ? styles.chipTextActive : styles.chipText}
          >
            Mayor tarifa
          </Chip>
        </ScrollView>
      </View>

      {loading ? (
        <View style={[styles.centered, { paddingBottom: insets.bottom }]}>
          <ActivityIndicator animating size="large" color={ventoColors.secondary} />
          <Text style={styles.muted}>Cargando servicios...</Text>
        </View>
      ) : error ? (
        <View style={[styles.centered, { paddingBottom: insets.bottom }]}>
          <Text style={styles.errorText}>{error}</Text>
          <AppButton
            label="Reintentar"
            icon="refresh"
            onPress={() => loadServicios(busqueda, selectedCategory)}
          />
        </View>
      ) : (
        <FlatList
          key={`servicios-${numColumns}`}
          data={displayedServicios}
          numColumns={numColumns}
          keyExtractor={(item, idx) => String(item.sku || item.codigo || item.id || idx)}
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
              {displayedServicios.length} servicio{displayedServicios.length === 1 ? '' : 's'} en {selectedCategory}
            </Text>
          }
          refreshing={refreshing}
          onRefresh={() => loadServicios(busqueda, selectedCategory, true)}
          ListEmptyComponent={
            <View style={styles.centered}>
              <Text style={styles.muted}>
                No se encontraron servicios en esta categoría.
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
    backgroundColor: ventoColors.secondary,
    borderColor: ventoColors.secondary,
  },
  filterChip: {
    backgroundColor: ventoColors.surfaceVariant,
    borderColor: ventoColors.border,
    borderWidth: 1,
  },
  filterChipActive: {
    backgroundColor: ventoColors.primary,
    borderColor: ventoColors.primary,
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
