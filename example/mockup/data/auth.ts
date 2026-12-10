/**
 * Fake data of the Authentication routes (`/login`, `/register`,
 * `/forgot-password`, `/reset-password/:token`, `/user/confirm-password`,
 * `/two-factor-challenge`) for Agenda Clara.
 */
import { createFaker, DEFAULT_MOCKUP_SEED } from '../shared';

export type DataVariant = 'default' | 'empty' | 'error';

export interface RouteContext {
  params?: Record<string, string>;
  query?: Record<string, string>;
  seed?: number;
}

const PASSWORD_RULES = 'minlength: 12; required: lower; required: upper; required: digit;';

/** `GET /login` */
export function login(variant: DataVariant = 'default', context: RouteContext = {}) {
  createFaker(context.seed ?? DEFAULT_MOCKUP_SEED, 700);

  if (variant === 'error') {
    return {
      canResetPassword: true,
      teamInvitation: null,
      errors: {
        email: 'E-mail ou senha inválidos. Confira suas credenciais da Agenda Clara.',
      },
    };
  }

  if (variant === 'empty') {
    return {
      canResetPassword: true,
      teamInvitation: null,
    };
  }

  return {
    status: 'Acesse sua clínica na Agenda Clara para acompanhar os agendamentos do dia.',
    canResetPassword: true,
    teamInvitation: {
      code: 'INV-SORRISO-01',
      teamName: 'Clínica Sorriso',
    },
  };
}

/** `GET /register` */
export function register(variant: DataVariant = 'default', context: RouteContext = {}) {
  createFaker(context.seed ?? DEFAULT_MOCKUP_SEED, 710);

  if (variant === 'error') {
    return {
      passwordRules: PASSWORD_RULES,
      teamInvitation: null,
      errors: {
        email: 'Este e-mail já está cadastrado na Agenda Clara.',
      },
    };
  }

  if (variant === 'empty') {
    return {
      passwordRules: PASSWORD_RULES,
      teamInvitation: null,
    };
  }

  return {
    passwordRules: PASSWORD_RULES,
    teamInvitation: {
      code: 'INV-SORRISO-01',
      teamName: 'Clínica Sorriso',
    },
  };
}

/** `GET /forgot-password` */
export function forgotPassword(variant: DataVariant = 'default', context: RouteContext = {}) {
  createFaker(context.seed ?? DEFAULT_MOCKUP_SEED, 720);

  if (variant === 'error') {
    return {
      errors: {
        email: 'Não encontramos nenhuma conta com este e-mail.',
      },
    };
  }

  if (variant === 'empty') {
    return {};
  }

  return {
    status: 'Enviamos o link de redefinição de senha para ana@agendaclara.com.br.',
  };
}

/** `GET /reset-password/:token` */
export function resetPassword(variant: DataVariant = 'default', context: RouteContext = {}) {
  createFaker(context.seed ?? DEFAULT_MOCKUP_SEED, 730);
  const token = context.params?.token ?? 'token-redefinicao-agenda-clara';

  if (variant === 'error') {
    return {
      token,
      email: 'ana@agendaclara.com.br',
      passwordRules: PASSWORD_RULES,
      errors: {
        password: 'A nova senha precisa ter pelo menos 12 caracteres.',
      },
    };
  }

  if (variant === 'empty') {
    return {
      token,
      email: '',
      passwordRules: PASSWORD_RULES,
    };
  }

  return {
    token,
    email: 'ana@agendaclara.com.br',
    passwordRules: PASSWORD_RULES,
  };
}

/** `GET /user/confirm-password` */
export function confirmPassword(variant: DataVariant = 'default', context: RouteContext = {}) {
  createFaker(context.seed ?? DEFAULT_MOCKUP_SEED, 740);

  if (variant === 'error') {
    return {
      errors: {
        password: 'A senha informada está incorreta.',
      },
    };
  }

  return {};
}

/** `GET /two-factor-challenge` */
export function twoFactorChallenge(variant: DataVariant = 'default', context: RouteContext = {}) {
  createFaker(context.seed ?? DEFAULT_MOCKUP_SEED, 750);

  if (variant === 'error') {
    return {
      errors: {
        code: 'O código de verificação é inválido ou expirou.',
      },
    };
  }

  return {};
}
