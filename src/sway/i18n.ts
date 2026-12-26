/**
 * Internationalization (ES / EN) for Scortsway.
 * Native, discreet, and refined English translations aligned with Scortsway's tone.
 * Safe for both browser and SSR/Node environments.
 */

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  ATTRIBUTE_LABELS,
  ATTRIBUTE_OPTIONS,
  EDUCATION_AREA_LABELS,
  MEMBER_BADGE_LABELS,
  MODEL_LANGUAGES,
  MODEL_TYPE_LABELS,
  SERVICE_AUDIENCE_LABELS,
  SERVICE_PLACE_LABELS,
  TOKEN_LEDGER_LABELS,
  USER_LEVEL_LABELS,
  WANT_TYPE_LABELS,
  WHATSAPP_VISIBILITY_LABELS,
  type AttributeKey,
  type EducationArea,
  type MemberBadge,
  type ModelLanguage,
  type ModelService,
  type ModelType,
  type ServiceAudience,
  type ServicePlace,
  type TokenLedgerKind,
  type UserLevel,
  type WhatsappVisibility,
} from './services';
import type { LegalDocId, LegalDocument } from './legalDocs';
import type { RascaStatus } from './rasca';

export type AppLang = 'es' | 'en';

export const LANG_STORAGE_KEY = 'sway_lang';

const LANG_CHANGE_EVENT = 'sway:lang-change';

/** Reads persisted language from localStorage (defaults to 'es'). */
export function getStoredLang(): AppLang {
  if (typeof window === 'undefined') return 'es';
  try {
    const raw = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (raw === 'en' || raw === 'es') return raw;
  } catch {
    /* ignore storage restrictions */
  }
  return 'es';
}

/** Applies `<html lang="...">` on the document when running in a browser. */
export function applyDocumentLang(lang: AppLang): void {
  if (typeof document === 'undefined') return;
  try {
    document.documentElement.lang = lang;
  } catch {
    /* ignore */
  }
}

/** Persists language in localStorage, updates `<html lang>`, and notifies listeners. */
export function saveStoredLang(lang: AppLang): void {
  applyDocumentLang(lang);
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    /* ignore */
  }
  try {
    window.dispatchEvent(new CustomEvent<AppLang>(LANG_CHANGE_EVENT, { detail: lang }));
  } catch {
    /* ignore */
  }
}

/* ============================================================================
 * Domain Dictionaries (services, attributes, audiences, places, languages, etc.)
 * ========================================================================== */

export const SERVICE_TRANSLATIONS_EN: Record<ModelService | string, string> = {
  'Acompañamiento': 'Companionship',
  'Cenas y eventos': 'Dinners & events',
  'Despedida de solteros': 'Bachelor parties',
  'Novia por un día': 'Girlfriend for a day',
  'Masajes': 'Massages',
  'Encuentro suave': 'Soft encounter',
  'Encuentro completo': 'Full encounter',
  'Show privado': 'Private show',
  'Videollamada': 'Video call',
  'Viajes': 'Travel',
  'Solo conversar': 'Chat only',
  'Tríos': 'Threesomes',
  'Parejas': 'Couples',
  'Oral': 'Oral',
  'Anal': 'Anal',
  'Juego de roles': 'Roleplay',
  'Fetichismo': 'Fetish',
  'Dominación': 'Domination',
  'BDSM': 'BDSM',
  'Orgías': 'Orgies',
  'Otros': 'Other',
};

export const SERVICE_PLACE_TRANSLATIONS_EN: Record<ServicePlace, string> = {
  domicilio: 'Outcall',
  hotel: 'Hotel',
  propio: 'Incall',
};

export const SERVICE_AUDIENCE_TRANSLATIONS_EN: Record<ServiceAudience, string> = {
  mujeres: 'Women',
  hombres: 'Men',
  parejas: 'Couples',
  grupos: 'Groups',
};

export const MODEL_LANGUAGE_TRANSLATIONS_EN: Record<ModelLanguage, string> = {
  'Inglés': 'English',
  'Francés': 'French',
  'Portugués': 'Portuguese',
  'Italiano': 'Italian',
  'Alemán': 'German',
};

export const MODEL_TYPE_TRANSLATIONS_EN: Record<ModelType, string> = {
  chica: 'Woman',
  hombre: 'Man',
  pareja: 'Couple',
  trans: 'Trans',
};

export const WANT_TYPE_TRANSLATIONS_EN: Record<ModelType, string> = {
  chica: 'Women',
  hombre: 'Men',
  pareja: 'Couples',
  trans: 'Trans',
};

export const USER_LEVEL_TRANSLATIONS_EN: Record<UserLevel | MemberBadge, string> = {
  fantasma: 'Guest',
  registrado: 'Registered',
  caballero: 'Gentleman',
  oro: 'Gold Gentleman',
  platino: 'Platinum Gentleman',
  diamante: 'Diamond Gentleman',
};

export const WHATSAPP_VISIBILITY_TRANSLATIONS_EN: Record<WhatsappVisibility, string> = {
  publico: 'Public',
  registrados: 'Registered only',
  desactivado: 'Disabled',
};

export const EDUCATION_AREA_TRANSLATIONS_EN: Record<EducationArea, string> = {
  seguridad: 'Safety',
  marketing: 'Marketing',
  finanzas: 'Finances',
  bienestar: 'Wellness',
};

export const TOKEN_LEDGER_TRANSLATIONS_EN: Record<TokenLedgerKind, string> = {
  recharge: 'Token top-up',
  gift_membership: 'Membership gift',
  tip: 'Tip',
  fan_club: 'Fan Club',
  unlock: 'Exclusive content',
  boost: 'Profile boost',
  withdrawal_request: 'Payout request',
  withdrawal_paid: 'Payout completed',
  withdrawal_rejected: 'Payout declined (balance refunded)',
  gift_welcome: 'Welcome tokens',
};

export const RASCA_STATUS_TRANSLATIONS_EN: Record<RascaStatus, string> = {
  none: 'Not requested',
  pending: 'Under review',
  approved: 'Approved',
  rejected: 'Not approved',
};

export const ATTRIBUTE_KEY_TRANSLATIONS_EN: Record<AttributeKey, string> = {
  cuerpo: 'Body type',
  etnia: 'Ethnicity',
  ojos: 'Eyes',
  cabello: 'Hair',
  estatura: 'Height',
  tatuajes: 'Tattoos',
  piercings: 'Piercings',
};

export const ATTRIBUTE_OPTION_TRANSLATIONS_EN: Record<AttributeKey, Record<string, { f: string; m?: string }>> = {
  cuerpo: {
    delgado: { f: 'Slim', m: 'Slim' },
    atletico: { f: 'Athletic', m: 'Athletic' },
    promedio: { f: 'Average' },
    curvy: { f: 'Curvy' },
    voluptuoso: { f: 'Voluptuous' },
    musculoso: { f: 'Muscular', m: 'Muscular' },
    grande: { f: 'Plus size', m: 'Broad' },
  },
  etnia: {
    latina: { f: 'Latina', m: 'Latino' },
    mestiza: { f: 'Mixed', m: 'Mixed' },
    blanca: { f: 'White', m: 'White' },
    morena: { f: 'Olive / Tan', m: 'Olive / Tan' },
    afro: { f: 'Black / Afro-descendant' },
    asiatica: { f: 'Asian', m: 'Asian' },
    indigena: { f: 'Indigenous' },
  },
  ojos: {
    cafe: { f: 'Brown' },
    negros: { f: 'Black' },
    miel: { f: 'Hazel' },
    verdes: { f: 'Green' },
    azules: { f: 'Blue' },
    grises: { f: 'Gray' },
  },
  cabello: {
    negro: { f: 'Black' },
    castano: { f: 'Brown' },
    rubio: { f: 'Blonde' },
    pelirrojo: { f: 'Red' },
    otro: { f: 'Other color' },
  },
  estatura: {
    baja: { f: 'Petite · up to 5\'3"', m: 'Short · up to 5\'5"' },
    media: { f: 'Average · 5\'3"–5\'7"', m: 'Average · 5\'5"–5\'10"' },
    alta: { f: 'Tall · over 5\'7"', m: 'Tall · over 5\'10"' },
  },
  tatuajes: {
    si: { f: 'With tattoos' },
    no: { f: 'No tattoos' },
  },
  piercings: {
    si: { f: 'With piercings' },
    no: { f: 'No piercings' },
  },
};

export const SCHEDULE_DAYS_EN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

const MONTHS_ES_TO_EN: Record<string, string> = {
  ene: 'Jan',
  feb: 'Feb',
  mar: 'Mar',
  abr: 'Apr',
  may: 'May',
  jun: 'Jun',
  jul: 'Jul',
  ago: 'Aug',
  sep: 'Sep',
  oct: 'Oct',
  nov: 'Nov',
  dic: 'Dec',
};

/* ============================================================================
 * Legal Documents (EN)
 * ========================================================================== */

export const LEGAL_DOCUMENTS_EN: Record<LegalDocId, LegalDocument> = {
  terms: {
    id: 'terms',
    title: 'Terms & Conditions',
    shortLabel: 'Terms & Conditions',
    updatedNote: 'Draft text pending final legal review.',
    sections: [
      {
        heading: '1. Minimum age (18+)',
        body: 'Access to and use of Scortsway is strictly reserved for adults aged 18 and older. By creating an account, you represent and warrant that you meet the legal age of majority in your place of residence.',
      },
      {
        heading: '2. Content rules',
        body: 'All published content (photos, videos, text, and messages) must respect mutual consent. Publishing third-party material without authorization, illegal content, impersonation, harassment, or any content involving minors is strictly prohibited.',
      },
      {
        heading: '3. Tokens and Fan Club',
        body: 'Tokens are virtual in-app units used within Scortsway to unlock exclusive content, subscribe to a Fan Club for 30-day periods, or send voluntary support to other profiles. Tokens do not represent cash and do not accrue interest.',
      },
      {
        heading: '4. Account suspension',
        body: 'Scortsway may restrict, suspend, or terminate accounts that violate these rules, receive verified misconduct reports, attempt to defraud the token system, or compromise community safety.',
      },
    ],
  },
  privacy: {
    id: 'privacy',
    title: 'Privacy Policy',
    shortLabel: 'Privacy Policy',
    updatedNote: 'Draft text pending final legal review.',
    sections: [
      {
        heading: '1. Data we collect',
        body: 'We collect the information you provide when signing up and using the app: email address, username, city, age range, profile type, affinity preferences, photos, posts, and basic account activity.',
      },
      {
        heading: '2. How it is used',
        body: 'Your data is used to operate your account, compute affinity scores with other profiles, apply your visibility filters, process token activity, and protect platform security.',
      },
      {
        heading: '3. Sharing with third parties',
        body: 'We do not sell your personal data. We may share only the minimum information required with technology or payment providers when strictly necessary to operate the service, or when required by a valid legal authority.',
      },
      {
        heading: '4. Your rights',
        body: 'You can view, update, or correct your profile information at any time in Settings, adjust who can see you, and request deletion of your account and associated data.',
      },
    ],
  },
  sensitive: {
    id: 'sensitive',
    title: 'Sensitive Data Consent',
    shortLabel: 'Sensitive Data',
    updatedNote: 'Draft text pending final legal review.',
    sections: [
      {
        heading: '1. Verification photos',
        body: 'If you choose to verify your profile, you authorize the temporary processing of submitted images solely to confirm that the account belongs to a real person or couple. These images are never published to your gallery.',
      },
      {
        heading: '2. Affinity preferences',
        body: 'You voluntarily authorize the processing of your style, practice, interest, boundary, and connection preferences selected within the app, solely to show compatible profiles and improve your Scortsway experience.',
      },
    ],
  },
  adult: {
    id: 'adult',
    title: 'Adult Content Notice',
    shortLabel: 'Adult Content Notice',
    updatedNote: 'Draft text pending final legal review.',
    sections: [
      {
        heading: '1. Age confirmation',
        body: 'Scortsway is a private community for adults 18 and older focused on consensual connections. By continuing, you confirm that you are of legal age and voluntarily entering a space where adults may share preferences and intimate content.',
      },
      {
        heading: '2. Responsibility and discretion',
        body: 'You agree to respect the privacy of other members, never capture or redistribute private, Fan Club, or exclusive content outside the platform, and always maintain respectful conduct.',
      },
    ],
  },
  refunds: {
    id: 'refunds',
    title: 'Refund Policy',
    shortLabel: 'Refund Policy',
    updatedNote: 'Draft text pending final legal review.',
    sections: [
      {
        heading: '1. Purchased tokens',
        body: 'Token packages credited to your account are digital goods for immediate in-app consumption and are generally non-refundable once credited or used, except in cases of verifiable technical billing errors.',
      },
      {
        heading: '2. Fan Club and exclusive content',
        body: 'Fan Club subscriptions grant access for 30 days and do not auto-renew without your action. If a creator disables their Fan Club, active fans keep access until their paid period ends. Exclusive content unlocks are permanent and non-refundable.',
      },
    ],
  },
};

