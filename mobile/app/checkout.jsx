import { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import {
  Card,
  Divider,
  HelperText,
  RadioButton,
  Text,
  TextInput,
} from 'react-native-paper';
import AppButton from '../src/components/atoms/AppButton';
import { useAuth } from '../src/context/AuthContext';
import { useCart } from '../src/context/CartContext';
import { spacing, ventoColors } from '../src/theme';
import { containsEmoji, formatCurrency } from '../src/utils/validators';

const formatCardNumber = (raw) =>
  String(raw || '')
    .replace(/\D/g, '')
    .slice(0, 16)
    .replace(/(.{4})/g, '$1 ')
    .trim();

const formatExpiry = (raw) => {
  const digits = String(raw || '').replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
};

const isExpiryValid = (value) => {
  const match = /^(\d{2})\/(\d{2})$/.exec(value);
  if (!match) return false;
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  if (month < 1 || month > 12) return false;
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  return year > currentYear || (year === currentYear && month >= currentMonth);
};

export default function CheckoutScreen() {
  const { isAuthenticated } = useAuth();
  const { items, subtotal, discount, shipping, total, coupon, addresses, recordOrder } = useCart();
  const insets = useSafeAreaInsets();
  const inFlightRef = useRef(false);

  const defaultAddr = addresses.find((a) => a.isDefault) || addresses[0] || null;
  const [address, setAddress] = useState(defaultAddr?.direccion || '');
  const [comuna, setComuna] = useState(defaultAddr?.comuna || '');
  const [paymentMethod, setPaymentMethod] = useState('tarjeta');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  if (confirmedOrder) {
    return (
      <View style={[styles.successWrap, { paddingBottom: insets.bottom + spacing.xl }]}>
        <MaterialCommunityIcons
          name="check-circle"
          size={72}
          color={ventoColors.success}
        />
        <Text variant="headlineSmall" style={styles.successTitle}>
          ¡Pedido confirmado!
        </Text>
        <Text variant="bodyMedium" style={styles.successText}>
          Orden {confirmedOrder.id} por {formatCurrency(confirmedOrder.total)}.
          {confirmedOrder.cardLast4
            ? ` Pagado con tarjeta terminada en •••• ${confirmedOrder.cardLast4}.`
            : ` Método: ${confirmedOrder.paymentMethod}.`}
        </Text>
        <Text variant="bodySmall" style={styles.muted}>
          (Pasarela simulada para demostración; no se realizó ningún cobro real ni se guardó el CVV.)
        </Text>
        <AppButton
          label="Volver al Inicio"
          icon="home-outline"
          onPress={() => router.replace('/(tabs)')}
          style={styles.fullBtn}
        />
      </View>
    );
  }

  if (!isAuthenticated) {
    return (
      <View style={[styles.successWrap, { paddingBottom: insets.bottom + spacing.xl }]}>
        <MaterialCommunityIcons
          name="account-lock-outline"
          size={64}
          color={ventoColors.primary}
        />
        <Text variant="titleLarge" style={styles.successTitle}>
          Inicia sesión para finalizar tu compra
        </Text>
        <Text variant="bodyMedium" style={styles.muted}>
          Tu carrito ({items.length} producto{items.length === 1 ? '' : 's'}) seguirá guardado al volver.
        </Text>
        <AppButton
          label="Iniciar sesión"
          icon="login"
          onPress={() => router.push('/login')}
          style={styles.fullBtn}
        />
        <AppButton
          label="Crear cuenta"
          mode="outlined"
          icon="account-plus-outline"
          onPress={() => router.push('/register')}
          style={styles.fullBtn}
        />
      </View>
    );
  }

  if (items.length === 0) {
    return (
      <View style={[styles.successWrap, { paddingBottom: insets.bottom + spacing.xl }]}>
        <Text variant="titleMedium" style={styles.successTitle}>
          No tienes productos para pagar
        </Text>
        <AppButton
          label="Ir a la Tienda"
          icon="storefront-outline"
          onPress={() => router.replace('/(tabs)/tienda')}
        />
      </View>
    );
  }

  const handleConfirm = async () => {
    if (submitting || inFlightRef.current) return; // Prevención de doble toque

    const nextErrors = {};
    const cleanAddr = address.trim();
    const cleanComuna = comuna.trim();

    if (cleanAddr.length < 5) {
      nextErrors.address = 'Ingresa tu dirección completa (mínimo 5 caracteres).';
    } else if (containsEmoji(cleanAddr)) {
      nextErrors.address = 'La dirección no puede contener emojis.';
    }

    if (cleanComuna.length < 2) {
      nextErrors.comuna = 'Ingresa tu comuna o ciudad.';
    } else if (containsEmoji(cleanComuna)) {
      nextErrors.comuna = 'La comuna no puede contener emojis.';
    }

    let last4 = '';
    if (paymentMethod === 'tarjeta') {
      const digits = cardNumber.replace(/\D/g, '');
      if (digits.length < 13 || digits.length > 16) {
        nextErrors.cardNumber = 'Ingresa un número de tarjeta ficticia válido (13 a 16 dígitos).';
      } else {
        last4 = digits.slice(-4);
      }
      if (!isExpiryValid(expiry)) {
        nextErrors.expiry = 'El vencimiento ya pasó o no es válido. Usa MM/AA.';
      }
      if (!/^\d{3,4}$/.test(cvv)) {
        nextErrors.cvv = 'Ingresa un CVV de 3 o 4 dígitos.';
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    inFlightRef.current = true;

    try {
      const order = await recordOrder({
        paymentMethod:
          paymentMethod === 'tarjeta'
            ? 'Tarjeta (ficticia)'
            : paymentMethod === 'transferencia'
              ? 'Transferencia bancaria'
              : 'Webpay (simulado)',
        cardLast4: last4,
        address: cleanAddr,
        comuna: cleanComuna,
      });
      // Limpiamos el CVV inmediatamente de memoria
      setCvv('');
      setCardNumber('');
      setConfirmedOrder(order);
    } finally {
      setSubmitting(false);
      inFlightRef.current = false;
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingBottom: insets.bottom + spacing.xxl },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <Card style={styles.card}>
          <Card.Title title="1. Datos de despacho" />
          <Card.Content style={styles.fields}>
            <TextInput
              label="Dirección (calle y número)"
              value={address}
              onChangeText={(text) => {
                setAddress(text);
                if (errors.address) setErrors((p) => ({ ...p, address: '' }));
              }}
              mode="outlined"
              placeholder="Ej: Av. Providencia 1234, Depto 402"
              maxLength={120}
              error={Boolean(errors.address)}
            />
            <HelperText type="error" visible={Boolean(errors.address)}>
              {errors.address}
            </HelperText>

            <TextInput
              label="Comuna / Ciudad"
              value={comuna}
              onChangeText={(text) => {
                setComuna(text);
                if (errors.comuna) setErrors((p) => ({ ...p, comuna: '' }));
              }}
              mode="outlined"
              placeholder="Ej: Concepción"
              maxLength={60}
              error={Boolean(errors.comuna)}
            />
            <HelperText type="error" visible={Boolean(errors.comuna)}>
              {errors.comuna}
            </HelperText>
          </Card.Content>
        </Card>

        <Card style={styles.card}>
          <Card.Title
            title="2. Medio de pago"
            subtitle="Entorno de prueba: no se realizan cobros reales"
          />
          <Card.Content style={styles.fields}>
            <RadioButton.Group
              onValueChange={(val) => setPaymentMethod(val)}
              value={paymentMethod}
            >
              <RadioButton.Item label="Tarjeta crédito / débito (ficticia)" value="tarjeta" />
              <RadioButton.Item label="Webpay (simulado)" value="webpay" />
              <RadioButton.Item label="Transferencia bancaria" value="transferencia" />
            </RadioButton.Group>

            {paymentMethod === 'tarjeta' && (
              <View style={styles.cardFields}>
                <TextInput
                  label="Número de tarjeta (ficticia)"
                  value={cardNumber}
                  onChangeText={(text) => {
                    setCardNumber(formatCardNumber(text));
                    if (errors.cardNumber) setErrors((p) => ({ ...p, cardNumber: '' }));
                  }}
                  mode="outlined"
                  placeholder="4111 1111 1111 1111"
                  keyboardType="number-pad"
                  maxLength={19}
                  error={Boolean(errors.cardNumber)}
                />
                <HelperText type="error" visible={Boolean(errors.cardNumber)}>
                  {errors.cardNumber}
                </HelperText>

                <View style={styles.rowInputs}>
                  <View style={styles.halfField}>
                    <TextInput
                      label="Vencimiento (MM/AA)"
                      value={expiry}
                      onChangeText={(text) => {
                        setExpiry(formatExpiry(text));
                        if (errors.expiry) setErrors((p) => ({ ...p, expiry: '' }));
                      }}
                      mode="outlined"
                      placeholder="12/28"
                      keyboardType="number-pad"
                      maxLength={5}
                      error={Boolean(errors.expiry)}
                    />
                    <HelperText type="error" visible={Boolean(errors.expiry)}>
                      {errors.expiry}
                    </HelperText>
                  </View>

                  <View style={styles.halfField}>
                    <TextInput
                      label="CVV"
                      value={cvv}
                      onChangeText={(text) => {
                        setCvv(text.replace(/\D/g, '').slice(0, 4));
                        if (errors.cvv) setErrors((p) => ({ ...p, cvv: '' }));
                      }}
                      mode="outlined"
                      placeholder="123"
                      keyboardType="number-pad"
                      secureTextEntry
                      maxLength={4}
                      error={Boolean(errors.cvv)}
                    />
                    <HelperText type="error" visible={Boolean(errors.cvv)}>
                      {errors.cvv}
                    </HelperText>
                  </View>
                </View>
              </View>
            )}
          </Card.Content>
        </Card>

        <Card style={styles.card}>
          <Card.Title title="3. Resumen" />
          <Card.Content style={styles.summary}>
            <View style={styles.row}>
              <Text style={styles.label}>Productos ({items.length})</Text>
              <Text style={styles.value}>{formatCurrency(subtotal)}</Text>
            </View>
            {discount > 0 && (
              <View style={styles.row}>
                <Text style={styles.discount}>Descuento ({coupon?.code})</Text>
                <Text style={styles.discount}>-{formatCurrency(discount)}</Text>
              </View>
            )}
            <View style={styles.row}>
              <Text style={styles.label}>Envío</Text>
              <Text style={styles.value}>
                {shipping === 0 ? 'Gratis' : formatCurrency(shipping)}
              </Text>
            </View>
            <Divider />
            <View style={styles.row}>
              <Text variant="titleMedium" style={styles.totalLabel}>
                Total a pagar
              </Text>
              <Text variant="titleLarge" style={styles.totalValue}>
                {formatCurrency(total)}
              </Text>
            </View>

            <AppButton
              label={`Confirmar pago (${formatCurrency(total)})`}
              icon="lock-outline"
              onPress={handleConfirm}
              loading={submitting}
              style={styles.confirmBtn}
            />
          </Card.Content>
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: ventoColors.background,
  },
  container: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  card: {
    backgroundColor: ventoColors.surface,
    borderRadius: 12,
  },
  fields: {
    gap: 2,
  },
  cardFields: {
    marginTop: spacing.sm,
  },
  rowInputs: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  halfField: {
    flex: 1,
  },
  summary: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    color: ventoColors.textMuted,
  },
  value: {
    color: ventoColors.text,
    fontWeight: '600',
  },
  discount: {
    color: ventoColors.successDark,
    fontWeight: '600',
  },
  totalLabel: {
    color: ventoColors.text,
    fontWeight: '800',
  },
  totalValue: {
    color: ventoColors.primary,
    fontWeight: '800',
  },
  confirmBtn: {
    marginTop: spacing.md,
  },
  successWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
    gap: spacing.md,
    backgroundColor: ventoColors.background,
  },
  successTitle: {
    fontWeight: '800',
    color: ventoColors.text,
    textAlign: 'center',
  },
  successText: {
    color: ventoColors.text,
    textAlign: 'center',
    lineHeight: 22,
  },
  muted: {
    color: ventoColors.textMuted,
    textAlign: 'center',
  },
  fullBtn: {
    marginTop: spacing.md,
    width: '100%',
  },
});
