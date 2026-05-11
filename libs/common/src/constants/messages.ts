export const USER_PATTERNS = {
  CREATE: 'user.create',
  FIND_ALL: 'user.findAll',
  FIND_ONE: 'user.findOne',
  UPDATE: 'user.update',
  DELETE: 'user.delete',
} as const;

export const PAYMENT_PATTERNS = {
  CREATE: 'payment.create',
  FIND_ALL: 'payment.findAll',
  FIND_ONE: 'payment.findOne',
  FIND_BY_USER: 'payment.findByUser',
  UPDATE: 'payment.update',
  DELETE: 'payment.delete',
} as const;

export const SERVICE_TOKENS = {
  USER_SERVICE: 'USER_SERVICE',
  PAYMENT_SERVICE: 'PAYMENT_SERVICE',
} as const;