/* ============================================================================
 * Keyed Dictionary (t('nav.explore')) — dot-separated keys for clean usage
 * ========================================================================== */

export const I18N_KEYS: Record<string, { es: string; en: string }> = {
  // Brand & cover
  'brand.tagline': { es: 'Privado. Discreto.', en: 'Private. Discreet.' },
  'brand.taglineUpper': { es: 'PRIVADO · DISCRETO', en: 'PRIVATE · DISCREET' },
  'brand.privacyGuarantee': { es: 'Privacidad y seguridad garantizadas', en: 'Privacy & security guaranteed' },
  'cover.signup': { es: 'Regístrate', en: 'Sign up' },
  'cover.signupSub': { es: 'Acompañante o usuario', en: 'Companion or member' },
  'cover.login': { es: 'Entrar', en: 'Log in' },
  'cover.loginSub': { es: 'Exclusivo para usuarios registrados', en: 'Registered members only' },
  'cover.guest': { es: 'Explorar sin cuenta', en: 'Browse without an account' },
  'cover.guestNote': {
    es: 'Puedes explorar sin cuenta. El registro es rápido cuando quieras chatear, comentar o guardar.',
    en: 'You can browse without an account. Signing up takes seconds whenever you want to chat, comment, or save.',
  },

  // Navigation
  'nav.home': { es: 'Inicio', en: 'Feed' },
  'nav.feed': { es: 'Muro', en: 'Feed' },
  'nav.explore': { es: 'Explorar', en: 'Explore' },
  'nav.messages': { es: 'Mensajes', en: 'Messages' },
  'nav.profile': { es: 'Perfil', en: 'Profile' },
  'nav.education': { es: 'Educación', en: 'Education' },
  'nav.notifications': { es: 'Notificaciones', en: 'Notifications' },
  'nav.settings': { es: 'Ajustes', en: 'Settings' },
  'nav.publish': { es: 'Publicar', en: 'Post' },
  'nav.forYou': { es: 'Para ti', en: 'For you' },
  'nav.following': { es: 'Siguiendo', en: 'Following' },
  'nav.top': { es: 'Top', en: 'Top' },
  'nav.important': { es: 'Importante', en: 'Important' },

  // Common actions
  'common.save': { es: 'Guardar', en: 'Save' },
  'common.saving': { es: 'Guardando…', en: 'Saving…' },
  'common.saved': { es: 'Guardado.', en: 'Saved.' },
  'common.back': { es: 'Volver', en: 'Back' },
  'common.close': { es: 'Cerrar', en: 'Close' },
  'common.cancel': { es: 'Cancelar', en: 'Cancel' },
  'common.continue': { es: 'Continuar', en: 'Continue' },
  'common.confirm': { es: 'Confirmar', en: 'Confirm' },
  'common.loading': { es: 'Cargando…', en: 'Loading…' },
  'common.sending': { es: 'Enviando…', en: 'Sending…' },
  'common.logout': { es: 'Cerrar sesión', en: 'Log out' },
  'common.yes': { es: 'Sí', en: 'Yes' },
  'common.no': { es: 'No', en: 'No' },
  'common.later': { es: 'Más adelante', en: 'Later' },
  'common.all': { es: 'Todas', en: 'All' },
  'common.any': { es: 'Cualquiera', en: 'Any' },
  'common.optional': { es: 'Opcional', en: 'Optional' },
  'common.onRequest': { es: 'A consultar', en: 'On request' },
  'common.language': { es: 'Idioma', en: 'Language' },

  // Auth & Login
  'auth.loginTitle': { es: 'Entrar', en: 'Log in' },
  'auth.email': { es: 'Correo', en: 'Email' },
  'auth.emailFull': { es: 'Correo electrónico', en: 'Email address' },
  'auth.password': { es: 'Contraseña', en: 'Password' },
  'auth.key': { es: 'Clave', en: 'Password' },
  'auth.showPassword': { es: 'Ver clave', en: 'Show password' },
  'auth.hidePassword': { es: 'Ocultar clave', en: 'Hide password' },
  'auth.forgotPassword': { es: '¿Olvidaste tu clave? Recuperar cuenta', en: 'Forgot your password? Recover account' },
  'auth.recoverTitle': { es: 'Recuperar cuenta', en: 'Recover account' },
  'auth.recoverHint': {
    es: 'Solo correo y nick. Te enviamos las instrucciones a tu correo electrónico.',
    en: 'Just your email and username. We will send recovery instructions to your inbox.',
  },
  'auth.sendRecover': { es: 'Enviar instrucciones al correo', en: 'Send recovery instructions' },
  'auth.createAccount': { es: 'Crear cuenta', en: 'Create account' },
  'auth.continueGuest': { es: 'Continuar sin cuenta', en: 'Continue without an account' },

  // Explore
  'explore.title': { es: 'Explorar', en: 'Explore' },
  'explore.subtitle': {
    es: 'Acompañantes por ciudad, servicio y edad. Todo ocurre dentro de Scortsway.',
    en: 'Companions by city, service, and age. Everything happens inside Scortsway.',
  },
  'explore.searchCity': { es: 'Buscar ciudad', en: 'Search city' },
  'explore.nearMe': { es: 'Cerca de mí', en: 'Near me' },
  'explore.locating': { es: 'Ubicando…', en: 'Locating…' },
  'explore.sector': { es: 'Sector / Zona', en: 'Area / District' },
  'explore.allCity': { es: 'Toda la ciudad', en: 'Whole city' },
  'explore.allCities': { es: 'Todas las ciudades', en: 'All cities' },
  'explore.wantTypes': { es: 'Qué quiero ver', en: 'What I want to see' },
  'explore.modelType': { es: 'Tipo de acompañante', en: 'Companion type' },
  'explore.services': { es: 'Servicios', en: 'Services' },
  'explore.otherServices': { es: 'Otros servicios', en: 'Other services' },
  'explore.place': { es: 'Lugar', en: 'Location' },
  'explore.audiences': { es: 'Presta servicio a', en: 'Serves' },
  'explore.languages': { es: 'Idiomas (bilingüe)', en: 'Languages (bilingual)' },
  'explore.appearance': { es: 'Apariencia', en: 'Appearance' },
  'explore.age': { es: 'Edad', en: 'Age' },
  'explore.status': { es: 'Estado', en: 'Status' },
  'explore.online': { es: 'En línea', en: 'Online' },
  'explore.available': { es: 'Disponible', en: 'Available' },
  'explore.featured': { es: 'Destacadas', en: 'Featured' },
  'explore.verified': { es: 'Verificadas', en: 'Verified' },
  'explore.soloTalk': { es: 'Solo conversar', en: 'Chat only' },
  'explore.sellsContent': { es: 'Creadoras de contenido', en: 'Content creators' },
  'explore.novia': { es: 'Novia por un día', en: 'Girlfriend for a day' },
  'explore.rasca': { es: 'Ráscame la espalda', en: 'Back scratching' },
  'explore.clearFilters': { es: 'Quitar filtros', en: 'Clear filters' },
  'explore.noResults': {
    es: 'No hay resultados con estos filtros. Prueba quitando uno o más.',
    en: 'No results match these filters. Try removing one or more.',
  },

  // Profile, Wallet, Payouts, Safety
  'profile.limited': { es: 'Perfil limitado', en: 'Limited profile' },
  'profile.tokens': { es: 'Tus tokens', en: 'Your tokens' },
  'profile.topUpTokens': { es: 'Recargar tokens', en: 'Top up tokens' },
  'profile.tokenHistory': { es: 'Historial de tokens', en: 'Token history' },
  'profile.myEarnings': { es: 'Mis ingresos', en: 'My earnings' },
  'profile.fanClub': { es: 'Club de fans', en: 'Fan Club' },
  'profile.unlockContent': { es: 'Desbloquear contenido', en: 'Unlock content' },
  'profile.askInfo': { es: 'Pedir información', en: 'Request info' },
  'profile.follow': { es: 'Seguir', en: 'Follow' },
  'profile.following': { es: 'Siguiendo', en: 'Following' },
  'profile.favorites': { es: 'Guardados', en: 'Saved' },
  'profile.report': { es: 'Denunciar', en: 'Report' },
  'profile.block': { es: 'Bloquear', en: 'Block' },
  'profile.membership': { es: 'Membresía', en: 'Membership' },
  'panic.title': { es: 'Botón de pánico (Calculadora)', en: 'Panic button (Calculator)' },
  'panic.calculator': { es: 'Calculadora', en: 'Calculator' },
  'panic.standard': { es: 'Estándar', en: 'Standard' },
};

/* ============================================================================
 * Exhaustive Exact ES -> EN Phrase Dictionary
 * ========================================================================== */

