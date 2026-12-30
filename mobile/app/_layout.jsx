import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '../src/context/AuthContext';
import { CartProvider } from '../src/context/CartContext';
import { ventoColors, ventoPaperTheme } from '../src/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <PaperProvider theme={ventoPaperTheme}>
        <AuthProvider>
          <CartProvider>
            <StatusBar style="light" />
            <Stack
              screenOptions={{
                headerStyle: { backgroundColor: ventoColors.primary },
                headerTintColor: ventoColors.white,
                headerTitleStyle: { fontWeight: '700' },
                contentStyle: { backgroundColor: ventoColors.background },
              }}
            >
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="detalle" options={{ title: 'Detalle' }} />
              <Stack.Screen name="checkout" options={{ title: 'Finalizar compra' }} />
              <Stack.Screen name="favoritos" options={{ title: 'Lista de deseos' }} />
              <Stack.Screen name="pedidos" options={{ title: 'Mis pedidos' }} />
              <Stack.Screen name="cotizaciones" options={{ title: 'Mis cotizaciones' }} />
              <Stack.Screen name="direcciones" options={{ title: 'Libreta de direcciones' }} />
              <Stack.Screen name="contacto" options={{ title: 'Contacto y soporte' }} />
              <Stack.Screen name="panel-rol" options={{ title: 'Panel de gestión' }} />
              <Stack.Screen name="admin-productos" options={{ title: 'Gestionar productos' }} />
              <Stack.Screen name="admin-servicios" options={{ title: 'Gestionar servicios' }} />
              <Stack.Screen name="admin-usuarios" options={{ title: 'Usuarios y moderación' }} />
              <Stack.Screen name="admin-cupones" options={{ title: 'Gestionar cupones' }} />
              <Stack.Screen name="admin-tickets" options={{ title: 'Tickets de soporte' }} />
              <Stack.Screen name="login" options={{ title: 'Iniciar sesión' }} />
              <Stack.Screen name="register" options={{ title: 'Crear cuenta' }} />
              <Stack.Screen
                name="cambiar-password"
                options={{ title: 'Cambiar contraseña' }}
              />
            </Stack>
          </CartProvider>
        </AuthProvider>
      </PaperProvider>
    </SafeAreaProvider>
  );
}
