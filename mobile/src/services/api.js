import { getToken } from './storage';
import { CATALOG_PRODUCTS } from '../data/products';
import { CATALOG_SERVICES } from '../data/services';

const RAW_API_URL = (process.env.EXPO_PUBLIC_API_URL || '').trim();
export const API_BASE_URL = RAW_API_URL.replace(/\/+$/, '');

let unauthorizedHandler = null;

// Permite que AuthContext reaccione ante un 401 de una petición autenticada
// (sesión expirada o token inválido) sin acoplar el servicio HTTP a la navegación.
export const setUnauthorizedHandler = (handler) => {
  unauthorizedHandler = typeof handler === 'function' ? handler : null;
};

const notifyUnauthorized = () => {
  if (!unauthorizedHandler) return;
  try {
    unauthorizedHandler();
  } catch {
    // La sesión se limpia de forma defensiva; nunca debe romper la petición.
  }
};

const buildApiUrl = (path) => {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${normalized}`;
};

const buildQuery = (params = {}) =>
  Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
    .join('&');

/**
 * Cliente HTTP unificado para la API REST .NET 8 de Vento.
 * Mantiene el mismo contrato JSON del backend:
 * { success: boolean, message: string, data: any, errors: string[] | null }
 * y agrega `status` localmente para manejar códigos HTTP.
 */
export async function apiRequest(path, options = {}) {
  const {
    method = 'GET',
    body = null,
    auth = true,
    timeoutMs = 12000,
    notifyOnUnauthorized = true,
  } = options;

  if (!API_BASE_URL) {
    return {
      success: false,
      status: 0,
      message:
        'Falta configurar EXPO_PUBLIC_API_URL en el archivo .env. Copia .env.example y define la URL de la API.',
      data: null,
      errors: null,
    };
  }

  const headers = {
    Accept: 'application/json',
    ...(body !== null ? { 'Content-Type': 'application/json' } : {}),
  };

  if (auth) {
    const token = await getToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(buildApiUrl(path), {
      method,
      headers,
      body: body !== null ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    if (response.status === 204) {
      return {
        success: true,
        status: 204,
        message: 'Operación completada.',
        data: null,
        errors: null,
      };
    }

    let payload = null;
    try {
      const text = await response.text();
      payload = text ? JSON.parse(text) : null;
    } catch {
      payload = null;
    }

    if (!response.ok) {
      if (response.status === 401 && auth && notifyOnUnauthorized) {
        notifyUnauthorized();
      }
      return {
        success: false,
        status: response.status,
        message:
          payload?.message ||
          `No pudimos completar la solicitud (HTTP ${response.status}).`,
        data: null,
        errors: Array.isArray(payload?.errors) ? payload.errors : null,
      };
    }

    // No asumir éxito por recibir HTTP 200: el contrato exige `success` booleano.
    if (!payload || typeof payload !== 'object' || typeof payload.success !== 'boolean') {
      return {
        success: false,
        status: response.status,
        message: 'Respuesta inesperada del servidor. Intenta nuevamente.',
        data: null,
        errors: null,
      };
    }

    return {
      success: payload.success,
      status: response.status,
      message:
        payload.message ||
        (payload.success ? 'Operación completada.' : 'La operación no se pudo completar.'),
      data: payload.data ?? null,
      errors: Array.isArray(payload.errors) ? payload.errors : null,
    };
  } catch (err) {
    const isTimeout = err?.name === 'AbortError';
    return {
      success: false,
      status: 0,
      message: isTimeout
        ? 'El servidor tardó demasiado en responder. Verifica tu conexión.'
        : `No pudimos conectar con el servidor (${API_BASE_URL}). Revisa tu red Wi-Fi.`,
      data: null,
      errors: null,
    };
  } finally {
    clearTimeout(timer);
  }
}

const enrichWithImage = (item, catalog) => {
  const raw = typeof item?.image === 'string' ? item.image.trim() : '';
  if (/^https?:\/\//i.test(raw)) return item;

  const targetCat = String(item?.categoria || item?.categoriaNombre || '').trim().toLowerCase();
  const targetName = String(item?.nombre || item?.title || '').trim().toLowerCase();

  const match =
    catalog.find(
      (c) =>
        targetName &&
        String(c.nombre || '').toLowerCase().includes(targetName.slice(0, 14)) &&
        /^https?:\/\//i.test(String(c.image || ''))
    ) ||
    catalog.find(
      (c) =>
        targetCat &&
        String(c.categoria || '').toLowerCase() === targetCat &&
        /^https?:\/\//i.test(String(c.image || ''))
    ) ||
    catalog.find((c) => /^https?:\/\//i.test(String(c.image || '')));

  if (!match) return item;
  return {
    ...item,
    image: match.image,
    mainImage: match.image,
  };
};

export const ventoApi = {
  health: () => apiRequest('/api/health', { auth: false }),

  login: (rut, password) =>
    apiRequest('/api/auth/login', {
      method: 'POST',
      auth: false,
      body: { rut, password },
    }),

  register: (payload) =>
    apiRequest('/api/auth/register', {
      method: 'POST',
      auth: false,
      body: payload,
    }),

  me: () => apiRequest('/api/auth/me', { auth: true }),

  recuperarPassword: (identifier) =>
    apiRequest('/api/auth/recuperar', {
      method: 'POST',
      auth: false,
      body: { identifier },
    }),

  // El backend responde 401 también cuando la contraseña actual es incorrecta:
  // este formulario se encarga de distinguir ese caso antes de cerrar la sesión.
  changePassword: ({ currentPassword, newPassword }) =>
    apiRequest('/api/auth/cambiar-password', {
      method: 'POST',
      auth: true,
      notifyOnUnauthorized: false,
      body: { currentPassword, newPassword },
    }),

  getProductos: async (params = {}) => {
    const qs = buildQuery({
      categoria: params.categoria,
      busqueda: params.busqueda,
    });
    const res = await apiRequest(`/api/productos${qs ? `?${qs}` : ''}`, { auth: false });
    const apiItems = res.success && Array.isArray(res.data) ? res.data : [];

    const seen = new Set();
    const merged = [];
    for (const rawItem of [...apiItems, ...CATALOG_PRODUCTS]) {
      const item = enrichWithImage(rawItem, CATALOG_PRODUCTS);
      const key = String(item?.sku || item?.id || item?.nombre || '').toUpperCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      merged.push(item);
    }

    const cat = (params.categoria || '').trim().toLowerCase();
    const q = (params.busqueda || '').trim().toLowerCase();
    const filtered = merged.filter((item) => {
      if (cat && cat !== 'todos') {
        const itemCat = String(item?.categoria || item?.categoriaNombre || '').trim().toLowerCase();
        if (itemCat !== cat) return false;
      }
      if (q) {
        const haystack = [
          item?.nombre,
          item?.title,
          item?.marca,
          item?.brand,
          item?.categoria,
          item?.subcategoria,
          item?.descripcion,
          item?.sku,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return {
      success: true,
      status: res.status || 200,
      message: res.success ? res.message : 'Mostrando catálogo local de Vento.',
      data: filtered,
      errors: null,
    };
  },

  getProductoBySku: (sku) =>
    apiRequest(`/api/productos/${encodeURIComponent(sku)}`, { auth: true }),

  // === CRUD Productos (VendedorProducto / Admin) ===
  getMisProductos: () =>
    apiRequest('/api/productos/mis-publicaciones', { auth: true }),

  createProducto: (payload) =>
    apiRequest('/api/productos', { method: 'POST', auth: true, body: payload }),

  updateProducto: (sku, payload) =>
    apiRequest(`/api/productos/${encodeURIComponent(sku)}`, {
      method: 'PUT',
      auth: true,
      body: payload,
    }),

  patchProductoStock: (sku, stock) =>
    apiRequest(`/api/productos/${encodeURIComponent(sku)}/stock`, {
      method: 'PATCH',
      auth: true,
      body: { stock },
    }),

  deleteProducto: (sku) =>
    apiRequest(`/api/productos/${encodeURIComponent(sku)}`, {
      method: 'DELETE',
      auth: true,
    }),

  // === CRUD Servicios (ProveedorServicio / Admin) ===
  getMisServicios: () =>
    apiRequest('/api/servicios/mis-publicaciones', { auth: true }),

  createServicio: (payload) =>
    apiRequest('/api/servicios', { method: 'POST', auth: true, body: payload }),

  updateServicio: (sku, payload) =>
    apiRequest(`/api/servicios/${encodeURIComponent(sku)}`, {
      method: 'PUT',
      auth: true,
      body: payload,
    }),

  deleteServicio: (sku) =>
    apiRequest(`/api/servicios/${encodeURIComponent(sku)}`, {
      method: 'DELETE',
      auth: true,
    }),

  // === Admin: Usuarios y RBAC ===
  getUsuarios: () => apiRequest('/api/usuarios', { auth: true }),

  setUsuarioAprobacion: (id, payload) =>
    apiRequest(`/api/admin/usuarios/${encodeURIComponent(id)}/aprobacion`, {
      method: 'PATCH',
      auth: true,
      body: payload,
    }),

  setUsuarioEstado: (id, payload) =>
    apiRequest(`/api/admin/usuarios/${encodeURIComponent(id)}/estado`, {
      method: 'PATCH',
      auth: true,
      body: payload,
    }),

  deleteUsuario: (id) =>
    apiRequest(`/api/usuarios/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      auth: true,
    }),

  // === Admin: Moderación de catálogo ===
  getCatalogoPendientes: () =>
    apiRequest('/api/admin/catalogo/pendientes', { auth: true }),

  getAllProductosAdmin: () =>
    apiRequest('/api/productos?incluirTodos=true', { auth: true }),

  getAllServiciosAdmin: () =>
    apiRequest('/api/servicios?incluirTodos=true', { auth: true }),

  moderarProducto: (sku, payload) =>
    apiRequest(`/api/admin/catalogo/productos/${encodeURIComponent(sku)}/moderacion`, {
      method: 'PATCH',
      auth: true,
      body: payload,
    }),

  moderarServicio: (sku, payload) =>
    apiRequest(`/api/admin/catalogo/servicios/${encodeURIComponent(sku)}/moderacion`, {
      method: 'PATCH',
      auth: true,
      body: payload,
    }),

  // === Admin: Cupones CRUD ===
  getCupones: (incluirInactivos = false) =>
    apiRequest(`/api/cupones${incluirInactivos ? '?incluirInactivos=true' : ''}`, {
      auth: true,
    }),

  createCupon: (payload) =>
    apiRequest('/api/cupones', { method: 'POST', auth: true, body: payload }),

  patchCupon: (codigo, payload) =>
    apiRequest(`/api/cupones/${encodeURIComponent(codigo)}`, {
      method: 'PATCH',
      auth: true,
      body: payload,
    }),

  deleteCupon: (codigo) =>
    apiRequest(`/api/cupones/${encodeURIComponent(codigo)}`, {
      method: 'DELETE',
      auth: true,
    }),

  validarCupon: (codigo, subtotal = 0) =>
    apiRequest(
      `/api/cupones/validar/${encodeURIComponent(codigo)}?subtotal=${encodeURIComponent(String(subtotal))}`,
      { auth: false }
    ),

  enviarContacto: (payload) =>
    apiRequest('/api/contacto', {
      method: 'POST',
      auth: true,
      body: payload,
    }),

  // === Órdenes, Cotizaciones, Reseñas y Direcciones ===
  getMisOrdenes: () => apiRequest('/api/ordenes/mias', { auth: true }),

  createOrden: (payload) =>
    apiRequest('/api/ordenes', {
      method: 'POST',
      auth: true,
      body: payload,
    }),

  getCotizaciones: () => apiRequest('/api/cotizaciones', { auth: true }),

  createCotizacion: (payload) =>
    apiRequest('/api/cotizaciones', {
      method: 'POST',
      auth: true,
      body: payload,
    }),

  createResena: (payload) =>
    apiRequest('/api/resenas', {
      method: 'POST',
      auth: true,
      body: payload,
    }),

  addDireccionUsuario: (userId, payload) =>
    apiRequest(`/api/usuarios/${encodeURIComponent(userId)}/direcciones`, {
      method: 'POST',
      auth: true,
      body: payload,
    }),

  deleteDireccionUsuario: (userId, direccionId) =>
    apiRequest(
      `/api/usuarios/${encodeURIComponent(userId)}/direcciones/${encodeURIComponent(String(direccionId))}`,
      {
        method: 'DELETE',
        auth: true,
      }
    ),

  // === Admin: Tickets de soporte ===
  getTicketsAdmin: () =>
    apiRequest('/api/admin/tickets', { auth: true }),

  responderTicketAdmin: (codigo, payload) =>
    apiRequest(`/api/admin/tickets/${encodeURIComponent(codigo)}/respuesta`, {
      method: 'PATCH',
      auth: true,
      body: payload,
    }),

  // === Admin: Analítica BD2 ===
  getAnaliticaInventarioCritico: () =>
    apiRequest('/api/analitica/inventario-critico', { auth: true }),

  getAnaliticaRendimiento: () =>
    apiRequest('/api/analitica/rendimiento-emprendedores', { auth: true }),

  getServicios: async (params = {}) => {
    const qs = buildQuery({
      categoria: params.categoria,
      busqueda: params.busqueda,
    });
    const res = await apiRequest(`/api/servicios${qs ? `?${qs}` : ''}`, { auth: false });
    const apiItems = res.success && Array.isArray(res.data) ? res.data : [];

    const seen = new Set();
    const merged = [];
    for (const rawItem of [...apiItems, ...CATALOG_SERVICES]) {
      const item = enrichWithImage(rawItem, CATALOG_SERVICES);
      const key = String(item?.sku || item?.codigo || item?.id || item?.nombre || '').toUpperCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      merged.push(item);
    }

    const cat = (params.categoria || '').trim().toLowerCase();
    const q = (params.busqueda || '').trim().toLowerCase();
    const filtered = merged.filter((item) => {
      if (cat && cat !== 'todos') {
        const itemCat = String(item?.categoria || item?.categoriaNombre || '').trim().toLowerCase();
        if (itemCat !== cat) return false;
      }
      if (q) {
        const haystack = [
          item?.nombre,
          item?.title,
          item?.marca,
          item?.brand,
          item?.proveedorNombre,
          item?.categoria,
          item?.subcategoria,
          item?.descripcion,
          item?.sku,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return {
      success: true,
      status: res.status || 200,
      message: res.success ? res.message : 'Mostrando catálogo local de Vento.',
      data: filtered,
      errors: null,
    };
  },
};