export const ES_TO_EN: Record<string, string> = {
  // Brand & Cover
  'Privado. Discreto.': 'Private. Discreet.',
  'PRIVADO · DISCRETO': 'PRIVATE · DISCREET',
  'Privacidad y seguridad garantizadas': 'Privacy & security guaranteed',
  'Regístrate': 'Sign up',
  'Acompañante o usuario': 'Companion or member',
  'Entrar': 'Log in',
  'Exclusivo para usuarios registrados': 'Registered members only',
  'Explorar sin cuenta': 'Browse without an account',
  'EXPLORAR SIN CUENTA': 'BROWSE WITHOUT AN ACCOUNT',
  'Puedes explorar sin cuenta. El registro es rápido cuando quieras chatear, comentar o guardar.':
    'You can browse without an account. Signing up takes seconds whenever you want to chat, comment, or save.',

  // Navigation & Tabs
  'Inicio': 'Feed',
  'Muro': 'Feed',
  'Explorar': 'Explore',
  'Mensajes': 'Messages',
  'Perfil': 'Profile',
  'Mi perfil': 'My profile',
  'Educación': 'Education',
  'Notificaciones': 'Notifications',
  'Ajustes': 'Settings',
  'Configuración': 'Settings',
  'Publicar': 'Post',
  'Para ti': 'For you',
  'Siguiendo': 'Following',
  'Top': 'Top',
  'Importante': 'Important',
  'Navegación principal': 'Main navigation',
  'Creadora': 'Creator',
  'Usuario': 'Member',
  'Acompañante': 'Companion',
  'ACOMPAÑANTE': 'COMPANION',
  'Cliente': 'Member',
  'Preferencias': 'Preferences',
  'PREFERENCIAS': 'PREFERENCES',
  'Cuenta': 'Account',
  'CUENTA': 'ACCOUNT',
  'Idioma': 'Language',
  'IDIOMA': 'LANGUAGE',

  // Common buttons & states
  'Guardar': 'Save',
  'Guardando…': 'Saving…',
  'Guardado.': 'Saved.',
  'Volver': 'Back',
  'Volver a entrar': 'Back to log in',
  'Cerrar': 'Close',
  'Cancelar': 'Cancel',
  'Continuar': 'Continue',
  'Confirmar': 'Confirm',
  'Aceptar': 'Approve',
  'Rechazar': 'Decline',
  'Enviar': 'Send',
  'Enviando…': 'Sending…',
  'Cargando…': 'Loading…',
  'Creando…': 'Creating…',
  'Abriendo…': 'Opening…',
  'Entrando…': 'Signing in…',
  'Cerrar sesión': 'Log out',
  '¿Cerrar sesión?': 'Log out?',
  'Cerrar sesión en otros dispositivos': 'Log out of other devices',
  'Se cerraron todas las demás sesiones activas.': 'All other active sessions were signed out.',
  'No se pudieron cerrar las sesiones.': 'Could not sign out other sessions.',
  'Sí': 'Yes',
  'No': 'No',
  'Más adelante': 'Later',
  'Ahora no': 'Not now',
  'Todas': 'All',
  'Todos': 'All',
  'Cualquiera': 'Any',
  'Ambos': 'Both',
  'Opcional': 'Optional',
  'A consultar': 'On request',
  'Activa': 'Active',
  'ACTIVA': 'ACTIVE',
  'Activo': 'Active',
  'Marcar': 'Select',
  'Activadas': 'On',
  'Desactivadas': 'Off',
  'Activado': 'Enabled',
  'Desactivado': 'Disabled',
  'Público': 'Public',
  'Solo registrados': 'Registered only',
  'Dato fijo': 'Locked field',
  'Para cambiarlo contacta a soporte.': 'Contact support to change this.',
  'Ver más en Explorar': 'See more in Explore',

  // Login & Password recovery
  'Correo': 'Email',
  'CORREO': 'EMAIL',
  'Correo electrónico': 'Email address',
  'CORREO DE RECUPERACIÓN': 'RECOVERY EMAIL',
  'CORREO DE PAREJA': 'PARTNER EMAIL',
  'Correo para recuperar tu cuenta': 'Email to recover your account',
  'tu@correo.com': 'you@email.com',
  'Contraseña': 'Password',
  'CONTRASEÑA': 'PASSWORD',
  'Clave': 'Password',
  'CLAVE': 'PASSWORD',
  'Tu clave': 'Your password',
  'Nueva clave': 'New password',
  'Confirma tu clave': 'Confirm your password',
  'Confirma la clave': 'Confirm password',
  'Contraseña actual': 'Current password',
  'Mínimo 8 caracteres': 'At least 8 characters',
  'Repite la contraseña': 'Repeat password',
  'Ver clave': 'Show password',
  'Mostrar clave': 'Show password',
  'Ocultar clave': 'Hide password',
  '¿Olvidaste tu clave? Recuperar cuenta': 'Forgot your password? Recover account',
  'Recuperar cuenta': 'Recover account',
  'Solo correo y nick. Te enviamos las instrucciones a tu correo electrónico.':
    'Just your email and username. We will send recovery instructions to your inbox.',
  'Nick del perfil': 'Profile username',
  'Tu nick': 'Your username',
  'NICK': 'USERNAME',
  'Enviar instrucciones al correo': 'Send recovery instructions',
  'Código': 'Code',
  'Código del correo': 'Email verification code',
  '6 dígitos': '6 digits',
  'Guardar clave nueva': 'Save new password',
  'Clave actualizada. Ya puedes entrar.': 'Password updated. You can now log in.',
  'Listo. Revisá tu correo: ahí van las instrucciones y el código.':
    'Done. Check your email for the instructions and verification code.',
  'Escribe tu correo electrónico.': 'Enter your email address.',
  'Escribe el nick de tu perfil.': 'Enter your profile username.',
  'Las claves deben coincidir.': 'Passwords must match.',
  'Las claves deben coincidir': 'Passwords must match',
  'Las contraseñas no coinciden.': 'Passwords do not match.',
  'Las contraseñas no coinciden. Revisa ambos campos.': 'Passwords do not match. Check both fields.',
  'No se pudo entrar.': 'Could not sign in.',
  'No se pudo enviar la recuperación.': 'Could not send recovery email.',
  'No se pudo restablecer la clave.': 'Could not reset password.',

  // Nick rules & Password rules
  'Disponible': 'Available',
  'Ya está en uso': 'Already taken',
  'Mínimo 3 caracteres': 'At least 3 characters',
  'Máximo 18 caracteres': 'Maximum 18 characters',
  'Debe empezar con una letra': 'Must start with a letter',
  'Solo letras, números, punto, guion o guion bajo': 'Letters, numbers, dot, hyphen, or underscore only',
  'Sin espacios': 'No spaces',
  'No puede ser solo números': 'Cannot be numbers only',
  'No empieces ni termines con . _ o -': 'Cannot start or end with . _ or -',
  'Sin símbolos seguidos (.. __ --)': 'No consecutive symbols (.. __ --)',
  'Ese nick no está disponible': 'That username is not available',
  'Elige otro nick': 'Choose another username',
  'No se pudo verificar': 'Could not verify',
  'Confirmar Nick': 'Confirm Username',
  'Nick confirmado': 'Username confirmed',
  '3–18 · empieza con letra · sin espacios': '3–18 · starts with a letter · no spaces',
  '3–18 caracteres, empieza con letra, sin espacios.': '3–18 characters, starts with a letter, no spaces.',
  'Así te verán en búsquedas y mensajes. 3–18 caracteres, sin espacios.':
    'How others see you in search and messages. 3–18 characters, no spaces.',
  'Elige una clave para continuar': 'Choose a password to continue',
  'La clave necesita al menos 8 caracteres': 'Password must be at least 8 characters',
  'Incluye al menos una mayúscula': 'Include at least one uppercase letter',
  'Incluye al menos un número': 'Include at least one number',
  '8 caracteres · una mayúscula · un número': '8 characters · one uppercase · one number',
  'Tu clave debe tener al menos 8 caracteres, una mayúscula y un número':
    'Your password must have at least 8 characters, one uppercase letter, and one number',
  'débil': 'weak',
  'media': 'medium',
  'fuerte': 'strong',

  // Signup & Identity
  'Crea tu acceso': 'Create your access',
  'Crea tu cuenta': 'Create your account',
  'Crear cuenta': 'Create account',
  'Crea tu perfil': 'Create your profile',
  '¿Cómo quieres que te conozcan?': 'How would you like to be known?',
  'Esto es lo que verán los demás.': 'This is what others will see.',
  'Crea tu cuenta para chatear, comentar y guardar. El registro es rápido.':
    'Create your account to chat, comment, and save. Signing up is quick.',
  'El nick y el correo de recuperación te permiten volver a entrar y cuidar tu cuenta.':
    'Your username and recovery email let you sign back in and protect your account.',
  'El nick es cómo te encuentran. El correo de recuperación sirve para volver a tu cuenta.':
    'Your username is how people find you. Your recovery email lets you regain access.',
  'Lo usamos para recuperar tu cuenta si olvidas la clave. No se muestra en tu perfil.':
    'Used only to recover your account if you forget your password. Never shown on your profile.',
  'Confirma tu Nick para continuar': 'Confirm your username to continue',
  'Escribe tu correo para continuar': 'Enter your email to continue',
  'Revisa que el correo se vea completo': 'Check that your email looks complete',
  'Este correo ya está en uso': 'This email is already in use',
  'Este correo ya está en uso.': 'This email is already in use.',
  'Añadir correo de pareja (opcional)': 'Add partner email (optional)',
  'Quitar correo de pareja': 'Remove partner email',
  'Revisa el correo de tu pareja': 'Check your partner’s email',
  'Usa un correo distinto para tu pareja': 'Use a different email for your partner',
  'COMPOSICIÓN DE LA PAREJA': 'COUPLE COMPOSITION',
  'Composición': 'Composition',
  'Elige la composición de la pareja': 'Choose the couple composition',
  'Hombre y Mujer': 'Man & Woman',
  'Dos mujeres': 'Two women',
  'Dos hombres': 'Two men',
  'RANGO DE EDAD': 'AGE RANGE',
  'Rango de edad': 'Age range',
  'Elige tu rango de edad': 'Choose your age range',
  'Rango de edad de tu pareja (opcional)': 'Partner’s age range (optional)',
  '¿DÓNDE ESTÁS?': 'WHERE ARE YOU?',
  'Ciudad o municipio': 'City or town',
  'Selecciona tu ciudad o municipio': 'Select your city or town',
  'Ciudad principal': 'Main city',
  'Busca tu ciudad': 'Search your city',
  'CONFIRMACIÓN': 'CONFIRMATION',
  'Usuario registrado': 'Registered member',
  'Entrar a Scortsway': 'Enter Scortsway',
  'Ir a mi perfil': 'Go to my profile',
  'Completa lo que falta arriba — con calma.': 'Complete the missing fields above.',
  'Algo se interpuso. Inténtalo de nuevo con calma.': 'Something got in the way. Please try again.',
  'Entrar como Creador': 'Sign in as Creator',
  'Entrar como Usuario': 'Sign in as Member',
  'Perfil completo de acompañante: publica gratis, ficha en Explorar y estadísticas.':
    'Full companion profile: post for free, Explore listing, and analytics.',
  'Perfil limitado de cliente: nick y nivel. Explora y escribe a acompañantes.':
    'Minimal member profile: username and tier. Browse and message companions.',
  'Las acompañantes aparecen en Explorar. Los clientes buscan con un perfil mínimo.':
    'Companions appear in Explore. Members browse with a minimal private profile.',

  // Quit signup modal
  'Cerrar registro': 'Close signup',
  'Estás saliendo del registro de nuestra app. ¿Estás seguro?': 'You are leaving registration. Are you sure?',
  'No, continuar': 'No, keep going',
  'Sí, salir': 'Yes, leave',

  // Ghost Welcome & Onboarding
  'Bienvenido a Scortsway': 'Welcome to Scortsway',
  'Aquí encontrarás acompañantes de tu ciudad. Busca tus favoritas, síguelas y contáctalas.':
    'Discover companions in your city. Find your favorites, follow them, and reach out.',
  'Si quieres una experiencia distinta: envía propinas, sé fan, desbloquea contenido exclusivo o conoce opciones como novia por un día y rascar la espalda.':
    'Looking for something more? Send tips, join a Fan Club, unlock exclusive content, or explore options like Girlfriend for a day and back scratching.',
  'Registro rápido, anónimo y seguro.': 'Fast, anonymous, and secure signup.',
  'Tómate un momento para leer…': 'Take a moment to read…',
  'Continuar sin cuenta': 'Continue without an account',
  'Seguir mirando': 'Keep browsing',
  'SIN CUENTA': 'GUEST MODE',
  '¿Qué estás buscando?': 'What are you looking for?',
  'Así Explorar abre ya con tu filtro. Puedes cambiarlo después.':
    'Explore opens pre-filtered for you. You can change this anytime.',
  'Ver Explorar': 'Open Explore',
  'No pudimos abrir la visita.': 'Could not start guest session.',
  'Con una cuenta puedes chatear, comentar y guardar lo que te gusta.':
    'With an account you can chat, comment, and save your favorites.',
  'Para enviar propinas, unirte al club de fans o desbloquear contenido, primero crea tu cuenta.':
    'To send tips, join a Fan Club, or unlock content, create your account first.',
  'El registro es rápido. Si prefieres, sigue explorando y crea la cuenta cuando quieras.':
    'Signing up takes seconds. If you prefer, keep browsing and create an account anytime.',

  // Registered & Creator Onboarding
  'TU PERFIL': 'YOUR PROFILE',
  'PASO FINAL': 'FINAL STEP',
  '¿Qué quiero ver?': 'What do I want to see?',
  'Qué quiero ver': 'What I want to see',
  'QUÉ QUIERO VER': 'WHAT I WANT TO SEE',
  'Elige qué perfiles quieres en tu Inicio. Puedes marcar varios y cambiarlo cuando quieras en Ajustes.':
    'Choose which profiles appear in your Feed. You can select several and update this anytime in Settings.',
  '¿Qué rango de edad prefieres?': 'What age range do you prefer?',
  'Así priorizamos resultados cercanos a lo que buscas. Puedes cambiarlo después.':
    'This helps prioritize matches close to what you want. You can change it later.',
  '¿Qué tipo de compañía te interesa?': 'What kind of companionship interests you?',
  'Con esto ordenamos Explorar y tu Inicio para que veas primero lo más afín.':
    'We use this to order Explore and your Feed so the closest matches appear first.',
  'Encuentro': 'In-person',
  'Prioriza perfiles con encuentros.': 'Prioritizes profiles offering in-person meetings.',
  'Cenas': 'Dinners',
  'Prioriza cenas y eventos.': 'Prioritizes dinners and social events.',
  'Conversación': 'Conversation',
  'Prioriza compañía para conversar.': 'Prioritizes conversation-focused companionship.',
  'Contenido': 'Content',
  'Prioriza quien ofrece fotos o videos.': 'Prioritizes creators offering photos or videos.',
  'Flexible': 'Flexible',
  'Muestra un poco de todo, según lo que buscas.': 'Shows a balanced mix based on your interests.',
  'Estas respuestas te ayudan a aparecer mejor en las búsquedas y a recibir más contactos. Puedes editarlas después.':
    'These answers help you rank higher in search and receive more inquiries. You can edit them later.',
  'Soy mujer': 'I am a woman',
  'Soy hombre': 'I am a man',
  'Soy pareja': 'We are a couple',
  'Soy trans': 'I am trans',
  'Tipo de acompañante': 'Companion type',
  'TIPO DE ACOMPAÑANTE': 'COMPANION TYPE',
  'Elige cómo aparecerá tu perfil en Explorar.': 'Choose how your profile will appear in Explore.',
  'Selecciona con cuidado. Este dato no se podrá cambiar fácilmente después.':
    'Choose carefully. This cannot be easily changed later.',
  'Opciones de pareja activadas': 'Couple options enabled',
  'Habilitamos composición de pareja y los tags de Parejas y Tríos automáticamente en tus servicios.':
    'Couple composition and the Couples & Threesomes tags are enabled for your services.',
  '¿A quién prestas servicio?': 'Who do you serve?',
  'PRESTA SERVICIO A': 'SERVES',
  'Puedes elegir una o varias opciones.': 'You can choose one or more options.',
  'Puedes editarlo más adelante.': 'You can edit this later.',
  'Servicios principales': 'Main services',
  '4 SERVICIOS PRINCIPALES': '4 MAIN SERVICES',
  'Los secundarios los agregas luego desde tu perfil.': 'You can add secondary services later from your profile.',
  'Tags de pareja (Parejas y Tríos) habilitados para tu perfil.':
    'Couple tags (Couples & Threesomes) enabled for your profile.',
  'Solo conversar está activo: los demás servicios quedan en pausa.':
    'Chat only is active: other services are paused.',
  'Lugar de servicio': 'Service location',
  'LUGAR DE SERVICIO': 'SERVICE LOCATION',
  'Hotel o lugar propio': 'Hotel or incall',
  'Opciones especiales': 'Special options',
  'Configura si tu perfil será solo conversación.': 'Choose whether your profile is chat-only.',
  'Si la activas, se bloquean y desactivan los demás servicios. Tu perfil queda en modo conversación.':
    'When enabled, other services are locked and disabled. Your profile stays in chat-only mode.',
  '¿Ofreces contenido (fotos/videos)?': 'Do you offer content (photos/videos)?',
  'Gana más con Scortsway': 'Earn more with Scortsway',
  'Scortsway es una plataforma de acompañantes. Además puedes ganar dinero extra con contenido, fans y propinas.':
    'Scortsway is a companionship platform. You can also earn extra income through content, fans, and tips.',
  'Club de Fans': 'Fan Club',
  'Club de fans': 'Fan Club',
  'Ingreso mensual': 'Monthly income',
  'Tus fans pagan una suscripción mensual para ver contenido exclusivo. Tú pones el precio. Cuantos más fans, más ganas.':
    'Fans pay a monthly subscription for exclusive content. You set the price. The more fans you have, the more you earn.',
  'Activar Club de Fans': 'Enable Fan Club',
  'Venta de contenido': 'Content sales',
  'Pago con tokens': 'Paid in tokens',
  'Sube fotos y videos exclusivos y véndelos. Los usuarios los compran con tokens. Tú defines el precio.':
    'Upload exclusive photos and videos and sell them for tokens. You set the price.',
  'Activar venta de contenido': 'Enable content sales',
  'Propinas': 'Tips',
  'Apoyo directo': 'Direct support',
  'Los usuarios pueden enviarte propinas en cualquier momento. Un perfil atractivo y activo aumenta las posibilidades.':
    'Members can send you tips anytime. A polished, active profile increases your chances.',
  'Activar propinas': 'Enable tips',
  'Puedes activar o desactivar estas opciones cuando quieras desde tu perfil. Un perfil bonito y con contenido aumenta tus ingresos.':
    'You can toggle these options anytime from your profile. A polished profile with content boosts your earnings.',

  // Explore & Filters
  'Acompañantes por ciudad, servicio y edad. Todo ocurre dentro de Scortsway.':
    'Companions by city, service, and age. Everything happens inside Scortsway.',
  'Buscar ciudad': 'Search city',
  'Buscar por ciudad': 'Search by city',
  'Cerca de mí': 'Near me',
  'Cerca de ti': 'Near you',
  'Ubicando…': 'Locating…',
  'Ordenadas de la más cercana a la más lejana. No mostramos distancias ni tu ubicación.':
    'Sorted from closest to farthest. We never show exact distances or your location.',
  'MARGEN': 'RADIUS',
  'SECTOR / ZONA': 'AREA / DISTRICT',
  'Toda la ciudad': 'Whole city',
  'Todas las ciudades': 'All cities',
  'Filtros': 'Filters',
  'Quitar filtros': 'Clear filters',
  'Limpiar filtros': 'Clear filters',
  'Resultados': 'Results',
  'No hay resultados con estos filtros. Prueba quitando uno o más.':
    'No results match these filters. Try removing one or more.',
  'OPCIONES PRINCIPALES': 'MAIN OPTIONS',
  'OPCIÓN PRINCIPAL': 'MAIN OPTION',
  'Solo conversar': 'Chat only',
  'Creadoras de contenido': 'Content creators',
  'Vende contenido': 'Sells content',
  'Novia por un día': 'Girlfriend for a day',
  'Ráscame la espalda': 'Back scratching',
  'Activo · toca para desactivar': 'Active · tap to turn off',
  'Activar búsqueda': 'Enable filter',
  'Al activar esta búsqueda, Explorar muestra solo estos perfiles.':
    'When enabled, Explore shows only these profiles.',
  'Perfiles que ofrecen únicamente conversación. En la ficha no hay otros servicios: el encuentro es hablar, conocerse y decidir con calma, sin presión.':
    'Profiles offering conversation only. No other services are listed — just talk, connect, and take your time with zero pressure.',
  'Aquí ves perfiles de creadoras que tienen fotos y videos en su perfil. Puedes conocer su estilo, su galería y lo que publican, todo dentro de Scortsway.':
    'Browse creators who share photos and videos on their profile. Discover their style, gallery, and posts inside Scortsway.',
  'Un acompañamiento con precio y descripción propios. Cada perfil cuenta qué incluye ese día, para que sepas de antemano cómo es el plan y lo acuerden con claridad.':
    'A dedicated companionship experience with its own rate and description. Each profile outlines what the day includes so everything is clear upfront.',
  'Un servicio de cuidado: rascar la espalda con calma, higiene y consentimiento. No es un encuentro sexual. Solo aparecen perfiles aceptados por Scortsway.':
    'A gentle care service: relaxing back scratching with hygiene and consent. Not a sexual encounter. Only Scortsway-approved profiles appear here.',
  'Según «Qué quiero ver»': 'Based on “What I want to see”',
  'SERVICIOS': 'SERVICES',
  'LUGAR': 'LOCATION',
  'IDIOMAS (BILINGÜE)': 'LANGUAGES (BILINGUAL)',
  'ESTADO': 'STATUS',
  'En línea': 'Online',
  'Destacadas': 'Featured',
  'DESTACADA': 'FEATURED',
  'Verificadas': 'Verified',
  'Verificada': 'Verified',
  'EDAD': 'AGE',
  'Edad mínima': 'Minimum age',
  'Edad máxima': 'Maximum age',
  'Más filtros · Apariencia': 'More filters · Appearance',
  'Varias opciones en un atributo suman resultados; entre atributos se combinan.':
    'Multiple options within one attribute broaden results; different attributes combine.',
  '· buscando': '· searching',
  '· actualizando': '· updating',

  // Model Listing & Profile Fields
  'Modo solo conversar': 'Chat-only mode',
  'Activo · los tags de servicio quedan bloqueados': 'Active · service tags are locked',
  'Solo ofrece conversación, sin otros servicios': 'Conversation only, no other services',
  'Con el modo solo conversar activo no puedes usar tags de servicio.':
    'While chat-only mode is active, service tags cannot be used.',
  'Tags bloqueados mientras el modo solo conversar esté activo.':
    'Tags are locked while chat-only mode is active.',
  'Con el modo solo conversar no hay tags secundarios.':
    'No secondary tags in chat-only mode.',
  'Activa · indica precio y qué incluye': 'Active · add price & what is included',
  'Oferta aparte, con precio y descripción': 'Standalone offer with price & details',
  'PRECIO $': 'PRICE $',
  'PRECIO $ · OPCIONAL': 'PRICE $ · OPTIONAL',
  'PRECIO': 'PRICE',
  'QUÉ INCLUYE': 'WHAT IS INCLUDED',
  'Describe en pocas líneas qué incluye este día': 'Briefly describe what this day includes',
  'Para activar Novia por un día indica el precio y escribe qué incluye':
    'To enable Girlfriend for a day, enter a price and describe what is included',
  'Para activar Novia por un día indica el precio y escribe qué incluye.':
    'To enable Girlfriend for a day, enter a price and describe what is included.',
  'TARIFA POR HORA': 'HOURLY RATE',
  'DESDE $': 'FROM $',
  'HASTA $': 'TO $',
  'Horario': 'Schedule',
  '24 horas': '24 hours',
  'Todos los días': 'Every day',
  'Días de atención': 'Available days',
  'DE': 'FROM',
  'A': 'TO',
  'Hora de inicio': 'Start time',
  'Hora de fin': 'End time',
  'En tu tarjeta': 'On your card',
  'Destacar': 'Feature',
  'Mis atributos · opcional': 'My attributes · optional',
  'Todo es opcional · toca una opción marcada para quitarla · se usan en los filtros de Explorar':
    'Everything is optional · tap a selected option to clear it · used in Explore filters',
  'Sin elegir: tu perfil dirá «A consultar».': 'None selected: your profile will show “On request”.',
  'Puedes marcar varios · se ve en tu tarjeta y en tu perfil':
    'You can select several · shown on your card and profile',
  'Selecciona al menos una opción.': 'Select at least one option.',
  'Puedes editarlo más adelante · se ve en tu perfil y se filtra en Explorar':
    'You can edit this later · shown on your profile and filterable in Explore',
  'Opcional · elige 1 o 2 idiomas (si no eliges ninguno, no aparece nada).':
    'Optional · choose 1 or 2 languages (if none selected, nothing is shown).',
  'Opcional. Se ven en tu perfil como «Apariencia» y ayudan a que te encuentren con los filtros de Explorar.':
    'Optional. Shown on your profile under “Appearance” and helps members find you via Explore filters.',
  'Se muestra en tu tarjeta de Explorar y en tu perfil, y los usuarios pueden filtrar por lugar.':
    'Shown on your Explore card and profile, and filterable by location.',

  // Profile (Client & Companion), Wallet, Payouts, Fan Club, Actions
  'TU PERFIL ES PRIVADO': 'YOUR PROFILE IS PRIVATE',
  'Las acompañantes solo ven tu nick, tu nivel y tu foto (si la subes). No hay bio, galería ni datos públicos.':
    'Companions only see your username, tier, and photo (if uploaded). No bio, gallery, or public details.',
  'Usuario con membresía': 'Active membership',
  'Membresía': 'Membership',
  'TUS TOKENS': 'YOUR TOKENS',
  'Tokens': 'Tokens',
  'Recargar tokens': 'Top up tokens',
  'Historial de tokens': 'Token history',
  'Recarga tokens para Club de fans, propinas y desbloquear contenido.':
    'Top up tokens for Fan Clubs, tips, and unlocking exclusive content.',
  'Recarga tokens para Club de fans, propinas, contenido exclusivo e impulso.':
    'Top up tokens for Fan Clubs, tips, exclusive content, and profile boosts.',
  'Fans de': 'Fan of',
  'Aún no eres fan de ninguna acompañante.': 'You are not a fan of any companion yet.',
  'Guardados': 'Saved',
  'Favoritos': 'Favorites',
  'Mis compras': 'My purchases',
  'Todavía no sigues a nadie.': 'You are not following anyone yet.',
  'Toca «Seguir» en un post o en el perfil de una acompañante.':
    'Tap “Follow” on a post or a companion’s profile.',
  'Seguir': 'Follow',
  'Dejar de seguir': 'Unfollow',
  'Denunciar': 'Report',
  'Reportar': 'Report',
  'Bloquear': 'Block',
  'Desbloquear': 'Unblock',
  'Desbloquear contenido': 'Unlock content',
  'Contenido exclusivo': 'Exclusive content',
  'Club de fans activo': 'Active Fan Club',
  'Renovar Club de fans': 'Renew Fan Club',
  'Descripción de tu Club de fans': 'Your Fan Club description',
  'Explica qué hace especial tu Club de fans': 'Explain what makes your Fan Club special',
  'Pedir información': 'Request info',
  'Información pedida': 'Info requested',
  'WhatsApp y Pedir información': 'WhatsApp & Request info',
  'WhatsApp verificado': 'Verified WhatsApp',
  'WhatsApp sin verificar': 'Unverified WhatsApp',
  'Perfil limitado': 'Limited profile',
  'Todavía no hay posts': 'No posts yet',
  'Solo contenido del Club de fans. Lo público no aparece aquí.':
    'Fan Club content only. Public posts do not appear here.',
  'Publica fotos o vídeos para tu Club de fans.': 'Post photos or videos for your Fan Club.',
  'Cuando publique para el club, aparece aquí.': 'Fan Club posts will appear here.',
  'Tu identidad está verificada. El distintivo se muestra en tu perfil y en Explorar.':
    'Your identity is verified. The badge appears on your profile and in Explore.',
  'Si te aprueban, el distintivo Verificada se muestra en tu perfil y en Explorar.':
    'Once approved, the Verified badge appears on your profile and in Explore.',
  'Perfil activo': 'Active profile',
  'Apareces Disponible para servicios.': 'You appear Available for bookings.',
  'Apagado: bajas en el orden de Explorar.': 'Off: your profile ranks lower in Explore.',
  'Preferencias actualizadas en Explorar.': 'Explore preferences updated.',
  'Elige lo que quieres ver en Explorar. Puedes cambiarlo cuando quieras.':
    'Choose what you want to see in Explore. You can update it anytime.',
  'Elige lo que quieres ver en Explorar e Inicio. Puedes cambiarlo cuando quieras.':
    'Choose what you want to see in Explore and Feed. You can update it anytime.',
  'Elige quién puede verte en Explorar.': 'Choose who can see you in Explore.',

  // Earnings & Payouts (cortes 14 y último día)
  'Mis ingresos': 'My earnings',
  'Saldo actual': 'Current balance',
  'Próximas fechas de corte': 'Upcoming cutoff dates',
  'Hoy es corte': 'Cutoff day today',
  'Día 14 y último día de cada mes': '14th and last day of every month',
  'Los cortes son el día 14 y el último día de cada mes.':
    'Payout cutoffs are on the 14th and the last day of each month.',
  'Si tienes $45 USD o más, puedes solicitar tu pago.':
    'Once you have $45 USD or more, you can request your payout.',
  'Si tienes $45 USD o más (900 tokens), puedes solicitar tu pago.':
    'Once you have $45 USD or more (900 tokens), you can request your payout.',
  'El dinero llega a tu cuenta en 2 a 5 días.':
    'Funds arrive in your account within 2 to 5 business days.',
  'El dinero llega a tu cuenta en 2 a 5 días hábiles. Sin retiros diarios.':
    'Funds arrive in your account within 2 to 5 business days. No daily withdrawals.',
  '2 a 5 días': '2 to 5 days',
  '2 a 5 días hábiles': '2 to 5 business days',
  'Recarga tokens con USDT internacional (NOWPayments) · $0.10 USD por token.':
    'Top up tokens with international USDT (NOWPayments) · $0.10 USD per token.',
  'Monto exacto': 'Exact amount',
  'Dirección USDT': 'USDT address',
  'Copiar': 'Copy',
  'Copiado': 'Copied',
  'Esperando confirmación en red…': 'Waiting for network confirmation…',
  '¡Pago confirmado!': 'Payment confirmed!',
  'Tu saldo fue actualizado automáticamente.': 'Your balance has been updated automatically.',
  '¡Recarga confirmada! Tus tokens ya están disponibles.': 'Top-up confirmed! Your tokens are now available.',
  '¡Membresía confirmada y renovada!': 'Membership confirmed and renewed!',
  '¡Membresía Caballero confirmada y activada!': 'Caballero membership confirmed and activated!',
  'El tiempo de pago expiró': 'Payment window expired',
  'El pago no se completó': 'Payment was not completed',
  'No se acreditaron tokens. Puedes generar una nueva orden cuando quieras.':
    'No tokens were credited. You can create a new order anytime.',
  'Pago con tarjeta — Próximamente': 'Card payment — Coming soon',
  'Fase 2': 'Phase 2',
  'Pendiente': 'Pending',
  'Aprobado': 'Approved',
  'Pagado': 'Paid',
  'Rechazado': 'Rejected',
  'Método para recibir tu pago': 'Payout method',
  'Número de cuenta, teléfono o correo': 'Account number, phone, or email',
  'No se pudo cargar la información de Mis ingresos.': 'Could not load My earnings.',
  'Solicitar pago': 'Request payout',
  'Guardar método': 'Save method',
  'Impulsar perfil': 'Boost profile',

  // Rasca la espalda
  'SERVICIO EXCLUSIVO': 'EXCLUSIVE SERVICE',
  'Aceptada para este servicio': 'Approved for this service',
  'CÓMO LO OFRECE': 'HOW IT IS OFFERED',
  'PARA TU TRANQUILIDAD': 'FOR YOUR PEACE OF MIND',
  'Así lo ven quienes abren tu perfil.': 'This is how visitors see it on your profile.',
  'Solicitud en revisión': 'Application under review',
  'Puedes volver a enviar la solicitud': 'You can submit a new application',
  'Solicitud con fotos, vídeo y guía de seguridad': 'Application with photos, video & safety guide',
  'Guardar descripción y precio': 'Save description & price',
  'Enviar solicitud': 'Submit application',
  'Volver a enviar solicitud': 'Resubmit application',
  'Subir fotos': 'Upload photos',
  'Subir vídeo': 'Upload video',
  'Vídeo listo': 'Video ready',
  '1 · FOTOS DE MANOS Y UÑAS': '1 · PHOTOS OF HANDS & NAILS',
  '2 · VÍDEO CORTO': '2 · SHORT VIDEO',
  '3 · GUÍA DE SEGURIDAD': '3 · SAFETY GUIDE',
  '4 · PRUEBA CORTA': '4 · SHORT QUIZ',
  '5 · DESCRIPCIÓN Y PRECIO': '5 · DESCRIPTION & PRICE',
  'DESCRIPCIÓN DEL SERVICIO': 'SERVICE DESCRIPTION',
  'No hay solicitudes pendientes.': 'No pending applications.',

  // Settings & Legal & Panic Calculator
  'Gestiona tu cuenta y preferencias.': 'Manage your account and preferences.',
  'Cambiar nick': 'Change username',
  'Guardar nick': 'Save username',
  'Cambiar correo': 'Change email',
  'Cambiar ciudad': 'Change city',
  'Cambiar contraseña': 'Change password',
  'NOTIFICACIONES': 'NOTIFICATIONS',
  'PRIVACIDAD': 'PRIVACY',
  'Quién puede verme': 'Who can see me',
  'SEGURIDAD': 'SECURITY',
  'SESIÓN': 'SESSION',
  'LEGAL': 'LEGAL',
  'Usuarios bloqueados': 'Blocked users',
  'Actividad de seguridad': 'Security activity',
  'Términos y Condiciones': 'Terms & Conditions',
  'Política de Privacidad': 'Privacy Policy',
  'Consentimiento de datos sensibles': 'Sensitive Data Consent',
  'Datos sensibles': 'Sensitive Data',
  'Aviso de contenido adulto': 'Adult Content Notice',
  'Política de reembolsos': 'Refund Policy',
  'Botón de pánico (Calculadora)': 'Panic button (Calculator)',
  'Botón de pánico': 'Panic button',
  'Calculadora (Salida rápida)': 'Calculator (Quick exit)',
  'Código de regreso': 'Return code',
  'Código de regreso (2 a 10 dígitos)': 'Return code (2 to 10 digits)',
  'Mostrar código': 'Show code',
  'Ocultar código': 'Hide code',
  'Guardar código': 'Save code',
  'SALIDA RÁPIDA DISCRETA': 'DISCREET QUICK EXIT',
  'Calculadora': 'Calculator',
  'Estándar': 'Standard',
  'Este botón rojo te lleva de inmediato a una calculadora discreta por si necesitas ocultar la pantalla al instante.':
    'This red button instantly opens a discreet calculator whenever you need to hide the screen.',
  'Ir a la calculadora': 'Open calculator',
  'Usa solo números (entre 2 y 10 dígitos).': 'Use numbers only (2 to 10 digits).',
  'No se pudo guardar el código en este dispositivo.': 'Could not save the code on this device.',
  'Limpiar': 'Clear',
  'Borrar': 'Backspace',
  'Porcentaje': 'Percent',
  'Dividir': 'Divide',
  'Multiplicar': 'Multiply',
  'Restar': 'Subtract',
  'Sumar': 'Add',
  'Punto decimal': 'Decimal point',
  'Igual': 'Equals',

  // Chat & Quick replies
  '¡Hola! Gracias por escribirme 😊': 'Hi! Thanks for reaching out 😊',
  'Te respondo en un momento.': 'I will reply in a moment.',
  '¿Qué día y a qué hora te queda bien?': 'What day and time works best for you?',
  'Fijada arriba en Mensajes.': 'Pinned to the top of Messages.',
  'Ya no está fijada.': 'Unpinned.',
  'Estás explorando sin cuenta. Aquí solo ves la respuesta a «Pedir información». Crea tu cuenta para chatear.':
    'You are browsing as a guest. Here you only see the “Request info” reply. Create an account to chat.',
  'Esta persona explora sin cuenta y no usa el chat interno. Ya recibió tu mensaje de «Pedir información».':
    'This visitor is browsing without an account and cannot use in-app chat. They already received your “Request info” reply.',
  'Privado · Club de fans': 'Private · Fan Club',
  'Solo registrados y fans del club.': 'Registered members and Fan Club subscribers only.',
  'Hola, quisiera más información 🙂': 'Hi, I would like more information 🙂',
  'Gracias por tu interés. Crea tu cuenta gratis para conversar conmigo.':
    'Thanks for your interest. Create a free account to chat with me.',
  'Hola, gracias por tu interés 💋 Escríbeme y te cuento tarifas, disponibilidad y lo que incluye.':
    'Hi, thanks for your interest 💋 Message me and I will share rates, availability, and details.',

  // Additional signup, onboarding, profile & UI phrases (sway-237 / sway-238)
  'A domicilio': 'Outcall',
  'En hotel': 'Hotel',
  'Lugar propio': 'Incall',
  '¿Cómo entras?': 'How are you joining?',
  'Soy acompañante': 'I am a companion',
  'Busco compañía': 'I am looking for company',
  'Selecciona qué tipo de compañía te interesa para crear tu cuenta.':
    'Select what kind of companionship interests you to create your account.',
  'Falta completar tus preferencias antes de entrar.': 'Complete your preferences before entering.',
  'No se pudo crear la cuenta.': 'Could not create the account.',
  'Selecciona qué perfiles quieres ver para continuar.': 'Select which profiles you want to see to continue.',
  'Selecciona un rango de edad preferido para continuar.': 'Select a preferred age range to continue.',
  'Indica si ofreces contenido (Sí, No o Más adelante) para finalizar tu registro.':
    'Indicate whether you offer content (Yes, No, or Later) to finish signing up.',
  'Falta completar un paso anterior del registro. Revisa tus respuestas.':
    'A previous registration step is incomplete. Check your answers.',
  'Selecciona tu tipo de acompañante (Soy mujer, Soy hombre, Soy pareja o Soy trans) para continuar.':
    'Select your companion type (Woman, Man, Couple, or Trans) to continue.',
  'Selecciona la composición de la pareja.': 'Select the couple composition.',
  'Selecciona tu rango de edad para continuar.': 'Select your age range to continue.',
  'Estas respuestas te ayudan a aparecer mejor en las búsquedas y a recibir más contactos. Puedes editarlas después. La ciudad ayuda a que te encuentren cerca.':
    'These answers help you rank higher in search and receive more inquiries. You can edit them later. Your city helps members find you nearby.',
  'Selecciona al menos una opción en «¿A quién prestas servicio?» para continuar.':
    'Select at least one option under “Who do you serve?” to continue.',
  'Selecciona al menos un servicio principal (o activa «Solo conversar») para continuar.':
    'Select at least one main service (or enable “Chat only”) to continue.',
  'Estas respuestas te ayudan a aparecer mejor en las búsquedas y a recibir más contactos. Puedes editarlas después. Máximo 4.':
    'These answers help you rank higher in search and receive more inquiries. You can edit them later. Maximum 4.',
  'Selecciona el lugar donde ofreces tu servicio para continuar.':
    'Select where you offer your service to continue.',
  'Indica si ofreces contenido (Sí, No o Más adelante) para continuar.':
    'Indicate whether you offer content (Yes, No, or Later) to continue.',
  'Hombre · Rango de edad': 'Man · Age range',
  'Mujer · Rango de edad': 'Woman · Age range',
  'Mujer 1 · Rango de edad': 'Woman 1 · Age range',
  'Mujer 2 · Rango de edad': 'Woman 2 · Age range',
  'Hombre 1 · Rango de edad': 'Man 1 · Age range',
  'Hombre 2 · Rango de edad': 'Man 2 · Age range',
  'Integrante 1 · Rango de edad': 'Member 1 · Age range',
  'Integrante 2 · Rango de edad': 'Member 2 · Age range',
  'Entendido': 'Got it',
  'Abrir': 'Open',
  'Más': 'More',
  '¿Qué estás pensando?': 'What’s on your mind?',
  'Ajustes y Privacidad': 'Settings & Privacy',
  'Tendrás que entrar de nuevo con tu correo y contraseña.':
    'You will need to sign in again with your email and password.',
  'Tus conversaciones': 'Your conversations',
  'Elige un chat de la lista para leerlo aquí. Todo queda entre ustedes.':
    'Pick a conversation from the list to read it here. Everything stays between you.',
  'Tokens y saldo': 'Tokens & balance',
  'Más opciones': 'More options',
  'Verificada por la comunidad': 'Community verified',
  'Afirmación de otros usuarios, no es verificación oficial':
    'Confirmed by other members, not official verification',
  'Usted afirma conocer a esta persona en persona y haber tenido algún tipo de interacción.':
    'You confirm that you know this person in real life and have had an interaction with them.',
  'ELIGE TU ACCESO': 'CHOOSE YOUR ACCESS',
  'Esta cuenta puede entrar de tres maneras.': 'This account can sign in three ways.',
  'Entrar como Super usuario': 'Sign in as Super user',
  'Admin: editar cualquier perfil, verificar y destacar acompañantes.':
    'Admin: edit any profile, verify, and feature companions.',
  'NIVEL': 'TIER',
  'Caballero': 'Gentleman',
  'Legal · Scortsway': 'Legal · Scortsway',
  'Completa tu perfil': 'Complete your profile',
  'Completar': 'Complete',
  'Ver más acompañantes en Explorar': 'See more companions in Explore',
  'EVENTOS': 'EVENTS',
  'Casas y encuentros': 'Venues & gatherings',
  'Crear evento': 'Create event',
  'Más adelante, si te interesa, podrás activar opciones como':
    'Later, if you’d like, you can enable options such as',
  'desde tu perfil.': 'from your profile.',
  'Scortsway · Inicio': 'Scortsway · Feed',
  'Miembro desde hoy': 'Member since today',
  'Te enviamos un código a tu correo para verificarlo': 'We sent a code to your email to verify it',
  'Ingresa el código de 6 dígitos que enviamos a tu correo. Expira en 30 minutos.':
    'Enter the 6-digit code we sent to your email. It expires in 30 minutes.',
  'Código de 6 dígitos': '6-digit code',
  'Verificar': 'Verify',
  'Verificando…': 'Verifying…',
  'Reenviar código': 'Resend code',
  'Reenviando…': 'Resending…',
  'Sin reenvíos disponibles': 'No resends remaining',
  'Verificar después': 'Verify later',
  'Verifica tu correo para asegurar tu cuenta': 'Verify your email to secure your account',
  'Verificar ahora': 'Verify now',
  'Te enviamos un nuevo código a tu correo.': 'We sent a new code to your email.',
  'Correo verificado correctamente.': 'Email verified successfully.',
  'Ingresa un código válido de 6 dígitos.': 'Enter a valid 6-digit code.',
  'Ya alcanzaste el máximo de 3 reenvíos. Revisa tu correo o carpeta de spam.':
    'You reached the maximum of 3 resends. Check your inbox or spam folder.',
  'Código incorrecto. Revisa tu correo e intenta de nuevo.':
    'Incorrect code. Check your email and try again.',
  'El código expiró. Solicita uno nuevo.': 'The code expired. Request a new one.',
  'No hay un código activo. Solicita uno nuevo.': 'There is no active code. Request a new one.',
};

