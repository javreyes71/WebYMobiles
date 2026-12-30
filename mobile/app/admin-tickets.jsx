import { useCallback, useEffect, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ActivityIndicator,
  Card,
  Chip,
  Dialog,
  HelperText,
  Portal,
  Snackbar,
  Text,
  TextInput,
} from 'react-native-paper';
import AppButton from '../src/components/atoms/AppButton';
import { useAuth } from '../src/context/AuthContext';
import { ventoApi } from '../src/services/api';
import { spacing, ventoColors } from '../src/theme';
import { ROLES } from '../src/utils/roles';

export default function AdminTicketsScreen() {
  const { user, isAuthenticated } = useAuth();
  const insets = useSafeAreaInsets();
  const isAdmin = isAuthenticated && user?.rol === ROLES.ADMIN;

  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [snackbar, setSnackbar] = useState('');

  const [target, setTarget] = useState(null);
  const [respuesta, setRespuesta] = useState('');
  const [respError, setRespError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');

    const res = await ventoApi.getTicketsAdmin();
    if (res.success && Array.isArray(res.data)) {
      setTickets(res.data);
    } else {
      setError(res.message || 'No pudimos cargar los tickets.');
    }
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    if (isAdmin) load();
  }, [isAdmin, load]);

  if (!isAdmin) {
    return (
      <View style={styles.centered}>
        <Text variant="titleMedium" style={styles.title}>
          Solo Administradores
        </Text>
        <AppButton label="Volver" mode="outlined" onPress={() => router.back()} />
      </View>
    );
  }

  const handleReply = async () => {
    if (!target || saving) return;
    const text = respuesta.trim();
    if (text.length < 4) {
      setRespError('Ingresa una respuesta de al menos 4 caracteres.');
      return;
    }

    setSaving(true);
    setRespError('');
    const codigo = target.codigo || target.id;
    const res = await ventoApi.responderTicketAdmin(codigo, {
      respuestaAdmin: text,
      estado: 'Respondido',
    });
    setSaving(false);

    if (res.success) {
      setTarget(null);
      setRespuesta('');
      setSnackbar(`Ticket ${codigo} respondido.`);
      load(true);
    } else {
      setRespError(res.message || 'No se pudo enviar la respuesta.');
    }
  };

  return (
    <View style={styles.screen}>
      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator animating size="large" color={ventoColors.primary} />
          <Text style={styles.muted}>Cargando tickets...</Text>
        </View>
      ) : error ? (
        <View style={styles.centered}>
          <Text style={styles.errorText}>{error}</Text>
          <AppButton label="Reintentar" icon="refresh" onPress={() => load()} />
        </View>
      ) : (
        <FlatList
          data={tickets}
          keyExtractor={(t, idx) => String(t.codigo || t.id || idx)}
          refreshing={refreshing}
          onRefresh={() => load(true)}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: insets.bottom + spacing.xl },
          ]}
          ListEmptyComponent={
            <View style={styles.centered}>
              <Text style={styles.muted}>No hay tickets de soporte.</Text>
            </View>
          }
          renderItem={({ item: t }) => (
            <Card style={styles.card}>
              <Card.Title
                title={t.asunto || 'Consulta'}
                subtitle={`${t.codigo || t.id} · ${t.correo || t.email || ''}`}
                right={() => (
                  <Chip
                    compact
                    style={[
                      styles.chip,
                      t.estado === 'Respondido' ? styles.chipOk : styles.chipWarn,
                    ]}
                  >
                    {t.estado || 'Abierto'}
                  </Chip>
                )}
              />
              <Card.Content style={styles.body}>
                <Text variant="bodyMedium" style={styles.msg}>
                  {t.mensaje}
                </Text>
                {Boolean(t.respuestaAdmin) && (
                  <Text variant="bodySmall" style={styles.replyText}>
                    Respuesta Admin: {t.respuestaAdmin}
                  </Text>
                )}
                <AppButton
                  label={t.respuestaAdmin ? 'Editar respuesta' : 'Responder'}
                  icon="reply"
                  mode="outlined"
                  onPress={() => {
                    setTarget(t);
                    setRespuesta(t.respuestaAdmin || '');
                    setRespError('');
                  }}
                />
              </Card.Content>
            </Card>
          )}
        />
      )}

      <Portal>
        <Dialog visible={Boolean(target)} onDismiss={() => setTarget(null)}>
          <Dialog.Title>Responder ticket</Dialog.Title>
          <Dialog.Content>
            <TextInput
              label="Respuesta para el usuario"
              value={respuesta}
              onChangeText={(t) => {
                setRespuesta(t);
                if (respError) setRespError('');
              }}
              mode="outlined"
              multiline
              numberOfLines={4}
              maxLength={400}
              error={Boolean(respError)}
            />
            <HelperText type="error" visible={Boolean(respError)}>
              {respError}
            </HelperText>
          </Dialog.Content>
          <Dialog.Actions>
            <AppButton label="Cancelar" mode="text" onPress={() => setTarget(null)} />
            <AppButton label="Enviar" loading={saving} onPress={handleReply} />
          </Dialog.Actions>
        </Dialog>
      </Portal>

      <Snackbar
        visible={Boolean(snackbar)}
        onDismiss={() => setSnackbar('')}
        duration={2500}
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
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  title: {
    fontWeight: '800',
    color: ventoColors.text,
  },
  muted: {
    color: ventoColors.textMuted,
    textAlign: 'center',
  },
  errorText: {
    color: ventoColors.error,
    textAlign: 'center',
  },
  list: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  card: {
    backgroundColor: ventoColors.surface,
    borderRadius: 12,
  },
  chip: {
    marginRight: spacing.md,
  },
  chipOk: {
    backgroundColor: '#dcfce7',
  },
  chipWarn: {
    backgroundColor: '#fef3c7',
  },
  body: {
    gap: spacing.sm,
  },
  msg: {
    color: ventoColors.text,
  },
  replyText: {
    color: ventoColors.successDark,
    fontWeight: '600',
  },
});
