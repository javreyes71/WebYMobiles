import { useState } from 'react';
import {
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Card, Chip, Divider, HelperText, Text, TextInput } from 'react-native-paper';
import AppButton from '../../src/components/atoms/AppButton';
import { useCart } from '../../src/context/CartContext';
import { spacing, ventoColors } from '../../src/theme';
import { resolveItemImageSource } from '../../src/utils/media';
import { formatCurrency } from '../../src/utils/validators';

export default function CarritoScreen() {
  const {
    items,
    coupon,
    subtotal,
    discount,
    shipping,
    total,
    updateQuantity,
    removeFromCart,
    applyCoupon,
    removeCoupon,
  } = useCart();
  const insets = useSafeAreaInsets();
  const [couponInput, setCouponInput] = useState('');
  const [couponMessage, setCouponMessage] = useState('');
  const [couponError, setCouponError] = useState('');

  const handleApplyCoupon = async () => {
    const res = await applyCoupon(couponInput);
    if (res.ok) {
      setCouponMessage(res.message);
      setCouponError('');
      setCouponInput('');
    } else {
      setCouponError(res.message);
      setCouponMessage('');
    }
  };

  if (items.length === 0) {
    return (
      <View style={[styles.emptyWrap, { paddingBottom: insets.bottom + spacing.xl }]}>
        <MaterialCommunityIcons
          name="cart-outline"
          size={64}
          color={ventoColors.textMuted}
        />
        <Text variant="titleLarge" style={styles.emptyTitle}>
          Tu carrito está vacío
        </Text>
        <Text variant="bodyMedium" style={styles.emptyText}>
          Agrega productos desde la tienda para comprar o aplicar cupones de descuento.
        </Text>
        <AppButton
          label="Explorar Tienda"
          icon="storefront-outline"
          onPress={() => router.push('/(tabs)/tienda')}
        />
      </View>
    );
  }

  const renderItem = ({ item }) => (
    <Card style={styles.itemCard}>
      <View style={styles.itemRow}>
        <Image
          source={resolveItemImageSource(item)}
          style={styles.thumb}
          resizeMode="cover"
        />
        <View style={styles.itemInfo}>
          <Text variant="labelSmall" style={styles.brand} numberOfLines={1}>
            {item.marca || item.categoria}
          </Text>
          <Text variant="titleSmall" style={styles.itemTitle} numberOfLines={2}>
            {item.nombre}
          </Text>
          <Text variant="titleMedium" style={styles.price}>
            {formatCurrency(item.precio)}
          </Text>

          <View style={styles.qtyRow}>
            <View style={styles.qtyControls}>
              <Pressable
                style={[styles.qtyBtn, item.quantity <= 1 && styles.qtyBtnDisabled]}
                disabled={item.quantity <= 1}
                onPress={() => updateQuantity(item.key, item.quantity - 1)}
                accessibilityLabel="Disminuir cantidad"
              >
                <Text style={styles.qtyBtnText}>−</Text>
              </Pressable>
              <Text style={styles.qtyValue}>{item.quantity}</Text>
              <Pressable
                style={[
                  styles.qtyBtn,
                  item.quantity >= (item.maxStock || 10) && styles.qtyBtnDisabled,
                ]}
                disabled={item.quantity >= (item.maxStock || 10)}
                onPress={() => updateQuantity(item.key, item.quantity + 1)}
                accessibilityLabel="Aumentar cantidad"
              >
                <Text style={styles.qtyBtnText}>+</Text>
              </Pressable>
            </View>

            <Pressable
              style={styles.deleteBtn}
              onPress={() => removeFromCart(item.key)}
              accessibilityLabel={`Eliminar ${item.nombre}`}
            >
              <MaterialCommunityIcons
                name="trash-can-outline"
                size={20}
                color={ventoColors.error}
              />
            </Pressable>
          </View>
        </View>
      </View>
    </Card>
  );

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <FlatList
        data={items}
        keyExtractor={(item) => item.key}
        renderItem={renderItem}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.list,
          { paddingBottom: insets.bottom + spacing.xl },
        ]}
        ListFooterComponent={
          <View style={styles.footer}>
            <Card style={styles.summaryCard}>
              <Card.Title title="Cupón de descuento" />
              <Card.Content style={styles.couponBox}>
                {coupon ? (
                  <View style={styles.appliedRow}>
                    <Chip
                      icon="ticket-percent-outline"
                      onClose={() => {
                        removeCoupon();
                        setCouponMessage('');
                      }}
                      style={styles.couponChip}
                    >
                      {coupon.code} · {coupon.label}
                    </Chip>
                  </View>
                ) : (
                  <>
                    <View style={styles.couponInputRow}>
                      <TextInput
                        label="Código (ej: VENTO10)"
                        value={couponInput}
                        onChangeText={(text) => {
                          setCouponInput(text);
                          if (couponError) setCouponError('');
                        }}
                        mode="outlined"
                        autoCapitalize="characters"
                        autoCorrect={false}
                        style={styles.couponInput}
                      />
                      <AppButton
                        label="Aplicar"
                        mode="outlined"
                        onPress={handleApplyCoupon}
                        style={styles.applyBtn}
                      />
                    </View>
                    <HelperText
                      type={couponError ? 'error' : 'info'}
                      visible
                    >
                      {couponError ||
                        couponMessage ||
                        'Cupones demo: VENTO10 (10% dcto) o ENVIOGRATIS.'}
                    </HelperText>
                  </>
                )}
              </Card.Content>
            </Card>

            <Card style={styles.summaryCard}>
              <Card.Title title="Resumen de compra" />
              <Card.Content style={styles.summaryContent}>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Subtotal</Text>
                  <Text style={styles.summaryValue}>{formatCurrency(subtotal)}</Text>
                </View>
                {discount > 0 && (
                  <View style={styles.summaryRow}>
                    <Text style={styles.discountLabel}>
                      Descuento ({coupon?.code})
                    </Text>
                    <Text style={styles.discountValue}>
                      -{formatCurrency(discount)}
                    </Text>
                  </View>
                )}
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Envío</Text>
                  <Text style={styles.summaryValue}>
                    {shipping === 0 ? 'Gratis' : formatCurrency(shipping)}
                  </Text>
                </View>
                <Divider />
                <View style={styles.summaryRow}>
                  <Text variant="titleMedium" style={styles.totalLabel}>
                    Total
                  </Text>
                  <Text variant="titleLarge" style={styles.totalValue}>
                    {formatCurrency(total)}
                  </Text>
                </View>

                <AppButton
                  label="Ir a pagar"
                  icon="credit-card-outline"
                  onPress={() => router.push('/checkout')}
                  style={styles.payBtn}
                />
              </Card.Content>
            </Card>
          </View>
        }
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: ventoColors.background,
  },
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
  itemCard: {
    backgroundColor: ventoColors.surface,
    borderRadius: 12,
    padding: spacing.md,
  },
  itemRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  thumb: {
    width: 88,
    height: 88,
    borderRadius: 8,
    backgroundColor: ventoColors.surfaceVariant,
  },
  itemInfo: {
    flex: 1,
    gap: 2,
  },
  brand: {
    color: ventoColors.textMuted,
    textTransform: 'uppercase',
  },
  itemTitle: {
    color: ventoColors.text,
    fontWeight: '700',
  },
  price: {
    color: ventoColors.primary,
    fontWeight: '800',
    marginTop: 2,
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
  },
  qtyControls: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: ventoColors.border,
    borderRadius: 8,
  },
  qtyBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnDisabled: {
    opacity: 0.35,
  },
  qtyBtnText: {
    fontSize: 18,
    fontWeight: '700',
    color: ventoColors.text,
  },
  qtyValue: {
    minWidth: 28,
    textAlign: 'center',
    fontWeight: '700',
    color: ventoColors.text,
  },
  deleteBtn: {
    padding: spacing.sm,
  },
  footer: {
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  summaryCard: {
    backgroundColor: ventoColors.surface,
    borderRadius: 12,
  },
  couponBox: {
    gap: spacing.xs,
  },
  appliedRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  couponChip: {
    backgroundColor: '#dcfce7',
  },
  couponInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  couponInput: {
    flex: 1,
    backgroundColor: ventoColors.surface,
  },
  applyBtn: {
    marginTop: 6,
  },
  summaryContent: {
    gap: spacing.sm,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    color: ventoColors.textMuted,
  },
  summaryValue: {
    color: ventoColors.text,
    fontWeight: '600',
  },
  discountLabel: {
    color: ventoColors.successDark,
    fontWeight: '600',
  },
  discountValue: {
    color: ventoColors.successDark,
    fontWeight: '700',
  },
  totalLabel: {
    color: ventoColors.text,
    fontWeight: '800',
  },
  totalValue: {
    color: ventoColors.primary,
    fontWeight: '800',
  },
  payBtn: {
    marginTop: spacing.sm,
  },
});