/* ============================================================================
 * Domain Translator Functions
 * ========================================================================== */

export function translateService(service: string, lang: AppLang): string {
  if (lang === 'es' || !service) return service;
  return SERVICE_TRANSLATIONS_EN[service] ?? ES_TO_EN[service] ?? service;
}

export function translateAttrKey(key: AttributeKey | string, lang: AppLang): string {
  const clean = String(key || '').trim().toLowerCase() as AttributeKey;
  if (lang === 'es') return ATTRIBUTE_LABELS[clean] ?? String(key);
  return ATTRIBUTE_KEY_TRANSLATIONS_EN[clean] ?? ATTRIBUTE_LABELS[clean] ?? String(key);
}

export function translateAttrOption(
  key: AttributeKey | string,
  optionIdOrLabel: string,
  lang: AppLang,
  gender: 'f' | 'm' = 'f',
): string {
  const cleanKey = String(key || '').trim().toLowerCase() as AttributeKey;
  const raw = String(optionIdOrLabel || '').trim();
  if (!raw) return '';

  const options = ATTRIBUTE_OPTIONS[cleanKey];
  if (!options) return lang === 'en' ? (ES_TO_EN[raw] ?? raw) : raw;

  // Match by id first, or by Spanish f/m label (with or without range suffix)
  const lower = raw.toLowerCase();
  const matched =
    options.find((opt) => opt.id === lower) ??
    options.find(
      (opt) =>
        opt.f.toLowerCase() === lower ||
        (opt.m && opt.m.toLowerCase() === lower) ||
        opt.f.split(' · ')[0].toLowerCase() === lower ||
        (opt.m && opt.m.split(' · ')[0].toLowerCase() === lower),
    );

  if (!matched) return lang === 'en' ? (ES_TO_EN[raw] ?? raw) : raw;

  if (lang === 'es') {
    return (gender === 'm' && matched.m) || matched.f;
  }

  const enEntry = ATTRIBUTE_OPTION_TRANSLATIONS_EN[cleanKey]?.[matched.id];
  if (!enEntry) return (gender === 'm' && matched.m) || matched.f;
  return (gender === 'm' && enEntry.m) || enEntry.f;
}

