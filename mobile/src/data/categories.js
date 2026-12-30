export const PRODUCT_CATEGORIES = [
  { id: 'todos', nombre: 'Todos', icon: 'apps', color: '#111827' },
  { id: 'tecnologia', nombre: 'Tecnología', icon: 'laptop', color: '#0284c7' },
  { id: 'celulares', nombre: 'Celulares', icon: 'cellphone', color: '#4f46e5' },
  { id: 'hogar-cocina', nombre: 'Hogar y Cocina', icon: 'home-variant-outline', color: '#0f766e' },
  { id: 'alimentacion', nombre: 'Alimentación', icon: 'food-apple-outline', color: '#16a34a' },
  { id: 'accesorios-vehiculos', nombre: 'Accesorios para vehículos', icon: 'car-outline', color: '#ea580c' },
  { id: 'libros-instrumentos', nombre: 'Libros e instrumentos musicales', icon: 'music-note-outline', color: '#9333ea' },
  { id: 'ropa-moda-calzado', nombre: 'Ropa, moda y calzado', icon: 'tshirt-crew-outline', color: '#db2777' },
  { id: 'juguetes-ninos', nombre: 'Juguetes y Niños', icon: 'puzzle-outline', color: '#d97706' },
  { id: 'utiles-libreria', nombre: 'Útiles y librería', icon: 'notebook-outline', color: '#0891b2' },
  { id: 'otros-productos', nombre: 'Otros', icon: 'shape-outline', color: '#4b5563' },
];

export const SERVICE_CATEGORIES = [
  { id: 'todos', nombre: 'Todos', icon: 'apps', color: '#0284c7' },
  { id: 'computacion-tecnologia', nombre: 'Computación y Tecnología', icon: 'monitor-cog', color: '#0284c7' },
  { id: 'servicios-domesticos', nombre: 'Servicios domésticos', icon: 'broom', color: '#16a34a' },
  { id: 'servicios-profesionales', nombre: 'Servicios profesionales', icon: 'briefcase-outline', color: '#4f46e5' },
  { id: 'vehiculos', nombre: 'Vehículos', icon: 'car-wrench', color: '#ea580c' },
  { id: 'confeccion-ropa', nombre: 'Confección de ropa y vestuario', icon: 'scissors-cutting', color: '#db2777' },
  {
    id: 'banqueteria-alimentacion',
    nombre: 'Servicio de banquetería, repostería y alimentación en general',
    shortLabel: 'Banquetería',
    icon: 'silverware-fork-knife',
    color: '#d97706',
  },
  { id: 'otros-servicios', nombre: 'Otros', icon: 'dots-grid', color: '#4b5563' },
];

// Todas las categorías de productos para mostrar en Inicio
export const HOME_PRODUCT_CATEGORIES = PRODUCT_CATEGORIES.filter((c) => c.id !== 'todos');

// Todas las categorías de servicios para mostrar en Inicio
export const HOME_SERVICE_CATEGORIES = SERVICE_CATEGORIES.filter((c) => c.id !== 'todos');

export const HOME_HIGHLIGHT_CATEGORIES = HOME_PRODUCT_CATEGORIES;
