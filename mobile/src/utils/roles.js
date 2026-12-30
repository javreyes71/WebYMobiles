export const ROLES = {
  ADMIN: 'Admin',
  VENDEDOR_PRODUCTO: 'VendedorProducto',
  PROVEEDOR_SERVICIO: 'ProveedorServicio',
  COMPRADOR: 'Comprador',
};

export const ROLE_LABELS = {
  [ROLES.ADMIN]: 'Administrador General',
  [ROLES.VENDEDOR_PRODUCTO]: 'Vendedor de Productos',
  [ROLES.PROVEEDOR_SERVICIO]: 'Proveedor de Servicios',
  [ROLES.COMPRADOR]: 'Comprador',
};

export const ACCOUNT_STATUS = {
  ACTIVO: 'Activo',
  SUSPENDIDO: 'Suspendido',
};

export const APPROVAL_STATUS = {
  NO_APLICA: 'NoAplica',
  PENDIENTE: 'Pendiente',
  APROBADO: 'Aprobado',
  RECHAZADO: 'Rechazado',
};

export const getRoleLabel = (role) => ROLE_LABELS[role] || role || 'Comprador';

export const hasRole = (user, targetRole) => {
  if (!user) return false;
  const roles = Array.isArray(user.rolesHabilitados) ? user.rolesHabilitados : [];
  return user.rol === targetRole || roles.includes(targetRole);
};