export function translateAudience(audience: ServiceAudience | string, lang: AppLang): string {
  const raw = String(audience || '').trim();
  const key = raw.toLowerCase() as ServiceAudience;
  if (lang === 'es') return SERVICE_AUDIENCE_LABELS[key] ?? raw;
  if (key in SERVICE_AUDIENCE_TRANSLATIONS_EN) return SERVICE_AUDIENCE_TRANSLATIONS_EN[key];
  const byLabel = (Object.entries(SERVICE_AUDIENCE_LABELS) as [ServiceAudience, string][]).find(
    ([, label]) => label.toLowerCase() === key,
  );
  return byLabel ? SERVICE_AUDIENCE_TRANSLATIONS_EN[byLabel[0]] : (ES_TO_EN[raw] ?? raw);
}

export function translatePlace(place: ServicePlace | string, lang: AppLang): string {
  const raw = String(place || '').trim();
  const key = raw.toLowerCase() as ServicePlace;
  if (lang === 'es') return SERVICE_PLACE_LABELS[key] ?? raw;
  if (key in SERVICE_PLACE_TRANSLATIONS_EN) return SERVICE_PLACE_TRANSLATIONS_EN[key];
  const byLabel = (Object.entries(SERVICE_PLACE_LABELS) as [ServicePlace, string][]).find(
    ([, label]) => label.toLowerCase() === key,
  );
  return byLabel ? SERVICE_PLACE_TRANSLATIONS_EN[byLabel[0]] : (ES_TO_EN[raw] ?? raw);
}

