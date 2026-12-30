import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card, HelperText, List, Text, TextInput } from 'react-native-paper';
import AppButton from '../src/components/atoms/AppButton';
import { useAuth } from '../src/context/AuthContext';
import { useCart } from '../src/context/CartContext';
import { ventoApi } from '../src/services/api';
import { spacing, ventoColors } from '../src/theme';
import { containsEmoji, EMAIL_MAX_LENGTH, validateEmail } from '../src/utils/validators';

const FAQS = [
  {
    q: '¿Cuánto demora el despacho?',
    a: 'Entre 24 y 72 horas hábiles en regiones principales. Envío gratis sobre $50.000.',
  },
  {
    q: '¿Cómo funcionan las cotizaciones de servicios?',
    a: 'Envías tu solicitud desde el detalle del servicio con fecha y comuna; el proveedor responde en tu bandeja.',
  },
  {
    q: '¿Qué cupones están disponibles?',
    a: 'Puedes probar VENTO10 (10% dcto), VENTO20 (20% dcto) o ENVIOGRATIS en tu carrito.',
  },
];

export default function ContactoScreen() {
  const { user } = useAuth();
  const { tickets, addTicket } = useCart();
  const insets = useSafeAreaInsets();

  const [correo, setCorreo] = useState(user?.correo || '');
  const [asunto, setAsunto] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [sentNotice, setSentNotice] = useState('');

  const handleSend = async () => {
    if (sending) return;
    const next = {};
    const c = correo.trim().toLowerCase();
    const a = asunto.trim();
    const m = mensaje.trim();

    if (!validateEmail(c)) next.correo = 'Ingresa un correo válido (ej: nombre@dominio.cl).';
    if (a.length < 4) next.asunto = 'Ingresa un asunto de al menos 4 caracteres.';
    else if (containsEmoji(a)) next.asunto = 'El asunto no puede contener emojis.';
    if (m.length < 10) next.mensaje = 'Describe tu consulta (mínimo 10 caracteres).';

    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }

    setSending(true);
    const apiRes = await ventoApi.enviarContacto({
      nombre: user?.nombre || c.split('@')[0],
      correo: c,
      asunto: a,
      mensaje: m,
    });
    setSending(false);

    const ticket = addTicket({ correo: c, asunto: a, mensaje: m });
    const ticketId = apiRes.success && apiRes.data?.codigo ? apiRes.data.codigo : ticket.id;
    setAsunto('');
    setMensaje('');
    setErrors({});
    setSentNotice(`Ticket ${ticketId} enviado. Te responderemos pronto a ${c}.`);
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
          <Card.Title title="Preguntas frecuentes" />
          <Card.Content>
            {FAQS.map((faq) => (
              <List.Accordion
                key={faq.q}
                title={faq.q}
                titleNumberOfLines={2}
                style={styles.accordion}
              >
                <Text variant="bodySmall" style={styles.faqAnswer}>
                  {faq.a}
                </Text>
              </List.Accordion>
            ))}
          </Card.Content>
        </Card>

        <Card style={styles.card}>
          <Card.Title
            title="Enviar ticket de soporte"
            subtitle="Respuesta estimada en menos de 24 horas"
          />
          <Card.Content style={styles.form}>
            <TextInput
              label="Tu correo"
              value={correo}
              onChangeText={(t) => {
                setCorreo(t);
                if (errors.correo) setErrors((p) => ({ ...p, correo: '' }));
                if (sentNotice) setSentNotice('');
              }}
              mode="outlined"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={EMAIL_MAX_LENGTH}
              error={Boolean(errors.correo)}
            />
            <HelperText type="error" visible={Boolean(errors.correo)}>
              {errors.correo}
            </HelperText>

            <TextInput
              label="Asunto"
              value={asunto}
              onChangeText={(t) => {
                setAsunto(t);
                if (errors.asunto) setErrors((p) => ({ ...p, asunto: '' }));
              }}
              mode="outlined"
              maxLength={80}
              error={Boolean(errors.asunto)}
            />
            <HelperText type="error" visible={Boolean(errors.asunto)}>
              {errors.asunto}
            </HelperText>

            <TextInput
              label="Mensaje"
              value={mensaje}
              onChangeText={(t) => {
                setMensaje(t);
                if (errors.mensaje) setErrors((p) => ({ ...p, mensaje: '' }));
              }}
              mode="outlined"
              multiline
              numberOfLines={4}
              maxLength={400}
              error={Boolean(errors.mensaje)}
            />
            <HelperText type="error" visible={Boolean(errors.mensaje)}>
              {errors.mensaje}
            </HelperText>

            {Boolean(sentNotice) && (
              <View style={styles.successBox}>
                <Text style={styles.successText}>{sentNotice}</Text>
              </View>
            )}

            <AppButton
              label="Enviar ticket"
              icon="send-outline"
              loading={sending}
              onPress={handleSend}
            />
          </Card.Content>
        </Card>

        {tickets.length > 0 && (
          <Card style={styles.card}>
            <Card.Title title={`Mis tickets (${tickets.length})`} />
            <Card.Content style={styles.ticketList}>
              {tickets.slice(0, 5).map((t) => (
                <View key={t.id} style={styles.ticketRow}>
                  <Text variant="bodyMedium" style={styles.ticketTitle} numberOfLines={1}>
                    {t.id} · {t.asunto}
                  </Text>
                  <Text variant="labelSmall" style={styles.ticketMeta}>
                    {t.fecha} · {t.estado}
                  </Text>
                </View>
              ))}
            </Card.Content>
          </Card>
        )}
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
  accordion: {
    backgroundColor: ventoColors.surface,
    paddingHorizontal: 0,
  },
  faqAnswer: {
    color: ventoColors.textMuted,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    lineHeight: 18,
  },
  form: {
    gap: 2,
  },
  successBox: {
    backgroundColor: '#f0fdf4',
    borderColor: '#bbf7d0',
    borderWidth: 1,
    borderRadius: 8,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  successText: {
    color: ventoColors.successDark,
    fontSize: 13,
  },
  ticketList: {
    gap: spacing.sm,
  },
  ticketRow: {
    gap: 2,
  },
  ticketTitle: {
    color: ventoColors.text,
    fontWeight: '700',
  },
  ticketMeta: {
    color: ventoColors.textMuted,
  },
});
