import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from './AuthContext';
import { ventoApi } from '../services/api';

const AVAILABLE_COUPONS = {
  VENTO10: { code: 'VENTO10', type: 'percent', value: 10, label: '10% de descuento' },
  VENTO20: { code: 'VENTO20', type: 'percent', value: 20, label: '20% de descuento' },
  ENVIOGRATIS: { code: 'ENVIOGRATIS', type: 'shipping', value: 0, label: 'Envío gratis' },
};

const BASE_SHIPPING = 3990;
const FREE_SHIPPING_THRESHOLD = 50000;

const CartContext = createContext(null);

const getItemKey = (item) =>
  String(item?.sku || item?.codigo || item?.id || item?.nombre || '').toUpperCase();

const buildScopedKeys = (scope) => ({
  CART: `vento_mobile_${scope}_cart_v2`,
  WISHLIST: `vento_mobile_${scope}_wishlist_v2`,
  COUPON: `vento_mobile_${scope}_coupon_v2`,
  ORDERS: `vento_mobile_${scope}_orders_v2`,
  ADDRESSES: `vento_mobile_${scope}_addresses_v2`,
  QUOTES: `vento_mobile_${scope}_quotes_v2`,
  REVIEWS: `vento_mobile_${scope}_reviews_v2`,
  TICKETS: `vento_mobile_${scope}_tickets_v2`,
});

const mapServerOrder = (o) => ({
  id: String(o.id),
  fecha: o.fecha || '',
  items: Array.isArray(o.items)
    ? o.items.map((it) => ({
        sku: it.sku || it.id,
        nombre: it.title || it.nombre || it.sku,
        precio: Number(it.price ?? it.precio ?? 0),
        quantity: Number(it.quantity ?? 1),
      }))
    : [],
  subtotal: Number(o.subtotal ?? 0),
  discount: Number(o.descuento ?? 0),
  shipping: Number(o.envio ?? 0),
  total: Number(o.total ?? 0),
  couponCode: o.cuponCodigo || null,
  paymentMethod: 'Orden Vento',
  cardLast4: '',
  address: o.direccionDespacho || '',
  comuna: '',
  estado: o.estado || 'En Preparación',
  courier: o.courier || '',
  trackingCodigo: o.trackingCodigo || '',
  fromServer: true,
});

const mapServerQuote = (q) => ({
  id: String(q.id),
  serviceSku: q.servicioId || '',
  serviceName: q.servicioNombre || 'Servicio',
  categoria: 'Servicio',
  precioRef: Number(q.precioReferencial ?? 0),
  fecha: q.fechaDeseada || '',
  comuna: q.correoContacto || '',
  detalle: q.detalles || '',
  creadaEl: q.fechaCreacion || '',
  estado: q.estado || 'Pendiente',
  fromServer: true,
});