export function translateLanguage(language: ModelLanguage | string, lang: AppLang): string {
  const raw = String(language || '').trim();
  if (lang === 'es' || !raw) return raw;
  const exact = MODEL_LANGUAGES.find((item) => item.toLowerCase() === raw.toLowerCase());
  return exact ? MODEL_LANGUAGE_TRANSLATIONS_EN[exact] : (ES_TO_EN[raw] ?? raw);
}

export function translateModelType(type: ModelType | string, lang: AppLang, plural = false): string {
  const raw = String(type || '').trim();
  const key = raw.toLowerCase() as ModelType;
  if (lang === 'es') {
    if (plural && key in WANT_TYPE_LABELS) return WANT_TYPE_LABELS[key];
    if (key in MODEL_TYPE_LABELS) return MODEL_TYPE_LABELS[key];
    return raw;
  }
  if (plural && key in WANT_TYPE_TRANSLATIONS_EN) return WANT_TYPE_TRANSLATIONS_EN[key];
  if (key in MODEL_TYPE_TRANSLATIONS_EN) return MODEL_TYPE_TRANSLATIONS_EN[key];
  const bySingular = (Object.entries(MODEL_TYPE_LABELS) as [ModelType, string][]).find(
    ([, label]) => label.toLowerCase() === key,
  );
  if (bySingular) return plural ? WANT_TYPE_TRANSLATIONS_EN[bySingular[0]] : MODEL_TYPE_TRANSLATIONS_EN[bySingular[0]];
  const byPlural = (Object.entries(WANT_TYPE_LABELS) as [ModelType, string][]).find(
    ([, label]) => label.toLowerCase() === key,
  );
  if (byPlural) return WANT_TYPE_TRANSLATIONS_EN[byPlural[0]];
  return ES_TO_EN[raw] ?? raw;
}

export function translateUserLevel(level: UserLevel | MemberBadge | string, lang: AppLang): string {
  const raw = String(level || '').trim();
  const key = raw.toLowerCase() as MemberBadge;
  if (lang === 'es') {
    if (key in USER_LEVEL_LABELS) return USER_LEVEL_LABELS[key as UserLevel];
    if (key in MEMBER_BADGE_LABELS) return MEMBER_BADGE_LABELS[key];
    return raw;
  }
  if (key in USER_LEVEL_TRANSLATIONS_EN) return USER_LEVEL_TRANSLATIONS_EN[key];
  if (raw === 'Usuario Fantasma') return 'Guest Member';
  const byBadge = (Object.entries(MEMBER_BADGE_LABELS) as [MemberBadge, string][]).find(
    ([, label]) => label.toLowerCase() === key,
  );
  return byBadge ? USER_LEVEL_TRANSLATIONS_EN[byBadge[0]] : (ES_TO_EN[raw] ?? raw);
}

export function translateWhatsappVis(vis: WhatsappVisibility | string, lang: AppLang): string {
  const raw = String(vis || '').trim();
  const key = raw.toLowerCase() as WhatsappVisibility;
  if (lang === 'es') return WHATSAPP_VISIBILITY_LABELS[key] ?? raw;
  if (key in WHATSAPP_VISIBILITY_TRANSLATIONS_EN) return WHATSAPP_VISIBILITY_TRANSLATIONS_EN[key];
  const byLabel = (Object.entries(WHATSAPP_VISIBILITY_LABELS) as [WhatsappVisibility, string][]).find(
    ([, label]) => label.toLowerCase() === key,
  );
  return byLabel ? WHATSAPP_VISIBILITY_TRANSLATIONS_EN[byLabel[0]] : (ES_TO_EN[raw] ?? raw);
}

export function translateEducationArea(area: EducationArea | string, lang: AppLang): string {
  const key = String(area || '').trim().toLowerCase() as EducationArea;
  if (lang === 'es') return EDUCATION_AREA_LABELS[key] ?? String(area);
  return EDUCATION_AREA_TRANSLATIONS_EN[key] ?? String(area);
}

export function translateTokenLedgerKind(kind: TokenLedgerKind | string, lang: AppLang): string {
  const key = String(kind || '').trim().toLowerCase() as TokenLedgerKind;
  if (lang === 'es') return TOKEN_LEDGER_LABELS[key] ?? String(kind);
  return TOKEN_LEDGER_TRANSLATIONS_EN[key] ?? String(kind);
}

