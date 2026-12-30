import { memo, useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text } from 'react-native-paper';
import { useCart } from '../../context/CartContext';
import { PRODUCT_CATEGORIES, SERVICE_CATEGORIES } from '../../data/categories';
import { spacing, ventoColors } from '../../theme';
import { formatCurrency } from '../../utils/validators';

const getCategoryVisual = (categoria, isService) => {
  const list = isService ? SERVICE_CATEGORIES : PRODUCT_CATEGORIES;
  const target = String(categoria || '').trim().toLowerCase();
  const match = list.find((c) => c.nombre.toLowerCase() === target);
  if (match) return { icon: match.icon, color: match.color };
  return {
    icon: isService ? 'briefcase-outline' : 'package-variant-closed',
    color: isService ? ventoColors.secondary : ventoColors.primary,
  };
};

function CatalogCard({
  item,
  type = 'producto',
  onPress,
  onQuickAdd,
  compact = false,
  style,
}) {
  const { isInWishlist, toggleWishlist, addToCart } = useCart();
  const [imgFailed, setImgFailed] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const isService = type === 'servicio';
  const wished = isInWishlist(item);
  const title = item?.nombre || item?.title || item?.sku || (isService ? 'Servicio' : 'Producto');
  const categoryName = item?.categoria || item?.categoriaNombre || (isService ? 'Servicio' : 'Producto');
  const subtitle = isService
    ? categoryName
    : item?.marca || item?.brand || categoryName;
  const description = item?.descripcion || item?.description || '';
  const price = Number(item?.precio ?? item?.price ?? item?.precioBase ?? 0);
  const originalPrice = Number(item?.originalPrice ?? 0);
  const hasOffer =
    Boolean(item?.ofertaActiva) && originalPrice > price && price > 0;
  const discount =
    Number(item?.descuentoPorcentaje) > 0
      ? Number(item.descuentoPorcentaje)
      : hasOffer
        ? Math.round(((originalPrice - price) / originalPrice) * 100)
        : 0;

  const rawImage = typeof item?.image === 'string' ? item.image.trim() : '';
  const hasValidHttpImage = /^https?:\/\//i.test(rawImage) && !imgFailed;
  const visual = getCategoryVisual(categoryName, isService);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed, style]}
      accessibilityRole="button"
      accessibilityLabel={title}
    >
      <View style={[styles.imageWrap, compact && styles.imageWrapCompact]}>
        {hasValidHttpImage ? (
          <Image
            source={{ uri: rawImage }}
            style={styles.image}
            resizeMode="cover"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <View style={[styles.fallbackWrap, { backgroundColor: `${visual.color}18` }]}>
            <MaterialCommunityIcons name={visual.icon} size={46} color={visual.color} />
            <Text style={[styles.fallbackLabel, { color: visual.color }]} numberOfLines={1}>
              {categoryName}
            </Text>
          </View>
        )}

        {discount > 0 && (
          <View style={styles.discountBadge}>
            <Text style={styles.discountText}>-{discount}%</Text>
          </View>
        )}
        <Pressable
          onPress={(e) => {
            e.stopPropagation?.();
            toggleWishlist(item, type);
          }}
          style={styles.wishBtn}
          hitSlop={8}
          accessibilityLabel={wished ? 'Quitar de favoritos' : 'Agregar a favoritos'}
        >
          <MaterialCommunityIcons
            name={wished ? 'heart' : 'heart-outline'}
            size={18}
            color={wished ? ventoColors.error : ventoColors.text}
          />
        </Pressable>
        <View style={[styles.typeBadge, isService ? styles.serviceBadge : styles.productBadge]}>
          <Text style={styles.typeText}>{isService ? 'Servicio' : 'Producto'}</Text>
        </View>
      </View>

      <View style={styles.body}>
        <Text variant="labelSmall" style={styles.subtitle} numberOfLines={1}>
          {subtitle}
        </Text>
        <Text variant="titleSmall" style={styles.title} numberOfLines={2}>
          {title}
        </Text>
        {Boolean(description) && (
          <Text variant="bodySmall" style={styles.description} numberOfLines={2}>
            {description}
          </Text>
        )}

        <View style={styles.footer}>
          <View style={styles.priceWrap}>
            {hasOffer && (
              <Text variant="bodySmall" style={styles.originalPrice}>
                {formatCurrency(originalPrice)}
              </Text>
            )}
            <Text
              variant={compact ? 'titleSmall' : 'titleMedium'}
              style={[styles.price, isService && styles.servicePrice]}
              numberOfLines={1}
            >
              {price > 0
                ? isService
                  ? `Desde ${formatCurrency(price)}`
                  : formatCurrency(price)
                : 'Cotizable'}
            </Text>
          </View>

          {!compact && (
            <Text variant="labelSmall" style={styles.meta}>
              {isService
                ? item?.modalidad || 'A convenir'
                : `Stock: ${item?.stock ?? '—'}`}
            </Text>
          )}
        </View>

        {!isService && Number(item?.stock ?? 1) > 0 && (
          <Pressable
            onPress={(e) => {
              e.stopPropagation?.();
              const res = addToCart(item, 1);
              if (res?.ok) {
                setJustAdded(true);
                if (timerRef.current) clearTimeout(timerRef.current);
                timerRef.current = setTimeout(() => setJustAdded(false), 1200);
                onQuickAdd?.(item);
              }
            }}
            style={({ pressed }) => [
              styles.quickAddBtn,
              justAdded && styles.quickAddBtnDone,
              pressed && styles.pressed,
            ]}
            accessibilityLabel={`Añadir ${title} al carrito`}
          >
            <MaterialCommunityIcons
              name={justAdded ? 'check' : 'cart-plus'}
              size={14}
              color={ventoColors.white}
            />
            <Text style={styles.quickAddText}>
              {justAdded ? 'Agregado' : 'Añadir'}
            </Text>
          </Pressable>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: ventoColors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: ventoColors.border,
    overflow: 'hidden',
  },
  pressed: {
    opacity: 0.9,
  },
  imageWrap: {
    width: '100%',
    height: 150,
    backgroundColor: ventoColors.surfaceVariant,
    position: 'relative',
  },
  imageWrapCompact: {
    height: 122,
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
    gap: spacing.xs,
    padding: spacing.md,
  },
  fallbackLabel: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  discountBadge: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    backgroundColor: ventoColors.error,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 6,
  },
  discountText: {
    color: ventoColors.white,
    fontSize: 11,
    fontWeight: '800',
  },
  wishBtn: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeBadge: {
    position: 'absolute',
    bottom: spacing.sm,
    right: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 6,
  },
  productBadge: {
    backgroundColor: 'rgba(17, 24, 39, 0.85)',
  },
  serviceBadge: {
    backgroundColor: 'rgba(2, 132, 199, 0.9)',
  },
  typeText: {
    color: ventoColors.white,
    fontSize: 10,
    fontWeight: '700',
  },
  body: {
    padding: spacing.md,
    gap: 4,
  },
  subtitle: {
    color: ventoColors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  title: {
    color: ventoColors.text,
    fontWeight: '700',
    lineHeight: 19,
  },
  description: {
    color: ventoColors.textMuted,
    lineHeight: 16,
    marginTop: 2,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  priceWrap: {
    flexShrink: 1,
  },
  originalPrice: {
    color: ventoColors.textMuted,
    textDecorationLine: 'line-through',
    fontSize: 11,
  },
  price: {
    color: ventoColors.primary,
    fontWeight: '800',
  },
  servicePrice: {
    color: ventoColors.secondary,
  },
  meta: {
    color: ventoColors.textMuted,
    fontWeight: '600',
  },
  quickAddBtn: {
    marginTop: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: ventoColors.primary,
    borderRadius: 8,
    paddingVertical: 7,
    paddingHorizontal: spacing.sm,
  },
  quickAddBtnDone: {
    backgroundColor: ventoColors.successDark,
  },
  quickAddText: {
    color: ventoColors.white,
    fontSize: 12,
    fontWeight: '700',
  },
});

export default memo(CatalogCard);
