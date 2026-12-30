import { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import {
  Card,
  Chip,
  Dialog,
  Divider,
  HelperText,
  Portal,
  Snackbar,
  Text,
  TextInput,
} from 'react-native-paper';
import AppButton from '../src/components/atoms/AppButton';
import { useAuth } from '../src/context/AuthContext';
import { useCart } from '../src/context/CartContext';
import { PRODUCT_CATEGORIES, SERVICE_CATEGORIES } from '../src/data/categories';
import { spacing, ventoColors } from '../src/theme';
import { containsEmoji, formatCurrency } from '../src/utils/validators';

export default function DetalleScreen() {
  const params = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const { user, isAuthenticated } = useAuth();
  const {
    addToCart,
    isInWishlist,
    toggleWishlist,
    addQuote,
    reviewsBySku,
    addReview,
  } = useCart();

  const [imgFailed, setImgFailed] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [snackbar, setSnackbar] = useState('');

  // Modal de cotización (servicios)
  const [quoteVisible, setQuoteVisible] = useState(false);
  const [quoteFecha, setQuoteFecha] = useState('');
  const [quoteComuna, setQuoteComuna] = useState('');
  const [quoteDetalle, setQuoteDetalle] = useState('');
  const [quoteErrors, setQuoteErrors] = useState({});

  // Reseña nueva
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewError, setReviewError] = useState('');

  const isService = params.type === 'servicio';

  const item = useMemo(() => {
    try {
      return typeof params.payload === 'string' ? JSON.parse(params.payload) : null;
    } catch {
      return null;
    }
  }, [params.payload]);

  if (!item) {
    return (
      <View style={styles.emptyWrap}>
        <Text variant="titleMedium" style={styles.title}>
          No encontramos este elemento
        </Text>
        <AppButton
          label="Volver"
          icon="arrow-left"
          onPress={() => router.back()}
        />
      </View>
    );
  }

  const skuKey = String(item.sku || item.codigo || item.id || '').toUpperCase();
  const wished = isInWishlist(item);
  const maxStock = Math.max(0, Math.min(10, Number(item.stock ?? 10)));
  const title = item.nombre || item.title || item.sku || (isService ? 'Servicio' : 'Producto');
  const category = item.categoria || item.categoriaNombre || (isService ? 'Servicio' : 'Producto');
  const brandOrProvider = isService
    ? item.proveedorNombre || item.vendedorNombre || item.marca || 'Proveedor Vento'
    : item.marca || item.brand || item.vendedorNombre || 'Vendedor Vento';
  const description =
    item.descripcion ||
    item.description ||
    'Este artículo aún no incluye una descripción detallada.';
  const price = Number(item.precio ?? item.price ?? item.precioBase ?? 0);
  const originalPrice = Number(item.originalPrice ?? 0);
  const hasOffer = Boolean(item.ofertaActiva) && originalPrice > price && price > 0;

  const rawImage = typeof item.image === 'string' ? item.image.trim() : '';
  const hasValidHttpImage = /^https?:\/\//i.test(rawImage) && !imgFailed;
  const catList = isService ? SERVICE_CATEGORIES : PRODUCT_CATEGORIES;
  const catVisual =
    catList.find((c) => c.nombre.toLowerCase() === String(category).toLowerCase()) || {
      icon: isService ? 'briefcase-outline' : 'package-variant-closed',
      color: isService ? ventoColors.secondary : ventoColors.primary,
    };

  const baseReviews = Array.isArray(item.reviews) ? item.reviews : [];
  const customReviews = reviewsBySku[skuKey] || [];
  const allReviews = [...customReviews, ...baseReviews];
  const avgRating =
    allReviews.length > 0
      ? (
          allReviews.reduce((sum, r) => sum + Number(r.rating || 5), 0) /
          allReviews.length
        ).toFixed(1)
      : Number(item.rating || 0) > 0
        ? Number(item.rating).toFixed(1)
        : null;

  const handleAddToCart = () => {
    const res = addToCart(item, quantity);
    setSnackbar(res.message);
  };

  const handleWishlist = () => {
    const added = toggleWishlist(item, isService ? 'servicio' : 'producto');
    setSnackbar(
      added ? 'Guardado en tu lista de deseos.' : 'Eliminado de tu lista de deseos.'
    );
  };

  const handleSubmitQuote = async () => {
    const next = {};
    const c = quoteComuna.trim();
    const d = quoteDetalle.trim();
    if (c.length < 2) next.comuna = 'Ingresa la comuna.';
    else if (containsEmoji(c)) next.comuna = 'Sin emojis.';
    if (d.length < 8) next.detalle = 'Describe brevemente lo que necesitas (mín. 8 caracteres).';
    if (Object.keys(next).length > 0) {
      setQuoteErrors(next);
      return;
    }
    const q = await addQuote({
      service: item,
      fecha: quoteFecha.trim(),
      comuna: c,
      detalle: d,
    });
    setQuoteVisible(false);
    setQuoteFecha('');
    setQuoteComuna('');
    setQuoteDetalle('');
    setQuoteErrors({});
    setSnackbar(`Cotización ${q.id} guardada en Mis cotizaciones.`);
  };

  const handleSubmitReview = async () => {
    if (!isAuthenticated) {
      setReviewError('Inicia sesión para publicar una reseña.');
      return;
    }
    const text = reviewComment.trim();
    if (text.length < 5) {
      setReviewError('Escribe un comentario de al menos 5 caracteres.');
      return;
    }
    await addReview(skuKey, {
      autor: user?.nombre || 'Comprador Vento',
      rating: reviewRating,
      comentario: text,
      tipo: isService ? 'Servicio' : 'Producto',
    });
    setReviewComment('');
    setReviewRating(5);
    setReviewError('');
    setSnackbar('¡Gracias! Tu reseña fue publicada.');
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingBottom: insets.bottom + spacing.xxl },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <Stack.Screen options={{ title: isService ? 'Servicio' : 'Producto' }} />

        <View style={styles.imageWrap}>
          {hasValidHttpImage ? (
            <Image
              source={{ uri: rawImage }}
              style={styles.image}
              resizeMode="cover"
              onError={() => setImgFailed(true)}
            />
          ) : (
            <View style={[styles.fallbackWrap, { backgroundColor: `${catVisual.color}18` }]}>
              <MaterialCommunityIcons name={catVisual.icon} size={68} color={catVisual.color} />
              <Text style={[styles.fallbackLabel, { color: catVisual.color }]}>
                {category}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.body}>
          <View style={styles.badgesRow}>
            <Chip compact style={styles.categoryChip} textStyle={styles.categoryChipText}>
              {category}
            </Chip>
            {Boolean(item.verificado) && (
              <Chip compact icon="check-decagram" style={styles.verifiedChip}>
                Verificado
              </Chip>
            )}
            {avgRating && (
              <Chip compact icon="star" style={styles.ratingChip}>
                {avgRating}
              </Chip>
            )}
          </View>

          <Text variant="headlineSmall" style={styles.title}>
            {title}
          </Text>
          <Text variant="bodyMedium" style={styles.brand}>
            {brandOrProvider}
          </Text>

          <View style={styles.priceBox}>
            {hasOffer && (
              <Text variant="bodyMedium" style={styles.originalPrice}>
                {formatCurrency(originalPrice)}
              </Text>
            )}
            <Text
              variant="headlineMedium"
              style={[styles.price, isService && styles.servicePrice]}
            >
              {price > 0
                ? isService
                  ? `Desde ${formatCurrency(price)}`
                  : formatCurrency(price)
                : 'Cotizable'}
            </Text>
          </View>

          {!isService && (
            <Card style={styles.card}>
              <Card.Content style={styles.actionBox}>
                <View style={styles.qtyRow}>
                  <Text variant="bodyMedium" style={styles.label}>
                    Cantidad (máx. {maxStock})
                  </Text>
                  <View style={styles.qtyControls}>
                    <Pressable
                      style={[styles.qtyBtn, quantity <= 1 && styles.qtyDisabled]}
                      disabled={quantity <= 1}
                      onPress={() => setQuantity((q) => Math.max(1, q - 1))}
                    >
                      <Text style={styles.qtyBtnText}>−</Text>
                    </Pressable>
                    <Text style={styles.qtyValue}>{quantity}</Text>
                    <Pressable
                      style={[
                        styles.qtyBtn,
                        quantity >= maxStock && styles.qtyDisabled,
                      ]}
                      disabled={quantity >= maxStock}
                      onPress={() => setQuantity((q) => Math.min(maxStock, q + 1))}
                    >
                      <Text style={styles.qtyBtnText}>+</Text>
                    </Pressable>
                  </View>
                </View>

                <AppButton
                  label={maxStock > 0 ? 'Agregar al carrito' : 'Sin stock'}
                  icon="cart-plus"
                  disabled={maxStock <= 0}
                  onPress={handleAddToCart}
                />
                <AppButton
                  label="Ir al carrito"
                  mode="outlined"
                  icon="cart-outline"
                  onPress={() => router.push('/(tabs)/carrito')}
                />
              </Card.Content>
            </Card>
          )}

          {isService && (
            <AppButton
              label="Solicitar cotización"
              icon="file-document-edit-outline"
              onPress={() => setQuoteVisible(true)}
            />
          )}

          <AppButton
            label={wished ? 'Quitar de lista de deseos' : 'Guardar en lista de deseos'}
            mode="outlined"
            icon={wished ? 'heart' : 'heart-outline'}
            onPress={handleWishlist}
          />

          <Card style={styles.card}>
            <Card.Title title="Descripción" />
            <Card.Content>
              <Text variant="bodyMedium" style={styles.description}>
                {description}
              </Text>
            </Card.Content>
          </Card>

          <Card style={styles.card}>
            <Card.Title title="Detalles" />
            <Card.Content style={styles.details}>
              <View style={styles.row}>
                <Text style={styles.label}>Código / SKU</Text>
                <Text style={styles.value}>{item.sku || item.codigo || item.id || '—'}</Text>
              </View>
              <Divider />
              {isService ? (
                <>
                  <View style={styles.row}>
                    <Text style={styles.label}>Modalidad</Text>
                    <Text style={styles.value}>{item.modalidad || 'A convenir'}</Text>
                  </View>
                  {Boolean(item.cobertura) && (
                    <>
                      <Divider />
                      <View style={styles.row}>
                        <Text style={styles.label}>Cobertura</Text>
                        <Text style={styles.value}>{item.cobertura}</Text>
                      </View>
                    </>
                  )}
                  {Boolean(item.garantia) && (
                    <>
                      <Divider />
                      <View style={styles.row}>
                        <Text style={styles.label}>Garantía</Text>
                        <Text style={styles.value}>{item.garantia}</Text>
                      </View>
                    </>
                  )}
                </>
              ) : (
                <>
                  <View style={styles.row}>
                    <Text style={styles.label}>Stock disponible</Text>
                    <Text style={styles.value}>{item.stock ?? '—'}</Text>
                  </View>
                  {Boolean(item.vendedorNombre) && (
                    <>
                      <Divider />
                      <View style={styles.row}>
                        <Text style={styles.label}>Vendedor</Text>
                        <Text style={styles.value}>{item.vendedorNombre}</Text>
                      </View>
                    </>
                  )}
                </>
              )}
            </Card.Content>
          </Card>

          {Array.isArray(item.tallas) && item.tallas.length > 0 && (
            <Card style={styles.card}>
              <Card.Title title="Variantes / Tallas" />
              <Card.Content style={styles.chipsWrap}>
                {item.tallas.map((talla) => (
                  <Chip key={talla} compact>
                    {talla}
                  </Chip>
                ))}
              </Card.Content>
            </Card>
          )}

          {Array.isArray(item.incluye) && item.incluye.length > 0 && (
            <Card style={styles.card}>
              <Card.Title title="Qué incluye" />
              <Card.Content style={styles.details}>
                {item.incluye.map((line, idx) => (
                  <Text key={`${line}-${idx}`} variant="bodyMedium" style={styles.description}>
                    • {line}
                  </Text>
                ))}
              </Card.Content>
            </Card>
          )}

          <Card style={styles.card}>
            <Card.Title
              title={`Reseñas (${allReviews.length})`}
              subtitle={avgRating ? `Promedio: ${avgRating} / 5` : 'Sé el primero en opinar'}
            />
            <Card.Content style={styles.details}>
              <View style={styles.starsRow}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Pressable
                    key={star}
                    onPress={() => setReviewRating(star)}
                    hitSlop={6}
                    accessibilityLabel={`${star} estrellas`}
                  >
                    <MaterialCommunityIcons
                      name={star <= reviewRating ? 'star' : 'star-outline'}
                      size={28}
                      color={star <= reviewRating ? '#f59e0b' : ventoColors.textMuted}
                    />
                  </Pressable>
                ))}
              </View>

              <TextInput
                label="Escribe tu reseña"
                value={reviewComment}
                onChangeText={(t) => {
                  setReviewComment(t);
                  if (reviewError) setReviewError('');
                }}
                mode="outlined"
                multiline
                maxLength={250}
                error={Boolean(reviewError)}
              />
              <HelperText type="error" visible={Boolean(reviewError)}>
                {reviewError}
              </HelperText>
              <AppButton
                label="Publicar reseña"
                mode="outlined"
                icon="comment-plus-outline"
                onPress={handleSubmitReview}
              />

              {allReviews.slice(0, 5).map((rev, idx) => (
                <View key={rev.id || `rev-${idx}`} style={styles.reviewItem}>
                  <Divider />
                  <View style={styles.reviewHeader}>
                    <Text variant="labelLarge" style={styles.reviewAuthor}>
                      {rev.autor || 'Comprador'}
                    </Text>
                    <Text variant="labelSmall" style={styles.reviewMeta}>
                      {'★'.repeat(Math.max(1, Math.min(5, Number(rev.rating || 5))))} · {rev.fecha || ''}
                    </Text>
                  </View>
                  <Text variant="bodySmall" style={styles.description}>
                    {rev.comentario}
                  </Text>
                </View>
              ))}
            </Card.Content>
          </Card>
        </View>
      </ScrollView>

      <Portal>
        <Dialog visible={quoteVisible} onDismiss={() => setQuoteVisible(false)}>
          <Dialog.Title>Solicitar cotización</Dialog.Title>
          <Dialog.Content style={styles.dialogContent}>
            <TextInput
              label="Fecha estimada (opcional)"
              placeholder="Ej: 15 Ene 2027"
              value={quoteFecha}
              onChangeText={setQuoteFecha}
              mode="outlined"
              maxLength={30}
            />
            <TextInput
              label="Comuna / Ciudad"
              value={quoteComuna}
              onChangeText={(t) => {
                setQuoteComuna(t);
                if (quoteErrors.comuna) setQuoteErrors((p) => ({ ...p, comuna: '' }));
              }}
              mode="outlined"
              maxLength={50}
              error={Boolean(quoteErrors.comuna)}
            />
            <HelperText type="error" visible={Boolean(quoteErrors.comuna)}>
              {quoteErrors.comuna}
            </HelperText>
            <TextInput
              label="¿Qué necesitas?"
              value={quoteDetalle}
              onChangeText={(t) => {
                setQuoteDetalle(t);
                if (quoteErrors.detalle) setQuoteErrors((p) => ({ ...p, detalle: '' }));
              }}
              mode="outlined"
              multiline
              numberOfLines={3}
              maxLength={250}
              error={Boolean(quoteErrors.detalle)}
            />
            <HelperText type="error" visible={Boolean(quoteErrors.detalle)}>
              {quoteErrors.detalle}
            </HelperText>
          </Dialog.Content>
          <Dialog.Actions>
            <AppButton
              label="Cancelar"
              mode="text"
              onPress={() => setQuoteVisible(false)}
            />
            <AppButton
              label="Enviar"
              onPress={handleSubmitQuote}
            />
          </Dialog.Actions>
        </Dialog>
      </Portal>

      <Snackbar
        visible={Boolean(snackbar)}
        onDismiss={() => setSnackbar('')}
        duration={2600}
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
  container: {
    backgroundColor: ventoColors.background,
  },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  imageWrap: {
    width: '100%',
    height: 280,
    backgroundColor: ventoColors.surfaceVariant,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  fallbackWrap: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
  },
  fallbackLabel: {
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  body: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  categoryChip: {
    backgroundColor: ventoColors.surfaceVariant,
  },
  categoryChipText: {
    fontSize: 11,
    color: ventoColors.text,
  },
  verifiedChip: {
    backgroundColor: '#dcfce7',
  },
  ratingChip: {
    backgroundColor: '#fef3c7',
  },
  title: {
    color: ventoColors.text,
    fontWeight: '800',
  },
  brand: {
    color: ventoColors.textMuted,
    fontWeight: '600',
  },
  priceBox: {
    gap: 2,
  },
  originalPrice: {
    color: ventoColors.textMuted,
    textDecorationLine: 'line-through',
  },
  price: {
    color: ventoColors.primary,
    fontWeight: '800',
  },
  servicePrice: {
    color: ventoColors.secondary,
  },
  card: {
    backgroundColor: ventoColors.surface,
    borderRadius: 12,
  },
  actionBox: {
    gap: spacing.md,
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  qtyControls: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: ventoColors.border,
    borderRadius: 8,
  },
  qtyBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyDisabled: {
    opacity: 0.35,
  },
  qtyBtnText: {
    fontSize: 18,
    fontWeight: '700',
    color: ventoColors.text,
  },
  qtyValue: {
    minWidth: 32,
    textAlign: 'center',
    fontWeight: '700',
    color: ventoColors.text,
  },
  description: {
    color: ventoColors.text,
    lineHeight: 21,
  },
  details: {
    gap: spacing.sm,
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
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  starsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  reviewItem: {
    gap: spacing.xs,
    paddingTop: spacing.sm,
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  reviewAuthor: {
    color: ventoColors.text,
    fontWeight: '700',
  },
  reviewMeta: {
    color: '#d97706',
    fontWeight: '700',
  },
  dialogContent: {
    gap: spacing.xs,
  },
});