export function translateRascaStatus(status: RascaStatus | string, lang: AppLang): string {
  const key = String(status || '').trim().toLowerCase() as RascaStatus;
  if (lang === 'es') return key in RASCA_STATUS_TRANSLATIONS_EN ? ES_TO_EN[key] || String(status) : String(status);
  return RASCA_STATUS_TRANSLATIONS_EN[key] ?? String(status);
}

export function translateLegalDoc(doc: LegalDocument, lang: AppLang): LegalDocument;
export function translateLegalDoc(docId: LegalDocId, lang: AppLang, fallback?: LegalDocument): LegalDocument | undefined;
export function translateLegalDoc(
  docOrId: LegalDocument | LegalDocId,
  lang: AppLang,
  fallback?: LegalDocument,
): LegalDocument | undefined {
  if (typeof docOrId === 'string') {
    if (lang === 'en') return LEGAL_DOCUMENTS_EN[docOrId] ?? fallback;
    return fallback;
  }
  if (lang === 'en') return LEGAL_DOCUMENTS_EN[docOrId.id] ?? docOrId;
  return docOrId;
}

/* ============================================================================
 * Dynamic Pattern & Exact Text Translator: translateText(text, lang)
 * ========================================================================== */

function translateSpanishDateFragment(day: string, monthEs: string): string {
  const m = MONTHS_ES_TO_EN[monthEs.toLowerCase()] ?? monthEs;
  return `${m} ${day}`;
}

/**
 * Translates an exact Spanish UI string or dynamic pattern into English when `lang === 'en'`.
 * When `lang === 'es'`, returns the original string untouched.
 */
export function translateText(text: string, lang: AppLang): string {
  if (lang === 'es' || !text) return text;
  const trimmed = text.trim();
  if (!trimmed) return text;

  // 1. Direct lookup in exact dictionaries
  if (trimmed in ES_TO_EN) return ES_TO_EN[trimmed];
  if (trimmed in SERVICE_TRANSLATIONS_EN) return SERVICE_TRANSLATIONS_EN[trimmed];
  if (trimmed in MODEL_LANGUAGE_TRANSLATIONS_EN) {
    return MODEL_LANGUAGE_TRANSLATIONS_EN[trimmed as ModelLanguage];
  }
  const lower = trimmed.toLowerCase();
  if (lower in SERVICE_AUDIENCE_TRANSLATIONS_EN) {
    return SERVICE_AUDIENCE_TRANSLATIONS_EN[lower as ServiceAudience];
  }
  if (lower in SERVICE_PLACE_TRANSLATIONS_EN) {
    return SERVICE_PLACE_TRANSLATIONS_EN[lower as ServicePlace];
  }
  if (lower in MODEL_TYPE_TRANSLATIONS_EN) {
    return MODEL_TYPE_TRANSLATIONS_EN[lower as ModelType];
  }
  if (lower in USER_LEVEL_TRANSLATIONS_EN) {
    return USER_LEVEL_TRANSLATIONS_EN[lower as MemberBadge];
  }
  if (lower in WHATSAPP_VISIBILITY_TRANSLATIONS_EN) {
    return WHATSAPP_VISIBILITY_TRANSLATIONS_EN[lower as WhatsappVisibility];
  }

  // 2. Dynamic patterns
  let match: RegExpMatchArray | null;

  // "X resultados" / "1 resultado"
  if ((match = trimmed.match(/^(\d+)\s+resultados?$/i))) {
    const n = Number(match[1]);
    return `${n} ${n === 1 ? 'result' : 'results'}`;
  }

  // "X acompañantes" / "1 acompañante"
  if ((match = trimmed.match(/^(\d+)\s+acompañantes?$/i))) {
    const n = Number(match[1]);
    return `${n} ${n === 1 ? 'companion' : 'companions'}`;
  }

  // Member since labels
  if (trimmed === 'Miembro desde hoy') return 'Member since today';
  if ((match = trimmed.match(/^Miembro desde hace (\d+) días?$/i))) {
    const n = Number(match[1]);
    return `Member for ${n} ${n === 1 ? 'day' : 'days'}`;
  }
  if ((match = trimmed.match(/^Miembro desde hace (\d+) mes(?:es)?$/i))) {
    const n = Number(match[1]);
    return `Member for ${n} ${n === 1 ? 'month' : 'months'}`;
  }
  if ((match = trimmed.match(/^Miembro desde hace (\d+) años?$/i))) {
    const n = Number(match[1]);
    return `Member for ${n} ${n === 1 ? 'year' : 'years'}`;
  }

  // "Bilingüe · Inglés"
  if ((match = trimmed.match(/^Bilingüe\s*·\s*(.+)$/i))) {
    return `Bilingual · ${translateLanguage(match[1], 'en')}`;
  }

  // Two languages joined: "Inglés · Francés"
  if ((match = trimmed.match(/^(Inglés|Francés|Portugués|Italiano|Alemán)\s*·\s*(Inglés|Francés|Portugués|Italiano|Alemán)$/i))) {
    return `${translateLanguage(match[1], 'en')} · ${translateLanguage(match[2], 'en')}`;
  }

  // "Tokens: X · Recargar tokens"
  if ((match = trimmed.match(/^Tokens:\s*([\d.,]+)\s*·\s*Recargar tokens$/i))) {
    return `Tokens: ${match[1]} · Top up tokens`;
  }

  // "Impulso activo · HH:MM:SS restantes"
  if ((match = trimmed.match(/^Impulso activo\s*·\s*(\d{2}:\d{2}:\d{2})\s*restantes$/i))) {
    return `Boost active · ${match[1]} left`;
  }

  // "¡Perfil impulsado por X horas!"
  if ((match = trimmed.match(/^¡?Perfil impulsado por (\d+) horas!?$/i))) {
    return `Profile boosted for ${match[1]} hours!`;
  }

  // Age range "18 – 70+ años"
  if ((match = trimmed.match(/^(\d+)\s*[–-]\s*(\d+\+?)\s*años$/i))) {
    return `${match[1]} – ${match[2]} yrs`;
  }

  // "Siguiendo · X", "Guardados · X", "Mis compras · X", "Otros · X"
  if ((match = trimmed.match(/^(Siguiendo|Guardados|Mis compras|Otros)\s*·\s*(\d+)$/i))) {
    const head = ES_TO_EN[match[1]] ?? match[1];
    return `${head} · ${match[2]}`;
  }

  // "Más filtros · Apariencia · X"
  if ((match = trimmed.match(/^Más filtros\s*·\s*Apariencia\s*·\s*(\d+)$/i))) {
    return `More filters · Appearance · ${match[1]}`;
  }

  // "Mis atributos · opcional · X"
  if ((match = trimmed.match(/^Mis atributos\s*·\s*opcional\s*·\s*(\d+)$/i))) {
    return `My attributes · optional · ${match[1]}`;
  }

  // "Club de fans · 150t / 30d" or "Club de fans · 150 tokens"
  if ((match = trimmed.match(/^Club de fans\s*·\s*(.+)$/i))) {
    return `Fan Club · ${match[1]}`;
  }

  // "Club de fans de X: Y tokens por 30 días."
  if ((match = trimmed.match(/^Club de fans de (.+?):\s*(\d+)\s*tokens por 30 días\.?$/i))) {
    return `${match[1]}'s Fan Club: ${match[2]} tokens for 30 days.`;
  }

  // "Incluye X tokens de regalo (no transferibles · solo uso en la app)."
  if ((match = trimmed.match(/^Incluye (\d+) tokens de regalo \(no transferibles · solo uso en la app\)\.?$/i))) {
    return `Includes ${match[1]} gift tokens (non-transferable · in-app use only).`;
  }

  // "Mínimo para solicitar pago: $45 USD (900 tokens) · Avance: 50%"
  if ((match = trimmed.match(/^Mínimo para solicitar pago:\s*\$(\d+(?:\.\d+)?)\s*USD\s*\((\d+)\s*tokens\)\s*·\s*Avance:\s*(\d+)%$/i))) {
    return `Minimum to request payout: $${match[1]} USD (${match[2]} tokens) · Progress: ${match[3]}%`;
  }

  // "Recibirás $X USD en 2 a 5 días"
  if ((match = trimmed.match(/^Recibirás \$(\d+(?:\.\d+)?)\s*USD en (.+)$/i))) {
    return `You'll receive $${match[1]} USD in ${translateText(match[2], 'en')}`;
  }

  // Cutoff dates: "14 de ene y 31 de ene" or "14 de ene"
  if ((match = trimmed.match(/^(\d{1,2}) de ([a-záéíóú]{3}) y (\d{1,2}) de ([a-záéíóú]{3})$/i))) {
    return `${translateSpanishDateFragment(match[1], match[2])} and ${translateSpanishDateFragment(match[3], match[4])}`;
  }
  if ((match = trimmed.match(/^(\d{1,2}) de ([a-záéíóú]{3})$/i))) {
    return translateSpanishDateFragment(match[1], match[2]);
  }

  // Panic code hints
  if ((match = trimmed.match(/^Escribe (\d+) = y regresas a la app\.?$/i))) {
    return `Enter ${match[1]} = to return to the app.`;
  }
  if ((match = trimmed.match(/^Código guardado \((\d+) = para volver\)\.?$/i))) {
    return `Code saved (${match[1]} = to return).`;
  }

  // Explore main toggle counts
  if ((match = trimmed.match(/^Conversación, sin otros servicios\s*·\s*(\d+)$/i))) {
    return `Conversation only, no other services · ${match[1]}`;
  }
  if ((match = trimmed.match(/^Fotos y videos en su perfil\s*·\s*(\d+)$/i))) {
    return `Photos & videos on their profile · ${match[1]}`;
  }
  if ((match = trimmed.match(/^Acompañamiento con precio y descripción\s*·\s*(\d+)$/i))) {
    return `Companionship with price & details · ${match[1]}`;
  }
  if ((match = trimmed.match(/^Cuidado, higiene y consentimiento\s*·\s*(\d+)$/i))) {
    return `Care, hygiene & consent · ${match[1]}`;
  }

  // Password strength
  if ((match = trimmed.match(/^Fuerza:\s*(débil|media|fuerte)$/i))) {
    return `Strength: ${ES_TO_EN[match[1].toLowerCase()] ?? match[1]}`;
  }

  // "Activa · $350" / "Aceptada · $100"
  if ((match = trimmed.match(/^(Activa|Aceptada)\s*·\s*(.+)$/i))) {
    const label = match[1].toLowerCase() === 'activa' ? 'Active' : 'Approved';
    return `${label} · ${translateText(match[2], 'en')}`;
  }

  // "El más restrictivo ahora: X."
  if ((match = trimmed.match(/^El más restrictivo ahora:\s*(.+?)\.?$/i))) {
    return `Most restrictive right now: ${translateText(match[1], 'en')}.`;
  }

  // Attribute chip labels: "Ojos café", "Cabello negro", "Estatura media", "Cuerpo promedio"
  if (trimmed === 'Cuerpo promedio') return 'Average build';
  if (trimmed === 'Cabello de color') return 'Colored hair';
  if ((match = trimmed.match(/^Ojos (.+)$/i))) {
    return `${translateAttrOption('ojos', match[1], 'en')} eyes`;
  }
  if ((match = trimmed.match(/^Cabello (.+)$/i))) {
    return `${translateAttrOption('cabello', match[1], 'en')} hair`;
  }
  if ((match = trimmed.match(/^Estatura (.+)$/i))) {
    return `${translateAttrOption('estatura', match[1], 'en').split(' · ')[0]} height`;
  }

  // "Estado: X"
  if ((match = trimmed.match(/^Estado:\s*(.+)$/i))) {
    return `Status: ${translateText(match[1], 'en')}`;
  }

  // "Fotos: X"
  if ((match = trimmed.match(/^Fotos:\s*(\d+)$/i))) {
    return `Photos: ${match[1]}`;
  }

  // "Listo · 4/4 principales · toca uno marcado para cambiarlo"
  if ((match = trimmed.match(/^Listo · (\d+)\/(\d+) principales · toca uno marcado para cambiarlo$/i))) {
    return `Ready · ${match[1]}/${match[2]} main · tap a selected one to swap`;
  }

  // "Elige 4 principales · X/4"
  if ((match = trimmed.match(/^Elige (\d+) principales · (\d+)\/(\d+)$/i))) {
    return `Choose ${match[1]} main · ${match[2]}/${match[3]}`;
  }

  // "Idiomas: Inglés · Francés"
  if ((match = trimmed.match(/^Idiomas:\s*(.+)$/i))) {
    const parts = match[1].split(/\s*·\s*|\s*,\s*/).map((p) => translateLanguage(p, 'en'));
    return `Languages: ${parts.join(' · ')}`;
  }

  // "Mis atributos · opcional · X ▴" / "Más filtros · Apariencia · X ▾"
  if ((match = trimmed.match(/^Mis atributos\s*·\s*opcional(?:\s*·\s*(\d+))?\s*([▴▾])$/i))) {
    return `My attributes · optional${match[1] ? ` · ${match[1]}` : ''} ${match[2]}`;
  }
  if ((match = trimmed.match(/^Más filtros\s*·\s*Apariencia(?:\s*·\s*(\d+))?\s*([▴▾])$/i))) {
    return `More filters · Appearance${match[1] ? ` · ${match[1]}` : ''} ${match[2]}`;
  }

  // "Máximo X servicios principales. Desmarca uno para elegir otro."
  if ((match = trimmed.match(/^Máximo (\d+) servicios principales\. Desmarca uno para elegir otro\.$/i))) {
    return `Maximum ${match[1]} main services. Deselect one to pick another.`;
  }

  // "Pareja · Hombre y Mujer"
  if ((match = trimmed.match(/^Pareja\s*·\s*(.+)$/i))) {
    return `Couple · ${translateText(match[1], 'en')}`;
  }

  // "Incluye X"
  if ((match = trimmed.match(/^Incluye\s+(.+)$/i))) {
    return `Includes ${match[1]}`;
  }

  // "Elige Hombre · Rango de edad"
  if ((match = trimmed.match(/^Elige\s+(.+)$/i))) {
    return `Choose ${translateText(match[1], 'en')}`;
  }

  return text;
}

