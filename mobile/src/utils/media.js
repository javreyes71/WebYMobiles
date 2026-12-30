import { API_BASE_URL } from '../services/api';

const FALLBACK_IMAGES = [
  require('../../assets/productos/prod_1.png'),
  require('../../assets/productos/prod_2.png'),
  require('../../assets/productos/prod_3.png'),
  require('../../assets/productos/prod_4.png'),
  require('../../assets/productos/prod_5.png'),
  require('../../assets/productos/prod_6.png'),
];

export const getFallbackImage = (seed = 0) => {
  const str = String(seed);
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) % FALLBACK_IMAGES.length;
  }
  return FALLBACK_IMAGES[Math.abs(hash) % FALLBACK_IMAGES.length];
};

export const resolveItemImageSource = (item) => {
  const raw = item?.image || item?.mainImage || '';
  if (typeof raw === 'string' && raw.trim().length > 0) {
    const trimmed = raw.trim();
    if (/^https?:\/\//i.test(trimmed)) {
      return { uri: trimmed };
    }
    if (trimmed.startsWith('/') && API_BASE_URL) {
      return { uri: `${API_BASE_URL}${trimmed}` };
    }
  }
  return getFallbackImage(item?.sku || item?.id || item?.nombre || 0);
};