export function CartProvider({ children }) {
  const { user, isAuthenticated, refreshSession } = useAuth();
  const userRun = user?.run || user?.id || '';
  const scope = isAuthenticated && userRun ? String(userRun).toUpperCase() : 'guest';
  const keys = useMemo(() => buildScopedKeys(scope), [scope]);

  const [items, setItems] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [coupon, setCoupon] = useState(null);
  const [orders, setOrders] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [quotes, setQuotes] = useState([]);
  const [reviewsBySku, setReviewsBySku] = useState({});
  const [tickets, setTickets] = useState([]);
  const [hydratedScope, setHydratedScope] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      setHydratedScope('');
      try {
        const [
          rawCart,
          rawWish,
          rawCoupon,
          rawOrders,
          rawAddr,
          rawQuotes,
          rawReviews,
          rawTickets,
        ] = await Promise.all([
          AsyncStorage.getItem(keys.CART),
          AsyncStorage.getItem(keys.WISHLIST),
          AsyncStorage.getItem(keys.COUPON),
          AsyncStorage.getItem(keys.ORDERS),
          AsyncStorage.getItem(keys.ADDRESSES),
          AsyncStorage.getItem(keys.QUOTES),
          AsyncStorage.getItem(keys.REVIEWS),
          AsyncStorage.getItem(keys.TICKETS),
        ]);

        if (!active) return;

        setItems(rawCart ? JSON.parse(rawCart) : []);
        setWishlist(rawWish ? JSON.parse(rawWish) : []);
        setCoupon(rawCoupon ? JSON.parse(rawCoupon) : null);
        const localOrders = rawOrders ? JSON.parse(rawOrders) : [];
        const localAddr = rawAddr ? JSON.parse(rawAddr) : [];
        const localQuotes = rawQuotes ? JSON.parse(rawQuotes) : [];
        setReviewsBySku(rawReviews ? JSON.parse(rawReviews) : {});
        setTickets(rawTickets ? JSON.parse(rawTickets) : []);

        if (isAuthenticated && userRun) {
          const [ordRes, quoteRes] = await Promise.all([
            ventoApi.getMisOrdenes(),
            ventoApi.getCotizaciones(),
          ]);

          if (!active) return;

          if (ordRes.success && Array.isArray(ordRes.data)) {
            const serverOrders = ordRes.data.map(mapServerOrder);
            const serverIds = new Set(serverOrders.map((o) => o.id));
            setOrders([
              ...serverOrders,
              ...localOrders.filter((o) => !o.fromServer && !serverIds.has(o.id)),
            ]);
          } else {
            setOrders(localOrders);
          }

          if (quoteRes.success && Array.isArray(quoteRes.data)) {
            const serverQuotes = quoteRes.data.map(mapServerQuote);
            const serverQIds = new Set(serverQuotes.map((q) => q.id));
            setQuotes([
              ...serverQuotes,
              ...localQuotes.filter((q) => !q.fromServer && !serverQIds.has(q.id)),
            ]);
          } else {
            setQuotes(localQuotes);
          }

          const serverAddrs = Array.isArray(user?.direcciones)
            ? user.direcciones.map((d) => ({
                id: String(d.id ?? d.idDireccion ?? Date.now()),
                serverId: d.id ?? d.idDireccion,
                alias: d.alias || 'Dirección',
                direccion: d.calle || d.direccion || '',
                comuna: d.comuna || d.comunaNombre || '',
                isDefault: Boolean(d.esPredeterminada),
              }))
            : [];
          setAddresses(serverAddrs.length > 0 ? serverAddrs : localAddr);
        } else {
          setOrders(localOrders);
          setAddresses(localAddr);
          setQuotes(localQuotes);
        }
      } catch {
        if (!active) return;
        setItems([]);
        setWishlist([]);
        setCoupon(null);
        setOrders([]);
        setAddresses([]);
        setQuotes([]);
        setReviewsBySku({});
        setTickets([]);
      } finally {
        if (active) setHydratedScope(scope);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [keys, scope, isAuthenticated, userRun, user?.direcciones]);

  const isHydrated = hydratedScope === scope;

  useEffect(() => {
    if (!isHydrated) return;
    AsyncStorage.setItem(keys.CART, JSON.stringify(items)).catch(() => {});
  }, [items, keys.CART, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    AsyncStorage.setItem(keys.WISHLIST, JSON.stringify(wishlist)).catch(() => {});
  }, [wishlist, keys.WISHLIST, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    if (coupon) {
      AsyncStorage.setItem(keys.COUPON, JSON.stringify(coupon)).catch(() => {});
    } else {
      AsyncStorage.removeItem(keys.COUPON).catch(() => {});
    }
  }, [coupon, keys.COUPON, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    AsyncStorage.setItem(keys.ORDERS, JSON.stringify(orders)).catch(() => {});
  }, [orders, keys.ORDERS, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    AsyncStorage.setItem(keys.ADDRESSES, JSON.stringify(addresses)).catch(() => {});
  }, [addresses, keys.ADDRESSES, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    AsyncStorage.setItem(keys.QUOTES, JSON.stringify(quotes)).catch(() => {});
  }, [quotes, keys.QUOTES, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    AsyncStorage.setItem(keys.REVIEWS, JSON.stringify(reviewsBySku)).catch(() => {});
  }, [reviewsBySku, keys.REVIEWS, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    AsyncStorage.setItem(keys.TICKETS, JSON.stringify(tickets)).catch(() => {});
  }, [tickets, keys.TICKETS, isHydrated]);

  const addToCart = useCallback((product, quantity = 1) => {
    const key = getItemKey(product);
    if (!key) return { ok: false, message: 'Producto inválido.' };

    const maxStock = Math.max(0, Math.min(10, Number(product?.stock ?? 10)));
    if (maxStock <= 0) {
      return { ok: false, message: 'Este producto está sin stock disponible.' };
    }

    const safeQty = Math.max(1, Math.min(maxStock, Math.floor(Number(quantity) || 1)));

    setItems((prev) => {
      const idx = prev.findIndex((entry) => entry.key === key);
      if (idx >= 0) {
        const updated = [...prev];
        const nextQty = Math.min(maxStock, updated[idx].quantity + safeQty);
        updated[idx] = { ...updated[idx], quantity: nextQty, maxStock };
        return updated;
      }
      return [
        ...prev,
        {
          key,
          sku: product.sku || product.id || key,
          nombre: product.nombre || product.title || 'Producto',
          marca: product.marca || product.brand || '',
          categoria: product.categoria || 'Producto',
          precio: Number(product.precio ?? product.price ?? 0),
          image: product.image || product.mainImage || '',
          quantity: safeQty,
          maxStock,
          tipo: 'Producto',
        },
      ];
    });

    return { ok: true, message: 'Agregado al carrito.' };
  }, []);

  const updateQuantity = useCallback((key, nextQty) => {
    const num = Math.floor(Number(nextQty));
    if (Number.isNaN(num) || num < 1) return;
    setItems((prev) =>
      prev.map((entry) =>
        entry.key === key
          ? { ...entry, quantity: Math.max(1, Math.min(entry.maxStock || 10, num)) }
          : entry
      )
    );
  }, []);

  const removeFromCart = useCallback((key) => {
    setItems((prev) => prev.filter((entry) => entry.key !== key));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setCoupon(null);
  }, []);

  const applyCoupon = useCallback(
    async (rawCode) => {
      const code = String(rawCode || '').trim().toUpperCase();
      if (!code) {
        return { ok: false, message: 'Ingresa un código de cupón.' };
      }

      const currentSubtotal = items.reduce(
        (sum, entry) => sum + entry.precio * entry.quantity,
        0
      );

      const apiRes = await ventoApi.validarCupon(code, currentSubtotal);
      if (apiRes.success && apiRes.data) {
        const c = apiRes.data;
        const tipo = String(c.tipo || 'porcentaje').toLowerCase();
        const normalized = {
          code: c.codigo || c.code || code,
          type:
            tipo === 'envio'
              ? 'shipping'
              : tipo === 'fijo'
                ? 'fixed'
                : 'percent',
          value: Number(c.valor ?? 0),
          minimoCompra: Number(c.minimoCompra ?? 0),
          label: c.label || c.descripcion || code,
        };
        setCoupon(normalized);
        return {
          ok: true,
          message: `Cupón ${normalized.code} aplicado (${normalized.label}).`,
        };
      }

      if (apiRes.status === 400 || apiRes.status === 404) {
        return {
          ok: false,
          message: apiRes.message || 'Cupón inválido o inactivo.',
        };
      }

      const found = AVAILABLE_COUPONS[code];
      if (!found) {
        return {
          ok: false,
          message: 'Cupón no válido o vencido. Prueba con VENTO10 o ENVIOGRATIS.',
        };
      }
      setCoupon(found);
      return { ok: true, message: `Cupón ${found.code} aplicado (${found.label}).` };
    },
    [items]
  );

  const removeCoupon = useCallback(() => {
    setCoupon(null);
  }, []);

  const isInWishlist = useCallback(
    (item) => {
      const key = getItemKey(item);
      return wishlist.some((entry) => entry.key === key);
    },
    [wishlist]
  );

  const toggleWishlist = useCallback((item, type = 'producto') => {
    const key = getItemKey(item);
    if (!key) return false;
    let added = false;
    setWishlist((prev) => {
      const exists = prev.some((entry) => entry.key === key);
      if (exists) {
        added = false;
        return prev.filter((entry) => entry.key !== key);
      }
      added = true;
      return [{ key, type, item }, ...prev];
    });
    return added;
  }, []);

  const removeFromWishlist = useCallback((key) => {
    setWishlist((prev) => prev.filter((entry) => entry.key !== key));
  }, []);

  const summary = useMemo(() => {
    const itemCount = items.reduce((sum, entry) => sum + entry.quantity, 0);
    const subtotal = items.reduce((sum, entry) => sum + entry.precio * entry.quantity, 0);
    const meetsMin =
      !coupon?.minimoCompra || subtotal >= Number(coupon.minimoCompra);
    const discount =
      coupon && meetsMin && subtotal > 0
        ? coupon.type === 'percent'
          ? Math.round((subtotal * coupon.value) / 100)
          : coupon.type === 'fixed'
            ? Math.min(subtotal, Math.round(coupon.value))
            : 0
        : 0;
    const afterDiscount = Math.max(0, subtotal - discount);
    const shipping =
      afterDiscount === 0 ||
      afterDiscount >= FREE_SHIPPING_THRESHOLD ||
      (coupon?.type === 'shipping' && meetsMin)
        ? 0
        : BASE_SHIPPING;
    const total = afterDiscount + shipping;

    return {
      itemCount,
      subtotal,
      discount,
      shipping,
      total,
    };
  }, [items, coupon]);

  // Nota de seguridad: nunca se guarda el número completo de tarjeta ni el CVV
  const recordOrder = useCallback(
    async ({ paymentMethod, cardLast4 = '', address, comuna }) => {
      if (isAuthenticated) {
        const apiRes = await ventoApi.createOrden({
          compradorId: userRun,
          items: items.map((entry) => ({
            id: entry.sku,
            sku: entry.sku,
            tipo: 'Producto',
            title: entry.nombre,
            quantity: entry.quantity,
            price: entry.precio,
          })),
          cuponCodigo: coupon?.code || null,
          direccionDespacho: address,
          comuna,
          region: 'RM',
          medioPago: paymentMethod,
          ultimos4DigitosTarjeta: cardLast4 ? String(cardLast4).slice(-4) : null,
        });

        if (apiRes.success && apiRes.data) {
          const syncedOrder = {
            ...mapServerOrder(apiRes.data),
            paymentMethod,
            cardLast4: cardLast4 ? String(cardLast4).slice(-4) : '',
            comuna,
          };
          setOrders((prev) => [syncedOrder, ...prev]);
          setItems([]);
          setCoupon(null);
          return syncedOrder;
        }
      }

      const code = `VNT-${String(Date.now()).slice(-6)}`;
      const localOrder = {
        id: code,
        fecha: new Date().toLocaleDateString('es-CL'),
        items: items.map((entry) => ({
          sku: entry.sku,
          nombre: entry.nombre,
          precio: entry.precio,
          quantity: entry.quantity,
        })),
        subtotal: summary.subtotal,
        discount: summary.discount,
        shipping: summary.shipping,
        total: summary.total,
        couponCode: coupon?.code || null,
        paymentMethod,
        cardLast4: cardLast4 ? String(cardLast4).slice(-4) : '',
        address,
        comuna,
        estado: 'En Preparación',
        fromServer: false,
      };
      setOrders((prev) => [localOrder, ...prev]);
      setItems([]);
      setCoupon(null);
      return localOrder;
    },
    [isAuthenticated, userRun, items, summary, coupon]
  );

  const addAddress = useCallback(
    async ({ alias, direccion, comuna }) => {
      if (isAuthenticated && userRun) {
        const res = await ventoApi.addDireccionUsuario(userRun, {
          alias,
          calle: direccion,
          comuna,
          esPredeterminada: addresses.length === 0,
        });
        if (res.success) {
          await refreshSession();
        }
      }

      const id = `DIR-${Date.now()}`;
      setAddresses((prev) => {
        const isFirst = prev.length === 0;
        return [{ id, alias, direccion, comuna, isDefault: isFirst }, ...prev];
      });
    },
    [isAuthenticated, userRun, addresses.length, refreshSession]
  );

  const removeAddress = useCallback(
    async (id) => {
      const target = addresses.find((a) => a.id === id);
      if (isAuthenticated && userRun && target?.serverId) {
        await ventoApi.deleteDireccionUsuario(userRun, target.serverId);
      }

      setAddresses((prev) => {
        const next = prev.filter((a) => a.id !== id);
        if (next.length > 0 && !next.some((a) => a.isDefault)) {
          next[0] = { ...next[0], isDefault: true };
        }
        return next;
      });
    },
    [addresses, isAuthenticated, userRun]
  );

  const setDefaultAddress = useCallback((id) => {
    setAddresses((prev) =>
      prev.map((a) => ({ ...a, isDefault: a.id === id }))
    );
  }, []);

  const addQuote = useCallback(
    async ({ service, fecha, comuna, detalle }) => {
      if (isAuthenticated) {
        const apiRes = await ventoApi.createCotizacion({
          compradorId: userRun,
          servicioId: service?.sku || service?.codigo || '',
          nombreContacto: user?.nombre || 'Comprador Vento',
          correoContacto: user?.correo || '',
          telefonoContacto: user?.telefono || '',
          fechaDeseada: fecha || 'Por coordinar',
          modalidadPreferida: service?.modalidad || 'Presencial',
          detalles: `${comuna ? `Comuna: ${comuna}. ` : ''}${detalle}`,
        });

        if (apiRes.success && apiRes.data) {
          const synced = mapServerQuote(apiRes.data);
          setQuotes((prev) => [synced, ...prev]);
          return synced;
        }
      }

      const quote = {
        id: `COT-${String(Date.now()).slice(-6)}`,
        serviceSku: service?.sku || service?.codigo || '',
        serviceName: service?.nombre || service?.title || 'Servicio',
        categoria: service?.categoria || 'Servicio',
        precioRef: Number(service?.precio ?? service?.price ?? 0),
        fecha,
        comuna,
        detalle,
        creadaEl: new Date().toLocaleDateString('es-CL'),
        estado: 'Pendiente',
        fromServer: false,
      };
      setQuotes((prev) => [quote, ...prev]);
      return quote;
    },
    [isAuthenticated, userRun, user]
  );

  const addReview = useCallback(
    async (skuKey, { autor, rating, comentario, tipo = 'Producto' }) => {
      const key = String(skuKey || '').toUpperCase();
      if (!key) return null;

      if (isAuthenticated) {
        const apiRes = await ventoApi.createResena({
          tipo,
          itemId: key,
          rating: Math.max(1, Math.min(5, Math.round(Number(rating) || 5))),
          comentario: String(comentario || '').trim(),
        });
        if (apiRes.success && apiRes.data) {
          const r = apiRes.data;
          setReviewsBySku((prev) => ({
            ...prev,
            [key]: [r, ...(prev[key] || [])],
          }));
          return r;
        }
      }

      const review = {
        id: `REV-${Date.now()}`,
        autor: autor || 'Comprador Vento',
        rating: Math.max(1, Math.min(5, Math.round(Number(rating) || 5))),
        comentario: String(comentario || '').trim(),
        fecha: new Date().toLocaleDateString('es-CL'),
        verificada: true,
      };
      setReviewsBySku((prev) => ({
        ...prev,
        [key]: [review, ...(prev[key] || [])],
      }));
      return review;
    },
    [isAuthenticated]
  );

  const addTicket = useCallback(({ asunto, mensaje, correo }) => {
    const ticket = {
      id: `TCK-${String(Date.now()).slice(-6)}`,
      asunto,
      mensaje,
      correo,
      fecha: new Date().toLocaleDateString('es-CL'),
      estado: 'Recibido',
    };
    setTickets((prev) => [ticket, ...prev]);
    return ticket;
  }, []);

  return (
    <CartContext.Provider
      value={{
        items,
        wishlist,
        coupon,
        orders,
        addresses,
        quotes,
        reviewsBySku,
        tickets,
        ...summary,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        applyCoupon,
        removeCoupon,
        isInWishlist,
        toggleWishlist,
        removeFromWishlist,
        recordOrder,
        addAddress,
        removeAddress,
        setDefaultAddress,
        addQuote,
        addReview,
        addTicket,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart debe usarse dentro de CartProvider.');
  }
  return ctx;
}