/** Inline bilingual helper. Uses stored language when `lang` is omitted. */
export function tr(es: string, en: string, lang?: AppLang): string {
  const active = lang ?? getStoredLang();
  return active === 'en' ? en : es;
}

/**
 * Translates either a dot-key from `I18N_KEYS` or an exact Spanish string via `translateText`.
 * Supports `{var}` placeholder interpolation via `params`.
 */
export function tForLang(keyOrText: string, lang: AppLang, params?: Record<string, string | number>): string {
  const entry = I18N_KEYS[keyOrText];
  let output = entry ? entry[lang] : translateText(keyOrText, lang);
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      output = output.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
  }
  return output;
}

/* ============================================================================
 * React Context, Provider & Hook
 * ========================================================================== */

export interface I18nContextValue {
  lang: AppLang;
  setLang: (lang: AppLang) => void;
  toggleLang: () => void;
  t: (keyOrText: string, params?: Record<string, string | number>) => string;
  tr: (es: string, en: string) => string;
  translateText: (text: string) => string;
  tService: (service: string) => string;
  tAttrKey: (key: AttributeKey | string) => string;
  tAttrOption: (key: AttributeKey | string, optionIdOrLabel: string, gender?: 'f' | 'm') => string;
  tAudience: (audience: ServiceAudience | string) => string;
  tPlace: (place: ServicePlace | string) => string;
  tLanguage: (language: ModelLanguage | string) => string;
  tModelType: (type: ModelType | string, plural?: boolean) => string;
  tUserLevel: (level: UserLevel | MemberBadge | string) => string;
  tWhatsappVis: (vis: WhatsappVisibility | string) => string;
  tEducationArea: (area: EducationArea | string) => string;
  tTokenLedgerKind: (kind: TokenLedgerKind | string) => string;
  tRascaStatus: (status: RascaStatus | string) => string;
}

function buildContextValue(lang: AppLang, setLang: (next: AppLang) => void, toggleLang: () => void): I18nContextValue {
  return {
    lang,
    setLang,
    toggleLang,
    t: (keyOrText, params) => tForLang(keyOrText, lang, params),
    tr: (es, en) => (lang === 'en' ? en : es),
    translateText: (text) => translateText(text, lang),
    tService: (service) => translateService(service, lang),
    tAttrKey: (key) => translateAttrKey(key, lang),
    tAttrOption: (key, optionIdOrLabel, gender = 'f') => translateAttrOption(key, optionIdOrLabel, lang, gender),
    tAudience: (audience) => translateAudience(audience, lang),
    tPlace: (place) => translatePlace(place, lang),
    tLanguage: (language) => translateLanguage(language, lang),
    tModelType: (type, plural = false) => translateModelType(type, lang, plural),
    tUserLevel: (level) => translateUserLevel(level, lang),
    tWhatsappVis: (vis) => translateWhatsappVis(vis, lang),
    tEducationArea: (area) => translateEducationArea(area, lang),
    tTokenLedgerKind: (kind) => translateTokenLedgerKind(kind, lang),
    tRascaStatus: (status) => translateRascaStatus(status, lang),
  };
}

const defaultSetLang = (next: AppLang) => saveStoredLang(next);
const defaultToggleLang = () => saveStoredLang(getStoredLang() === 'es' ? 'en' : 'es');

const I18nContext = createContext<I18nContextValue>(
  buildContextValue('es', defaultSetLang, defaultToggleLang),
);

export interface I18nProviderProps {
  children: React.ReactNode;
  initialLang?: AppLang;
}

const domOriginalText = new WeakMap<Text, string>();
const domLastTranslatedText = new WeakMap<Text, string>();
const domOriginalAttrs = new WeakMap<Element, Record<string, string>>();
const domLastTranslatedAttrs = new WeakMap<Element, Record<string, string>>();

const DOM_TRANSLATABLE_ATTRS = ['placeholder', 'title', 'aria-label'] as const;
const DOM_SKIP_SELECTOR = 'script, style, noscript, code, pre, textarea, [data-no-i18n]';

function shouldSkipDomValue(trimmed: string): boolean {
  if (!trimmed) return true;
  if (!/[A-Za-zÁÉÍÓÚáéíóúÑñÜü]/.test(trimmed)) return true;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return true;
  if (/^(?:https?:\/\/|www\.)\S+$/i.test(trimmed)) return true;
  return false;
}

function translatePreservingWhitespace(raw: string, lang: AppLang): string {
  if (lang === 'es' || !raw) return raw;
  const m = raw.match(/^(\s*)([\s\S]*?)(\s*)$/);
  if (!m) return raw;
  const [, lead, trimmed, trail] = m;
  if (shouldSkipDomValue(trimmed)) return raw;
  const translated = translateText(trimmed, 'en');
  return translated === trimmed ? raw : `${lead}${translated}${trail}`;
}

function isDomIgnored(el: Element | null): boolean {
  if (!el) return true;
  return Boolean(el.closest(DOM_SKIP_SELECTOR));
}

function applyDomTextNode(node: Text, lang: AppLang): void {
  if (isDomIgnored(node.parentElement)) return;
  const cur = node.nodeValue ?? '';
  if (lang === 'en') {
    if (!domOriginalText.has(node) || (domLastTranslatedText.has(node) && cur !== domLastTranslatedText.get(node))) {
      domOriginalText.set(node, cur);
    }
    const src = domOriginalText.get(node) ?? cur;
    const next = translatePreservingWhitespace(src, 'en');
    if (next !== cur) {
      node.nodeValue = next;
      domLastTranslatedText.set(node, next);
    } else if (next !== src) {
      domLastTranslatedText.set(node, next);
    }
  } else if (domOriginalText.has(node)) {
    const orig = domOriginalText.get(node)!;
    const last = domLastTranslatedText.get(node);
    if (last !== undefined && cur === last && cur !== orig) {
      node.nodeValue = orig;
    }
    domLastTranslatedText.delete(node);
  }
}

function applyDomElementAttrs(el: Element, lang: AppLang): void {
  if (isDomIgnored(el)) return;
  for (const attr of DOM_TRANSLATABLE_ATTRS) {
    if (!el.hasAttribute(attr)) continue;
    const cur = el.getAttribute(attr) ?? '';
    if (lang === 'en') {
      let origMap = domOriginalAttrs.get(el);
      if (!origMap) {
        origMap = {};
        domOriginalAttrs.set(el, origMap);
      }
      let lastMap = domLastTranslatedAttrs.get(el);
      if (!lastMap) {
        lastMap = {};
        domLastTranslatedAttrs.set(el, lastMap);
      }
      if (!(attr in origMap) || (attr in lastMap && cur !== lastMap[attr])) {
        origMap[attr] = cur;
      }
      const src = origMap[attr];
      const next = translatePreservingWhitespace(src, 'en');
      if (next !== cur) {
        el.setAttribute(attr, next);
        lastMap[attr] = next;
      } else if (next !== src) {
        lastMap[attr] = next;
      }
    } else {
      const origMap = domOriginalAttrs.get(el);
      const lastMap = domLastTranslatedAttrs.get(el);
      if (origMap && lastMap && attr in origMap && attr in lastMap) {
        if (cur === lastMap[attr] && cur !== origMap[attr]) {
          el.setAttribute(attr, origMap[attr]);
        }
        delete lastMap[attr];
      }
    }
  }
}

function walkAndApplyDom(root: Node, lang: AppLang): void {
  if (root.nodeType === Node.TEXT_NODE) {
    applyDomTextNode(root as Text, lang);
    return;
  }
  if (root.nodeType === Node.ELEMENT_NODE) {
    const el = root as Element;
    if (isDomIgnored(el)) return;
    applyDomElementAttrs(el, lang);
  } else if (root.nodeType !== Node.DOCUMENT_FRAGMENT_NODE) {
    return;
  }

  if (typeof document === 'undefined') return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  let current = walker.nextNode();
  while (current) {
    if (current.nodeType === Node.TEXT_NODE) {
      applyDomTextNode(current as Text, lang);
    } else if (current.nodeType === Node.ELEMENT_NODE) {
      applyDomElementAttrs(current as Element, lang);
    }
    current = walker.nextNode();
  }
}

export function I18nProvider({ children, initialLang }: I18nProviderProps) {
  const [lang, setLangState] = useState<AppLang>(() => initialLang ?? getStoredLang());

  useEffect(() => {
    applyDocumentLang(lang);
  }, [lang]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const rootEl = document.getElementById('root');
    const target: Node | null = document.body ?? rootEl;
    if (!target) return;

    let applying = false;
    let observer: MutationObserver | null = null;

    const applyNodes = (nodes?: Iterable<Node>) => {
      if (applying) return;
      applying = true;
      try {
        if (nodes) {
          for (const node of nodes) walkAndApplyDom(node, lang);
        } else {
          walkAndApplyDom(target, lang);
        }
      } finally {
        observer?.takeRecords();
        applying = false;
      }
    };

    applyNodes();

    if (lang !== 'en' || typeof MutationObserver === 'undefined') {
      return;
    }

    observer = new MutationObserver((mutations) => {
      if (applying) return;
      const dirty = new Set<Node>();
      for (const m of mutations) {
        if (m.type === 'characterData') {
          dirty.add(m.target);
        } else if (m.type === 'attributes') {
          dirty.add(m.target);
        } else if (m.type === 'childList') {
          m.addedNodes.forEach((n) => dirty.add(n));
        }
      }
      if (dirty.size > 0) applyNodes(dirty);
    });

    observer.observe(target, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['placeholder', 'title', 'aria-label'],
    });

    return () => {
      observer?.disconnect();
    };
  }, [lang]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onStorage = (event: StorageEvent) => {
      if (event.key === LANG_STORAGE_KEY && (event.newValue === 'es' || event.newValue === 'en')) {
        setLangState(event.newValue);
      }
    };
    const onCustom = (event: Event) => {
      const detail = (event as CustomEvent<AppLang>).detail;
      if (detail === 'es' || detail === 'en') setLangState(detail);
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener(LANG_CHANGE_EVENT, onCustom);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener(LANG_CHANGE_EVENT, onCustom);
    };
  }, []);

  const setLang = useCallback((next: AppLang) => {
    setLangState(next);
    saveStoredLang(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => {
      const next: AppLang = prev === 'es' ? 'en' : 'es';
      saveStoredLang(next);
      return next;
    });
  }, []);

  const value = useMemo(() => buildContextValue(lang, setLang, toggleLang), [lang, setLang, toggleLang]);

  return React.createElement(I18nContext.Provider, { value }, children);
}

/** Access current language, toggle, and all domain translation helpers. */
export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
