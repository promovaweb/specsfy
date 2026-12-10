/**
 * Fake data of the Settings routes (`/settings/profile`, `/settings/security`,
 * `/settings/appearance`) for Agenda Clara.
 */
import { createFaker, DEFAULT_MOCKUP_SEED } from '../shared';

export type DataVariant = 'default' | 'empty' | 'error';

export interface RouteContext {
  params?: Record<string, string>;
  query?: Record<string, string>;
  seed?: number;
}

const PASSWORD_RULES = 'minlength: 12; required: lower; required: upper; required: digit;';

/** `GET /settings/profile` */
export function profile(variant: DataVariant = 'default', context: RouteContext = {}) {
  createFaker(context.seed ?? DEFAULT_MOCKUP_SEED, 600);

  if (variant === 'error') {
    return {
      errors: {
        email: 'Este e-mail já está em uso em outra conta da Agenda Clara.',
      },
      flash: { error: 'Não foi possível atualizar seu perfil agora.' },
    };
  }

  if (variant === 'empty') {
    return {
      status: null,
    };
  }

  return {
    status: null,
  };
}

/** `GET /settings/security` */
export function security(variant: DataVariant = 'default', context: RouteContext = {}) {
  createFaker(context.seed ?? DEFAULT_MOCKUP_SEED, 610);

  if (variant === 'error') {
    return {
      passwordRules: PASSWORD_RULES,
      canManageTwoFactor: true,
      requiresConfirmation: false,
      twoFactorEnabled: false,
      canManagePasskeys: true,
      passkeys: [],
      errors: {
        current_password: 'A senha atual informada não confere.',
      },
      flash: { error: 'Verifique os dados de segurança e tente novamente.' },
    };
  }

  if (variant === 'empty') {
    return {
      passwordRules: PASSWORD_RULES,
      canManageTwoFactor: true,
      requiresConfirmation: false,
      twoFactorEnabled: false,
      canManagePasskeys: true,
      passkeys: [],
    };
  }

  return {
    passwordRules: PASSWORD_RULES,
    canManageTwoFactor: true,
    requiresConfirmation: true,
    twoFactorEnabled: true,
    canManagePasskeys: true,
    passkeys: [
      {
        id: 1,
        name: 'MacBook Pro · Ana Silva',
        authenticator: 'iCloud Keychain',
        created_at_diff: 'há 3 meses',
        last_used_at_diff: 'há 2 horas',
      },
      {
        id: 2,
        name: 'iPhone 16 · Recepção Clínica Sorriso',
        authenticator: 'Face ID',
        created_at_diff: 'há 3 semanas',
        last_used_at_diff: 'ontem',
      },
    ],
  };
}

/** `GET /settings/appearance` */
export function appearance(variant: DataVariant = 'default', context: RouteContext = {}) {
  createFaker(context.seed ?? DEFAULT_MOCKUP_SEED, 620);

  if (variant === 'error') {
    return {
      flash: { error: 'Não foi possível salvar a preferência de tema.' },
    };
  }

  return {};
}
