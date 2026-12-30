import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

const TOKEN_KEY = 'vento_auth_token';
const REMEMBER_RUT_KEY = 'vento_remember_rut';

// Token JWT: almacenamiento cifrado con expo-secure-store (nunca guardar la contraseña)
export const saveToken = async (token) => {
  if (!token) {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    return;
  }
  await SecureStore.setItemAsync(TOKEN_KEY, token);
};

export const getToken = async () => {
  try {
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    return null;
  }
};

export const removeToken = async () => {
  try {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch {
    // ignore
  }
};

// Preferencia no sensible: solo el RUT recordado para facilitar el próximo inicio de sesión.
export const saveRememberedRut = async (rut) => {
  try {
    if (!rut) {
      await AsyncStorage.removeItem(REMEMBER_RUT_KEY);
      return;
    }
    await AsyncStorage.setItem(REMEMBER_RUT_KEY, rut);
  } catch {
    // ignore
  }
};

export const getRememberedRut = async () => {
  try {
    return await AsyncStorage.getItem(REMEMBER_RUT_KEY);
  } catch {
    return null;
  }
};
