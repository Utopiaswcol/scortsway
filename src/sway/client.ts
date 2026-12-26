import type { AttributeKey, ModelAttributes, ModelLanguage, ModelSchedule, ServiceAudience, ServicePlace } from './services';

export type SwayProfileType = 'hombre' | 'mujer' | 'pareja' | '';

export type SwayCoupleComposition = 'hombre_mujer' | 'dos_mujeres' | 'dos_hombres' | '';

export type SwaySeekGender = 'hombres' | 'mujeres' | 'parejas';

export type SwayProfileKind = 'acompanante' | 'cliente';

export type SwayModelType = 'chica' | 'hombre' | 'pareja' | 'trans';

export interface SwayPerson {
  id: number;
  alias: string;
  /** Owner-only account email. */
  email?: string;
  /** Owner-only email verification state. */
  emailVerified?: boolean;
  role: 'solo_male' | 'solo_female' | 'couple';
  profileKind: SwayProfileKind;
  services: string[];
  /** Modo solo conversar: sin tags de servicio; se destaca en tarjeta y perfil. */
  soloConversar?: boolean;
  /** Secondary tags: profile only, never on the Explorar card. */
  servicesExtra?: string[];
  /** Lugar de servicio (campo propio, varios). */
  places?: ServicePlace[];
  /** A quién presta servicio (Mujeres, Hombres, Parejas, Grupos). */
  servesAudiences?: ServiceAudience[];
  /** Idiomas adicionales que habla la acompañante (máx. 2). */
  languages?: ModelLanguage[];
  /** Fecha de creación de la cuenta (para mostrar antigüedad). */
  memberSince?: string;
  /** Atributos físicos, una opción por atributo. */
  attributes?: ModelAttributes;
  /** Hasta 2 atributos destacados en la tarjeta de Explorar. */
  featuredAttrs?: AttributeKey[];
  schedule?: ModelSchedule | null;
  userLevel: string;
  /** Usuario: Fantasma / Registrado / Caballero (Oro, Platino, Diamante por tokens). Null en modelos. */
  memberBadge?: SwayMemberBadge | null;
  /** Membresía Caballero vigente (comentar + WhatsApp directo). */
  membershipActive?: boolean;
  /** Owner-only: fin de la membresía vigente (ISO). */
  membershipUntil?: string;
  /** Owner-only: plan vigente («monthly» o «semester»). Vacío si no hay membresía. */
  membershipPlan?: '' | 'monthly' | 'semester';
  /** Directory type (modelo only; null for clientes). */
  modelType?: SwayModelType | null;
  /** Hourly rate range; rateOnRequest = "A consultar". */
  rateMin?: number;
  rateMax?: number;
  rateOnRequest?: boolean;
  /** Paid visibility: listed first in Explorar and in the Inicio carousel. */
  featured?: boolean;
  /** Temporary 24h companion boost (50 tokens). */
  boostUntil?: string;
  boostActive?: boolean;
  boostHoursLeft?: number;
  /** Modelo: public follower count (feed follows). Null for clientes. */
  followerCount?: number | null;
  followedByMe?: boolean;
  /** Modelo: Ahora (interruptor Disponible) or A consultar. */
  availability?: 'ahora' | 'consultar' | null;
  /** Modelo marked available for services (toggle «Disponible»). */
  available?: boolean;
  /** Modelo: presentation video (data URL), playable from the profile. */
  introVideo?: string;
  /** Sector / zona in Bogotá, Medellín, Cali or Barranquilla. Never an exact address. */
  sector?: string;
  /** Client-only: shown as «cerca de ti» while «Cerca de mí» is on. Never a distance. */
  nearYou?: boolean;
  /** Owner-only switches: «En línea» (combined with real activity) and «Disponible». */
  onlineToggle?: boolean;
  availableToggle?: boolean;
  /** Modelo has a predefined automatic reply (used by «Pedir información»). */
  hasAutoReply?: boolean;
  /** Modelo: who may see her verified WhatsApp. */
  whatsappVisibility?: 'publico' | 'registrados' | 'desactivado' | null;
  /** Color del nick: membresía, tokens en cuenta, o normal. */
  nickTone?: 'plain' | 'tokens' | 'member';
  /** Owner-only: saved number confirmed with the code / still waiting for it. */
  whatsappVerified?: boolean;
  whatsappPending?: boolean;
  /** Owner-only: number saved and waiting for Super Admin review. */
  whatsappAwaitingReview?: boolean;
  /** Filled only for Caballeros (membresía activa, si la modelo lo pidió) and the owner. */
  whatsapp?: string;
  hasWhatsapp?: boolean;
  /** Owner-only: automatic reply to a first message. */
  autoReply?: string;
  /** Owner-only «Qué quiero ver». Empty = not chosen yet (shows everything). */
  wantTypes?: SwayModelType[];
  /** Owner-only: tipo de compañía elegido en el registro. */
  companyPref?: string;
  /** Owner-only: si ofrece fotos/videos (si / no / luego). */
  contentOffer?: string;
  contentSaleEnabled?: boolean;
  tipsEnabled?: boolean;
  officialAccount?: boolean;
  rascaInterest?: boolean;
  profileType: SwayProfileType;
  coupleComposition?: SwayCoupleComposition;
  quizDone: boolean;
  prefsDone: boolean;
  adaptiveDone: boolean;
  previewUsed: boolean;
  previewProfileId: number;
  previewCount?: number;
  previewMax?: number;
  stylePhrases: string[];
  city: string;
  ageMin: number;
  ageMax: number;
  seeks: string[];
  seekGenders: SwaySeekGender[];
  visibleTo: SwaySeekGender[];
  seekAgeMin: number;
  seekAgeMax: number;
  styles: string[];
  bond: string;
  limits: string[];
  interests: string[];
  bio: string;
  photo: string;
  affinity: number;
  bars: { label: string; value: number; detail: string }[];
  reason: string;
  because: string;
  self: boolean;
  verifiedApp: boolean;
  verifiedUsers: boolean;
  /** Official ✅ request pipeline: none | pending | approved | rejected */
  verificationStatus?: 'none' | 'pending' | 'approved' | 'rejected';
  /** How many people affirmed knowing them in person */
  communityCount?: number;
  communityNames?: string[];
  /** Viewer already affirmed knowing this person */
  iKnowThem?: boolean;
  verificationNote: string;
  /** Owner-only: admin review note / rejection reason for latest verification request */
  verificationReviewNote?: string;
  /** Owner-only: ISO/SQLite timestamp of latest verification submission */
  verificationSubmittedAt?: string;
  /** Owner-only: ISO/SQLite timestamp of latest verification review */
  verificationReviewedAt?: string;
  active: boolean;
  online?: boolean;
  /** none | pending_out | pending_in | connected */
  connectionStatus: 'none' | 'pending_out' | 'pending_in' | 'connected';
  connected: boolean;
  /** True when viewer is not connected — sensitive fields redacted. */
  limited?: boolean;
  /** Owner-only: mutually accepted connections. Empty for other viewers. */
  connectionsPeople?: { id: number; alias: string; photo: string }[];
  /** Owner-only count; null when viewing someone else. */
  connectionsCount?: number | null;
  /** Owner-only: people who sent a pending invite to me. */
  pendingInvitesPeople?: { id: number; alias: string; photo: string }[];
  /** Owner-only count; null when viewing someone else. */
  pendingInvitesCount?: number | null;
  galleryOpen: boolean;
  galleryCount: number;
  gallery: { id: number; url: string; caption?: string }[];
  fanClubPrice?: number;
  fanClubEnabled?: boolean;
  fanClubBio?: string;
  fanCount?: number | null;
  isFan?: boolean;
  fanExpiresAt?: string | null;
  hasFanContent?: boolean;
  /** Creator has Solo Fans or Exclusivo posts: shows «Venta de contenido» next to her name. */
  sellsContent?: boolean;
  /** Oferta «Novia por un día»: independiente del tag de servicio. */
  noviaPorUnDia?: boolean;
  /** Precio de la oferta. En público solo si está activa; la dueña lo ve siempre. */
  noviaPrice?: number;
  /** Qué incluye la oferta. En público solo si está activa; la dueña lo ve siempre. */
  noviaDescription?: string;
  /** Servicio exclusivo «Ráscame la espalda»: true solo si fue aceptada. */
  rascaApproved?: boolean;
  rascaPrice?: number;
  rascaDescription?: string;
  /** Solo la dueña: none | pending | approved | rejected. */
  rascaStatus?: 'none' | 'pending' | 'approved' | 'rejected';
  rascaReviewNote?: string;
  tokenBalance?: number;
  giftTokens?: number;
  earnedTokens?: number;
  earnedUsd?: number;
}

export interface SwayTokenPack {
  id: string;
  label: string;
  tokens: number;
  priceUsd: number;
  unitPrice: string;
}

export interface SwayWithdrawal {
  id: number;
  creatorId?: number;
  creatorAlias?: string;
  creatorCity?: string;
  tokens: number;
  usdAmount: number;
  status: 'pending' | 'approved' | 'paid' | 'rejected';
  method: string;
  account: string;
  note: string;
  reviewedAt?: string;
  createdAt: string;
}

export type SwayUsdtCurrency = 'usdttrc20' | 'usdterc20' | 'usdtbsc';

export interface SwayPendingCryptoPayment {
  paymentId: number;
  provider: string;
  paymentRef: string;
  payAddress: string;
  payAmount: number;
  payCurrency: string;
  networkLabel: string;
  expiresAt: string;
  qrUri: string;
  billingDescriptor?: string;
  tokensAmount?: number;
  amountUsd?: number;
  kind?: 'tokens' | 'membership';
}

export interface SwayPaymentStatusResponse {
  ok: boolean;
  paymentId: number;
  status: 'pending' | 'confirmed' | 'failed' | 'expired';
  provider: string;
  providerRef: string;
  kind: 'tokens' | 'membership';
  plan: string;
  tokensAmount: number;
  amountUsd: number;
  payAddress: string;
  payAmount: number;
  payCurrency: string;
  networkLabel: string;
  expiresAt: string;
  billingDescriptor: string;
  confirmedAt: string;
  wallet: SwayWallet;
}

export interface SwayPaymentGatewayInfo {
  provider: string;
  realGatewayReady: boolean;
  billingDescriptor: string;
  usdt?: {
    defaultCurrency: SwayUsdtCurrency;
    currencies: Array<{ code: SwayUsdtCurrency; label: string; networkLabel: string; shortLabel: string }>;
    sandbox: boolean;
    configured: boolean;
  };
  card?: {
    enabled: boolean;
    provider: 'ccbill' | 'segpay';
  };
  payout?: {
    mode: 'manual' | 'pandablue';
    autoEnabled: boolean;
  };
}

export interface SwayTokenLedgerEntry {
  id: number;
  kind: string;
  label: string;
  tokens: number;
  direction: 'in' | 'out';
  usdUser: number;
  usdCreator: number;
  usdPlatform?: number;
  peerId: number | null;
  peerAlias: string;
  note: string;
  availableAt: string;
  inHold: boolean;
  createdAt: string;
}

export interface SwayAdminTokensReport {
  summary: {
    totalSpendableTokens: number;
    totalGiftTokens: number;
    totalCompanionEarnedTokens: number;
    totalInHoldTokens: number;
    totalRechargedUsd: number;
    totalCreatorOwedUsd: number;
    platformMarginUsd: number;
  };
  payments?: {
    confirmedCount: number;
    failedCount: number;
    totalUsd: number;
    totalCop: number;
  };
  withdrawals: SwayWithdrawal[];
}

export interface SwayWallet {
  balance: number;
  giftTokens?: number;
  earnedTokens: number;
  earnedUsd: number;
  availableTokens?: number;
  availableUsd?: number;
  heldTokens?: number;
  heldUsd?: number;
  minPayoutTokens?: number;
  minPayoutUsd: number;
  holdDays?: number;
  canRequestPayout: boolean;
  isCutoffToday?: boolean;
  currentCutoffLabel?: string;
  nextCutoffDate?: string;
  nextCutoffLabel?: string;
  nextCutoffs?: { iso: string; label: string }[];
  payoutEta?: string;
  fanClubPrice?: number;
  fanClubEnabled?: boolean;
  fanClubDays?: number;
  payoutMethod?: string;
  payoutAccount?: string;
  creatorUsdPerToken?: number;
  userUsdPerToken?: number;
  usdCopRate?: number;
  verifiedApp?: boolean;
  welcomeNotice?: boolean;
  packs?: SwayTokenPack[];
  rechargeLimits?: {
    dailyTokens: number;
    weeklyTokens: number;
    dailyLimit: number;
    weeklyLimit: number;
    dailyRemaining: number;
    weeklyRemaining: number;
  };
  transactions?: { id: number; kind: string; tokens: number; usdAmount: number; peerId?: number | null; note: string; createdAt: string }[];
  payouts?: { id: number; tokens: number; usdAmount: number; status: string; createdAt: string }[];
  withdrawals?: SwayWithdrawal[];
  membershipActive?: boolean;
  membershipUntil?: string;
  membershipPlan?: '' | 'monthly' | 'semester';
  paymentGateway?: SwayPaymentGatewayInfo;
}

export interface SwayFollowedPerson {
  id: number;
  alias: string;
  photo: string;
  city: string;
  profileKind: SwayProfileKind;
  modelType: SwayModelType | null;
  featured: boolean;
  online: boolean;
  verifiedApp: boolean;
  followedAt: string;
}

export interface SwayPostMedia {
  url: string;
  kind: 'image' | 'video';
}

export interface SwayStats {
  followers: { id: number; alias: string; photo: string; at: string }[];
  fans: { id: number; alias: string; photo: string; expiresAt: string }[];
  posts: {
    id: number;
    body: string;
    at: string;
    visibility: string;
    mediaUrl: string;
    likes: number;
    likers: string[];
    comments: number;
    replies: number;
    commentList: { id: number; alias: string; body: string; mine: boolean }[];
    unlocks: number;
    unlockTokens: number;
  }[];
  totals: { followers: number; fans: number; posts: number; likes: number; comments: number; messages: number; messagePeople: number; unreadMessages: number };
  income: { earnedTokens: number; earnedUsd: number; byKind: { kind: string; tokens: number }[] };
}

/** «Mis compras»: contenido desbloqueado, permanente aunque la creadora borre el post. */
export interface SwayPurchase {
  id: number;
  postId: number;
  body: string;
  media: { url: string; kind: 'image' | 'video' }[];
  tokens: number;
  purchasedAt: string;
  creator: { id: number; alias: string; photo: string; active: boolean };
}

export interface SwayFanClubEntry {
  id: number;
  alias: string;
  photo: string;
  expiresAt: string;
}

export interface SwayComment {
  id: number;
  body: string;
  alias: string;
  authorId?: number;
  /** Commenter whose thread an author reply belongs to. */
  replyTo?: number | null;
  replyAlias?: string;
  mine?: boolean;
  fromAuthor?: boolean;
  /** Badge del autor del comentario (null si es modelo). */
  badge?: SwayMemberBadge | null;
  /** Comentario de un Caballero: se muestra destacado. */
  featured?: boolean;
}

export type SwayMemberBadge = 'fantasma' | 'registrado' | 'caballero' | 'oro' | 'platino' | 'diamante';

/** Post educativo (solo creadoras): link externo (url) y/o contenido interno (body). */
export interface SwayEducationPost {
  id: number;
  area: 'seguridad' | 'marketing' | 'finanzas' | 'bienestar';
  title: string;
  summary: string;
  url: string;
  body: string;
  at: string;
}

export interface SwayMembershipPlan {
  plan: 'monthly' | 'semester';
  label: string;
  priceCop: number;
  days: number;
  giftTokens: number;
}

export interface SwayMembership {
  active: boolean;
  until: string;
  plan?: '' | 'monthly' | 'semester';
  priceCop: number;
  days: number;
  giftTokens?: number;
  firstMembershipGiftNotice?: boolean;
  firstMembershipGift?: boolean;
  plans?: SwayMembershipPlan[];
  badge: SwayMemberBadge | null;
  tokenBalance: number;
  message?: string;
  history: { id: number; priceCop: number; days: number; startsAt: string; expiresAt: string; source: string; at: string; plan?: string }[];
}

export interface SwayPost {
  id: number;
  body: string;
  /** Leyenda corta de galería (mismo texto que body; vacío si el post está bloqueado). */
  caption?: string;
  at: string;
  author: {
    id: number;
    alias: string;
    photo: string;
    city?: string;
    affinity: number | null;
    verifiedApp?: boolean;
    verifiedUsers?: boolean;
    communityCount?: number;
    following?: boolean;
    fanClubPrice?: number;
    nickTone?: 'plain' | 'tokens' | 'member';
  };
  /** True when the viewer is the post author. */
  own?: boolean;
  pinned?: boolean;
  /** Author-only; null for everyone else. */
  likes: number | null;
  /** Author-only; null for everyone else. */
  dislikes: number | null;
  mine: 'like' | 'dislike' | null;
  /** True when the viewer saved this post. */
  saved?: boolean;
  /** Semi-private: the author gets every thread; others only their lines plus the author's replies to them. */
  comments: SwayComment[];
  /** Público: comenta cualquiera. Privado / Solo Fans / Exclusivo: solo fans activos. */
  canComment?: boolean;
  /** Why the viewer can't comment: 'ghost' (no registered account) or 'fans' (fans-only post). */
  commentLock?: '' | 'ghost' | 'membership' | 'fans';
  commentRule?: 'todos' | 'fans';
  media?: SwayPostMedia[];
  mediaUrl?: string;
  mediaKind?: '' | 'image' | 'video';
  /** Fondo borroso de la tarjeta bloqueada. El fantasma solo recibe la foto pública del perfil. */
  previewUrl?: string;
  visibility?: 'public' | 'private' | 'fans' | 'exclusive';
  locked?: boolean;
  priceTokens?: number;
  /** Precio de lista antes del descuento de membresía. */
  listPriceTokens?: number;
  /** True when two photos are grouped as one gallery album. */
  album?: boolean;
}

export interface SwayEvent {
  id: number;
  title: string;
  day: string;
  city: string;
  audience: string;
  spots: number;
  host: string;
  hostRole: string;
  hostId?: number;
  hostPhoto?: string;
  visibility?: 'public' | 'private';
  media?: SwayPostMedia[];
  mediaUrl?: string;
  mediaKind?: '' | 'image' | 'video';
  /** Optional short blurb; empty when not set. */
  description?: string;
  /** Optional digits-only WhatsApp; empty when not set. */
  whatsapp?: string;
  asks: number;
  asked: boolean;
  remaining?: number;
  full?: boolean;
  closed?: boolean;
  askStatus?: 'open' | 'asked' | 'waitlist' | 'full' | 'ok' | 'closed';
  mine: boolean;
  /** Host-only: people who asked for info */
  interested?: { id: number; alias: string; photo: string }[];
}

export interface SwayInboxThread {
  id: number;
  alias: string;
  photo: string;
  preview: string;
  at: string;
  unread: boolean;
  muted?: boolean;
  online?: boolean;
  affinity: number | null;
  unreadCount?: number;
  pinned?: boolean;
  lastFromMe?: boolean;
  lastDelivery?: SwayDelivery;
  /** Hubo «Pedir información» en este hilo. */
  infoRequest?: boolean;
  peerGhost?: boolean;
  peerKind?: SwayProfileKind;
  peerBoosted?: boolean;
}

export interface SwayBoostedCompanion {
  id: number;
  alias: string;
  photo: string;
  city: string;
  online: boolean;
  boostHoursLeft: number;
}

export type SwayNoticeCategory = 'likes' | 'comments' | 'followers' | 'fans' | 'money' | 'verification' | 'info' | 'system' | 'message';

export interface SwayNotice {
  id: string;
  kind: string;
  category: SwayNoticeCategory;
  fromId?: number;
  alias: string;
  photo: string;
  /** Parte en negrita: «Ana» o «Ana y 3 más». */
  lead: string;
  text: string;
  detail: string;
  at: string;
  affinity: number | null;
  actors: { id: number; alias: string; photo: string }[];
  count: number;
  target: { type: 'post' | 'profile' | 'chat' | 'verify'; id?: number } | null;
  action: '' | 'connect' | 'write';
  read: boolean;
}

export interface SwayEmailVerificationInfo {
  required: boolean;
  email: string;
  sent: boolean;
  maxResends: number;
  resendsLeft: number;
  /** Solo desarrollo, cuando el correo aún no está configurado. Ausente en producción. */
  devCode?: string;
}

export interface SwaySession {
  token: string;
  profile: SwayPerson;
  canSuper: boolean;
  emailVerification?: SwayEmailVerificationInfo;
}

export type SwayDelivery = 'sent' | 'delivered' | 'seen';

export type SwayMediaAcceptance = '' | 'pending' | 'accepted' | 'rejected';

export interface SwayMessageMedia {
  url: string;
  kind: 'image' | 'video';
  status?: 'pending' | 'accepted' | 'rejected';
  blurred?: boolean;
}

export interface SwayMessage {
  id: number;
  senderId: number;
  body: string;
  at: string;
  media: SwayMessageMedia[];
  delivery: SwayDelivery;
  mediaAcceptance: SwayMediaAcceptance;
  deliveryLabel?: string;
}

const KEY = 'sway_token';

export function loadToken() {
  return sessionStorage.getItem(KEY) || '';
}

export function saveToken(token: string) {
  if (token) sessionStorage.setItem(KEY, token);
  else sessionStorage.removeItem(KEY);
}

/** Varias pantallas piden lo mismo a la vez; una sola consulta evita que el servidor se quede esperando. */
function shareInflight<T>(slot: { current: Promise<T> | null }, start: () => Promise<T>): Promise<T> {
  if (slot.current) return slot.current;
  const pending = start().finally(() => {
    if (slot.current === pending) slot.current = null;
  });
  slot.current = pending;
  return pending;
}

const noticesInflight: { current: Promise<{
  notices: SwayNotice[];
  unread: number;
  counts?: { all: number; interactions: number; messages: number };
  mutedCount?: number;
}> | null } = { current: null };

const inboxInflight: { current: Promise<{ threads: SwayInboxThread[]; boosted?: SwayBoostedCompanion[]; ghost?: boolean }> | null } = { current: null };

async function call<T>(path: string, options: RequestInit = {}, mode?: 'user' | 'super'): Promise<T> {
  const headers = new Headers(options.headers);
  const token = loadToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (options.body) headers.set('Content-Type', 'application/json');
  if (mode === 'super') headers.set('X-Sway-Mode', 'super');
  const response = await fetch(path, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (response.status === 401 && token && path !== '/api/sway/login') {
    // The session no longer exists on the server (e.g. a redeploy reset the database): back to the cover to sign in again.
    saveToken('');
    window.location.reload();
  }
  if (!response.ok) {
    if (data.field === 'ghost' && typeof window !== 'undefined') {
      const paid = String(data.error || '').includes('propinas');
      window.dispatchEvent(new CustomEvent('sway:need-account', { detail: { kind: paid ? 'paid' : 'account' } }));
    }
    const error = new Error(data.error || 'No se pudo completar.') as Error & { field?: string };
    error.field = data.field;
    throw error;
  }
  return data as T;
}

export const swayApi = {
  login: (email: string, password: string) =>
    call<SwaySession>('/api/sway/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  recover: (body: { email: string; nick: string }) =>
    call<{ ok: boolean; sent?: boolean }>('/api/sway/recover', { method: 'POST', body: JSON.stringify(body) }),
  recoverConfirm: (body: { email: string; code: string; password: string }) =>
    call<{ ok: boolean }>('/api/sway/recover/confirm', { method: 'POST', body: JSON.stringify(body) }),
  checkNick: (nick: string) =>
    call<{ available: boolean; reason?: string; message?: string }>(`/api/sway/nick?q=${encodeURIComponent(nick)}`),
  checkEmail: (email: string) =>
    call<{ available: boolean; reason?: string; message?: string }>(`/api/sway/email?q=${encodeURIComponent(email)}`),
  signup: (body: Record<string, unknown>) =>
    call<SwaySession>('/api/sway/signup', { method: 'POST', body: JSON.stringify(body) }),
  verifyEmail: (code: string) =>
    call<{ ok: boolean; profile: SwayPerson }>('/api/sway/email/verify', {
      method: 'POST',
      body: JSON.stringify({ code }),
    }),
  resendEmailCode: () =>
    call<{ ok: boolean; sent?: boolean; resendsUsed: number; resendsLeft: number; maxResends?: number; devCode?: string }>(
      '/api/sway/email/resend',
      { method: 'POST', body: JSON.stringify({}) },
    ),
  setProfileType: (profileType: Exclude<SwayProfileType, ''>) =>
    call<{ profile: SwayPerson }>('/api/sway/profile-type', { method: 'POST', body: JSON.stringify({ profileType }) }),
  saveTaste: (body: Record<string, unknown>) =>
    call<{ profile: SwayPerson }>('/api/sway/taste', { method: 'POST', body: JSON.stringify(body) }),
  quiz: () =>
    call<{
      block: number;
      blockLabel: string;
      profileType: string;
      questions: { index: number; id: string; prompt: string; options: string[] }[];
      answers: Record<string, { optionIndex: number; optionLabel: string }>;
      done: boolean;
    }>('/api/sway/quiz'),
  answerQuiz: (qIndex: number, optionIndex: number) =>
    call<{ ok: boolean; saved: number; done: boolean; profile: SwayPerson }>('/api/sway/quiz/answer', {
      method: 'POST',
      body: JSON.stringify({ qIndex, optionIndex }),
    }),
  me: () => call<{ profile: SwayPerson; canSuper: boolean }>('/api/sway/me'),
  account: () =>
    call<{ email: string; alias: string; city: string; department: string; profile: SwayPerson }>('/api/sway/account'),
  updateNick: (nick: string) =>
    call<{ profile: SwayPerson }>('/api/sway/account/nick', { method: 'POST', body: JSON.stringify({ nick }) }),
  updateEmail: (email: string, password: string) =>
    call<{ email: string; profile: SwayPerson }>('/api/sway/account/email', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  updateCity: (city: string, department: string) =>
    call<{ profile: SwayPerson }>('/api/sway/account/city', {
      method: 'POST',
      body: JSON.stringify({ city, department }),
    }),
  updatePassword: (currentPassword: string, newPassword: string) =>
    call<{ ok: boolean; token?: string }>('/api/sway/account/password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),
  adaptive: (body: { picks: string[]; follow?: string; women?: string }) =>
    call<{ profile: SwayPerson }>('/api/sway/adaptive', { method: 'POST', body: JSON.stringify(body) }),
  saveBio: (bio: string) =>
    call<{ profile: SwayPerson }>('/api/sway/bio', { method: 'POST', body: JSON.stringify({ bio }) }),
  savePhoto: (photo: string) =>
    call<{ profile: SwayPerson }>('/api/sway/photo', { method: 'POST', body: JSON.stringify({ photo }) }),
  saveListing: (body: { modelType?: SwayModelType; services?: string[]; servicesExtra?: string[]; soloConversar?: boolean; places?: ServicePlace[]; servesAudiences?: ServiceAudience[]; languages?: ModelLanguage[]; attributes?: ModelAttributes; featuredAttrs?: AttributeKey[]; schedule?: ModelSchedule; rateMin?: number; rateMax?: number; rateOnRequest?: boolean; whatsapp?: string; autoReply?: string; noviaPorUnDia?: boolean; noviaPrice?: number; noviaDescription?: string; sector?: string }) =>
    call<{ profile: SwayPerson }>('/api/sway/listing', { method: 'POST', body: JSON.stringify(body) }),
  stats: () => call<SwayStats>('/api/sway/stats'),
  setStatus: (body: { online?: boolean; available?: boolean }) =>
    call<{ profile: SwayPerson }>('/api/sway/status', { method: 'POST', body: JSON.stringify(body) }),
  whatsappStart: (number: string) =>
    call<{ ok: boolean; mode?: 'otp_sent' | 'manual_review' | 'dev_code'; message?: string; number: string; expiresAt: string; devCode?: string; profile: SwayPerson }>('/api/sway/whatsapp/start', { method: 'POST', body: JSON.stringify({ number }) }),
  whatsappConfirm: (code: string) =>
    call<{ ok: boolean; profile: SwayPerson }>('/api/sway/whatsapp/confirm', { method: 'POST', body: JSON.stringify({ code }) }),
  whatsappQueue: () =>
    call<{
      pending: { id: number; alias: string; city: string; photo: string; whatsapp: string; visibility: string }[];
      provider: string;
    }>('/api/sway/whatsapp/queue', {}, 'super'),
  reviewWhatsapp: (id: number, decision: 'approve' | 'reject') =>
    call<{ ok: boolean; decision: string; profile: SwayPerson }>(`/api/sway/whatsapp/review/${id}`, {
      method: 'POST',
      body: JSON.stringify({ decision }),
    }, 'super'),
  whatsappSettings: (body: { visibility?: 'publico' | 'registrados' | 'desactivado'; remove?: boolean }) =>
    call<{ profile: SwayPerson }>('/api/sway/whatsapp/settings', { method: 'POST', body: JSON.stringify(body) }),
  /** video: data URL; '' removes it. */
  saveIntroVideo: (video: string) =>
    call<{ profile: SwayPerson }>('/api/sway/intro-video', { method: 'POST', body: JSON.stringify({ video }) }),
  /** Sector / zona of a model in the 4 big cities. Empty clears it. */
  saveSector: (sector: string) =>
    call<{ profile: SwayPerson }>('/api/sway/sector', { method: 'POST', body: JSON.stringify({ sector }) }),
  purchases: () => call<{ purchases: SwayPurchase[]; fanClubs?: SwayFanClubEntry[] }>('/api/sway/purchases'),
  myFanClubs: () => call<{ fanClubs: SwayFanClubEntry[] }>('/api/sway/my-fan-clubs'),
  infoRequest: (id: number) =>
    call<{ ok: boolean; already: boolean; reply: string }>(`/api/sway/info-request/${id}`, { method: 'POST', body: '{}' }),
  guest: (body?: { wantTypes?: string[] }) => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 20000);
    return call<{ token: string; profile: SwayPerson; canSuper: boolean }>('/api/sway/guest', {
      method: 'POST',
      body: JSON.stringify(body || {}),
      signal: controller.signal,
    }).finally(() => window.clearTimeout(timer));
  },
  chooseAccess: (as: 'creador' | 'usuario' | 'super', level?: 'fantasma' | 'registrado' | 'caballero') =>
    call<{ profile: SwayPerson; mode: 'user' | 'super'; access: string }>('/api/sway/access', { method: 'POST', body: JSON.stringify({ as, level }) }),
  setPlan: (mode: '' | 'hoy' | 'semana') =>
    call<{ profile: SwayPerson }>('/api/sway/plan', { method: 'POST', body: JSON.stringify({ mode }) }),
  requestVerify: (body: { selfie: string; document: string }) =>
    call<{ ok: boolean; status: string; requestId?: number; profile: SwayPerson }>('/api/sway/verify/request', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  verifyStatus: () =>
    call<{
      verifiedApp: boolean;
      status: string;
      note: string;
      submittedAt?: string;
      reviewedAt?: string;
      request: { id: number; status: string; note: string; at: string; reviewedAt: string } | null;
      profile: SwayPerson;
    }>('/api/sway/verify/status'),
  verifyDocs: () => call<{ selfie: string; document: string }>('/api/sway/verify/docs'),
  verifyRequestDocs: (id: number, asSuper = false) =>
    call<{ selfie: string; document: string }>(`/api/sway/verify/docs/${id}`, {}, asSuper ? 'super' : undefined),
  knowPerson: (id: number, affirm: boolean) =>
    call<{ ok: boolean; clause: string; profile: SwayPerson }>(`/api/sway/verify/know/${id}`, {
      method: 'POST',
      body: JSON.stringify({ affirm }),
    }),
  unknowPerson: (id: number) =>
    call<{ ok: boolean; profile: SwayPerson }>(`/api/sway/verify/know/${id}`, { method: 'DELETE' }),
  reviewVerify: (id: number, decision: 'approved' | 'rejected', note?: string) =>
    call<{ ok: boolean; status: string; note?: string; profile: SwayPerson }>(`/api/sway/verify/review/${id}`, {
      method: 'POST',
      body: JSON.stringify({ decision, note }),
    }, 'super'),
  verifyQueue: (status: 'pending' | 'approved' | 'rejected' | 'all' = 'pending') =>
    call<{
      requests: {
        id: number;
        userId: number;
        status: string;
        note: string;
        at: string;
        reviewedAt?: string;
        photo: string;
        selfie?: string;
        documentPhoto?: string;
        alias: string;
        profilePhoto: string;
        city?: string;
        modelType?: SwayModelType;
      }[];
      counts: { pending: number; approved: number; rejected: number };
    }>(`/api/sway/verify/queue?status=${encodeURIComponent(status)}`, {}, 'super'),
  rascaApply: (body: { photos: string[]; video: string; safetyAccepted: boolean; answers: number[]; description: string; price?: number }) =>
    call<{ ok: boolean; status: string; profile: SwayPerson }>('/api/sway/rasca/apply', { method: 'POST', body: JSON.stringify(body) }),
  rascaOffer: (body: { description: string; price?: number }) =>
    call<{ ok: boolean; profile: SwayPerson }>('/api/sway/rasca/offer', { method: 'POST', body: JSON.stringify(body) }),
  rascaQueue: () =>
    call<{
      requests: {
        id: number;
        alias: string;
        profilePhoto: string;
        description: string;
        price: number;
        photos: string[];
        video: string;
        appliedAt: string;
      }[];
    }>('/api/sway/rasca/queue', {}, 'super'),
  rascaReview: (id: number, decision: 'approved' | 'rejected', note?: string) =>
    call<{ ok: boolean; status: string; profile: SwayPerson }>(`/api/sway/rasca/review/${id}`, {
      method: 'POST',
      body: JSON.stringify({ decision, note }),
    }, 'super'),
  savePrefs: (body: {
    seekGenders: SwaySeekGender[];
    visibleTo?: SwaySeekGender[];
    seekAgeMin: number;
    seekAgeMax: number;
  }) =>
    call<{ profile: SwayPerson }>('/api/sway/prefs', { method: 'POST', body: JSON.stringify(body) }),
  people: (query: { city?: string; role?: string; sector?: string; verified?: boolean; style?: string; band?: string; usePrefs?: boolean; kind?: SwayProfileKind | 'all'; services?: string[]; soloConversar?: boolean; lugar?: string[]; audiencias?: ServiceAudience[]; idiomas?: ModelLanguage[]; attrs?: Partial<Record<AttributeKey, string[]>>; ageMin?: number; ageMax?: number; explore?: boolean; tipo?: SwayModelType | ''; tipos?: SwayModelType[]; unico?: 'rasca' | 'solo' | 'novia' | 'abrazos' }, mode?: 'user' | 'super', signal?: AbortSignal) => {
    const params = new URLSearchParams();
    if (query.city) params.set('city', query.city);
    if (query.role) params.set('role', query.role);
    if (query.sector) params.set('sector', query.sector);
    if (query.style) params.set('style', query.style);
    if (query.band) params.set('band', query.band);
    if (query.verified) params.set('verified', '1');
    if (query.usePrefs === false) params.set('prefs', '0');
    else params.set('prefs', '1');
    if (query.kind) params.set('kind', query.kind);
    if (query.services?.length) params.set('services', query.services.join(','));
    if (query.soloConversar) params.set('soloConversar', '1');
    if (query.ageMin) params.set('ageMin', String(query.ageMin));
    if (query.ageMax) params.set('ageMax', String(query.ageMax));
    if (query.explore) params.set('explore', '1');
    if (query.unico) params.set('unico', query.unico);
    if (query.tipos?.length) params.set('tipo', query.tipos.join(','));
    else if (query.tipo) params.set('tipo', query.tipo);
    if (query.lugar?.length) params.set('lugar', query.lugar.join(','));
    if (query.audiencias?.length) params.set('audiencia', query.audiencias.join(','));
    if (query.idiomas?.length) params.set('idiomas', query.idiomas.join(','));
    for (const [key, ids] of Object.entries(query.attrs || {})) {
      if (ids?.length) params.set(key, ids.join(','));
    }
    return call<{ people: SwayPerson[] }>(`/api/sway/people?${params}`, { signal }, mode);
  },
  profile: (id: number, asUser = false) => call<{ profile: SwayPerson; posts: SwayPost[]; liked: SwayPost[]; saved: SwayPost[]; chatOpen: boolean; viewer?: SwayPerson }>(`/api/sway/profiles/${id}${asUser ? '?asUser=1' : ''}`),
  profileEvents: (id: number) =>
    call<{ events: SwayEvent[]; mine: boolean }>(`/api/sway/profiles/${id}/events`),
  updateEvent: (
    id: number,
    body: {
      title?: string;
      day?: string;
      description?: string;
      audience?: string;
      spots?: number;
      visibility?: 'public' | 'private';
    }
  ) => call<{ ok: boolean; event: SwayEvent }>(`/api/sway/events/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  saveProfile: (id: number, body: Record<string, unknown>) =>
    call<{ profile: SwayPerson }>(`/api/sway/profiles/${id}`, { method: 'PATCH', body: JSON.stringify(body) }, 'super'),
  connect: (id: number) => call<{ profile: SwayPerson }>(`/api/sway/connect/${id}`, { method: 'POST' }),
  acceptConnect: (id: number) => call<{ profile: SwayPerson; ok: boolean }>(`/api/sway/connect/${id}/accept`, { method: 'POST' }),
  rejectConnect: (id: number) => call<{ profile: SwayPerson | null; ok: boolean }>(`/api/sway/connect/${id}/reject`, { method: 'POST' }),
  disconnect: (id: number) => call<{ profile: SwayPerson | null; ok: boolean }>(`/api/sway/connect/${id}`, { method: 'DELETE' }),
  feed: (tab: string, mode?: 'user' | 'super') => call<{ posts?: SwayPost[]; events?: SwayEvent[]; canHost?: boolean }>(`/api/sway/feed?tab=${tab}`, {}, mode),
  createEvent: (
    body: {
      title: string;
      day: string;
      audience: string;
      description?: string;
      spots?: number;
      visibility?: 'public' | 'private';
      media?: SwayPostMedia[];
      whatsapp?: string;
    },
    mode?: 'user' | 'super'
  ) => call('/api/sway/events', { method: 'POST', body: JSON.stringify(body) }, mode),
  closeEvent: (id: number, closed = true, mode?: 'user' | 'super') =>
    call<{ ok: boolean; event: SwayEvent }>(
      `/api/sway/events/${id}/close`,
      { method: 'POST', body: JSON.stringify({ closed }) },
      mode
    ),
  askEvent: (id: number) =>
    call<{ ok: boolean; status: string; remaining: number; spots: number; asks: number; message: string }>(
      `/api/sway/events/${id}/ask`,
      { method: 'POST' }
    ),
  inbox: () => shareInflight(inboxInflight, () => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 20000);
    return call<{ threads: SwayInboxThread[]; boosted?: SwayBoostedCompanion[]; ghost?: boolean }>('/api/sway/inbox', { signal: controller.signal })
      .finally(() => window.clearTimeout(timer));
  }),
  boostProfile: () =>
    call<{ ok: boolean; boostUntil: string; cost: number; wallet: SwayWallet; profile: SwayPerson }>('/api/sway/boost', {
      method: 'POST',
      body: '{}',
    }),
  post: (body: {
    body?: string;
    caption?: string;
    media?: SwayPostMedia[];
    mediaUrl?: string;
    mediaKind?: '' | 'image' | 'video';
    visibility?: 'public' | 'private' | 'fans' | 'exclusive';
    priceTokens?: number;
    album?: boolean;
  }) => call<{ post: SwayPost }>('/api/sway/posts', { method: 'POST', body: JSON.stringify(body) }),
  unlockPost: (postId: number) =>
    call<{ ok: boolean; post: SwayPost; wallet: SwayWallet }>(`/api/sway/posts/${postId}/unlock`, { method: 'POST' }),
  myFans: () =>
    call<{ count: number; fans: { id: number; alias: string; photo: string; expiresAt: string }[] }>('/api/sway/my-fans'),
  wallet: () => call<SwayWallet>('/api/sway/wallet'),
  ackWelcomeNotice: () => call<{ ok: boolean }>('/api/sway/tokens/welcome-seen', { method: 'POST', body: JSON.stringify({}) }),
  membership: () => call<SwayMembership>('/api/sway/membership'),
  ackFirstMembershipGift: () => call<{ ok: boolean }>('/api/sway/membership/gift-seen', { method: 'POST', body: JSON.stringify({}) }),
  education: () => call<{ posts: SwayEducationPost[] }>('/api/sway/education'),
  addEducation: (body: { area: SwayEducationPost['area']; title: string; summary: string; url: string; body: string }) =>
    call<{ post: SwayEducationPost }>('/api/sway/education', { method: 'POST', body: JSON.stringify(body) }, 'super'),
  removeEducation: (id: number) =>
    call<{ ok: boolean }>(`/api/sway/education/${id}`, { method: 'DELETE' }, 'super'),
  buyMembership: (plan: 'monthly' | 'semester' = 'semester', payCurrency?: SwayUsdtCurrency) =>
    call<
      SwayMembership & {
        ok: boolean;
        pending?: boolean;
        status?: string;
        paymentId?: number;
        provider?: string;
        paymentRef?: string;
        payAddress?: string;
        payAmount?: number;
        payCurrency?: string;
        networkLabel?: string;
        expiresAt?: string;
        qrUri?: string;
        billingDescriptor?: string;
      }
    >('/api/sway/membership/buy', {
      method: 'POST',
      body: JSON.stringify(payCurrency ? { plan, payCurrency } : { plan }),
    }),
  buyTokens: (input: string | { packId?: string; tokens?: number; payCurrency?: SwayUsdtCurrency; method?: 'usdt' | 'gateway' | 'breb' }) =>
    call<{
      ok: boolean;
      pending?: boolean;
      status?: string;
      paymentId?: number;
      provider?: string;
      paymentRef?: string;
      payAddress?: string;
      payAmount?: number;
      payCurrency?: string;
      networkLabel?: string;
      expiresAt?: string;
      qrUri?: string;
      checkoutUrl?: string;
      amountCop?: number;
      brebKey?: string;
      billingDescriptor?: string;
      message?: string;
      pack: SwayTokenPack;
      wallet?: SwayWallet;
      membershipActive?: boolean;
      membershipUntil?: string;
      membershipPlan?: '' | 'monthly' | 'semester';
      membershipNote?: string;
    }>('/api/sway/tokens/buy', {
      method: 'POST',
      body: JSON.stringify(typeof input === 'string' ? { packId: input } : input),
    }),
  reportBreB: (paymentId: number, note: string) =>
    call<{ ok: boolean; paymentId: number; reported: boolean }>(`/api/sway/payments/${paymentId}/report-breb`, {
      method: 'POST',
      body: JSON.stringify({ note }),
    }),
  adminBreBQueue: () =>
    call<{ payments: { id: number; userId: number; alias: string; tokens: number; amountUsd: number; amountCop: number; reference: string; note: string; reportedAt: string; status: string }[] }>('/api/sway/admin/breb', {}, 'super'),
  adminApproveBreB: (paymentId: number) =>
    call<{ ok: boolean; paymentId: number }>(`/api/sway/admin/breb/${paymentId}/approve`, { method: 'POST', body: JSON.stringify({}) }, 'super'),
  paymentStatus: (paymentId: number) =>
    call<SwayPaymentStatusResponse>(`/api/sway/payments/${paymentId}/status`),
  subscribeFan: (creatorId: number) =>
    call<{ ok: boolean; expiresAt: string; wallet: SwayWallet; profile: SwayPerson }>(`/api/sway/fan/${creatorId}/subscribe`, {
      method: 'POST',
    }),
  requestPayout: () =>
    call<{ ok: boolean; wallet: SwayWallet }>('/api/sway/payout/request', { method: 'POST' }),
  requestWithdrawal: (body?: { tokens?: number; method?: string; account?: string }) =>
    call<{ ok: boolean; withdrawal: SwayWithdrawal; wallet: SwayWallet; message?: string }>('/api/sway/withdrawals', {
      method: 'POST',
      body: JSON.stringify(body || {}),
    }),
  tokensHistory: () =>
    call<{ history: SwayTokenLedgerEntry[] }>('/api/sway/tokens/history'),
  adminTokensReport: () =>
    call<SwayAdminTokensReport>('/api/sway/admin/tokens-report', {}, 'super'),
  adminPayments: (status?: string, limit = 100) => {
    const qs = new URLSearchParams();
    if (status) qs.set('status', status);
    if (limit) qs.set('limit', String(limit));
    return call<{
      summary: {
        totalCount: number;
        confirmedCount: number;
        failedCount: number;
        pendingCount: number;
        totalUsd: number;
        totalCop: number;
        totalTokensDelivered: number;
      };
      payments: Array<{
        id: number;
        userId: number;
        userAlias: string;
        profileKind: string;
        kind: string;
        plan: string;
        tokensAmount: number;
        amountUsd: number;
        amountCop: number;
        provider: string;
        providerRef: string;
        status: string;
        fulfilledAt: string;
        ledgerId: number | null;
        createdAt: string;
        confirmedAt: string;
      }>;
    }>(`/api/sway/admin/payments?${qs.toString()}`, {}, 'super');
  },
  adminLedger: (kind?: string, limit = 120) => {
    const qs = new URLSearchParams();
    if (kind) qs.set('kind', kind);
    if (limit) qs.set('limit', String(limit));
    return call<{ entries: Array<SwayTokenLedgerEntry & { fromUserId: number | null; fromAlias: string | null; toUserId: number | null; toAlias: string | null }> }>(
      `/api/sway/admin/ledger?${qs.toString()}`,
      {},
      'super'
    );
  },
  adminReviewWithdrawal: (id: number, status: 'approved' | 'paid' | 'rejected', note?: string) =>
    call<{ ok: boolean; withdrawal: SwayWithdrawal }>(`/api/sway/admin/withdrawals/${id}`, {
      method: 'POST',
      body: JSON.stringify({ status, note: note || '' }),
    }, 'super'),
  savePayoutSettings: (method: string, account: string) =>
    call<{ ok: boolean; payoutMethod: string; payoutAccount: string }>('/api/sway/payout/settings', {
      method: 'POST',
      body: JSON.stringify({ method, account }),
    }),
  securityBlocked: () =>
    call<{ blocked: { id: number; alias: string; photo: string; createdAt: string }[] }>('/api/sway/security/blocked'),
  unblockUser: (id: number) =>
    call<{ ok: boolean; id: number }>(`/api/sway/security/unblock/${id}`, { method: 'POST' }),
  logoutAllDevices: () =>
    call<{ ok: boolean; token: string }>('/api/sway/security/logout-all', { method: 'POST' }),
  securityActivity: () =>
    call<{ activity: { id: number; event: string; label: string; createdAt: string }[] }>('/api/sway/security/activity'),
  updateFanPrice: (price: number, bio?: string) =>
    call<{ ok: boolean; fanClubPrice: number; fanClubBio?: string; profile: SwayPerson }>('/api/sway/account/fan-price', {
      method: 'POST',
      body: JSON.stringify({ price, ...(bio !== undefined ? { bio } : {}) }),
    }),
  tipTokens: (id: number, tokens: number, message?: string) =>
    call<{ ok: boolean; tokens: number; wallet: SwayWallet }>(`/api/sway/tokens/tip/${id}`, {
      method: 'POST',
      body: JSON.stringify({ tokens, message: message || '' }),
    }),
  updateFanClub: (enabled: boolean) =>
    call<{ ok: boolean; fanClubEnabled: boolean; profile: SwayPerson }>('/api/sway/account/fan-club', {
      method: 'POST',
      body: JSON.stringify({ enabled }),
    }),
  updateContentSale: (enabled: boolean) =>
    call<{ ok: boolean; contentSaleEnabled: boolean; profile: SwayPerson }>('/api/sway/account/content-sale', {
      method: 'POST',
      body: JSON.stringify({ enabled }),
    }),
  updateTips: (enabled: boolean) =>
    call<{ ok: boolean; tipsEnabled: boolean; profile: SwayPerson }>('/api/sway/account/tips', {
      method: 'POST',
      body: JSON.stringify({ enabled }),
    }),
  deletePost: (id: number) =>
    call<{ ok: boolean; id: number }>(`/api/sway/posts/${id}`, { method: 'DELETE' }),
  pinPost: (id: number, pinned?: boolean) =>
    call<{ post: SwayPost }>(`/api/sway/posts/${id}/pin`, {
      method: 'POST',
      body: JSON.stringify(pinned === undefined ? {} : { pinned }),
    }),
  react: (id: number, kind: 'like' | 'dislike') =>
    call<{ post: SwayPost }>(`/api/sway/posts/${id}/react`, { method: 'POST', body: JSON.stringify({ kind }) }),
  saved: () => call<{ posts: SwayPost[] }>('/api/sway/saved'),
  savePreferences: (wantTypes: SwayModelType[], signal?: AbortSignal) =>
    call<{ profile: SwayPerson }>('/api/sway/preferences', { method: 'POST', body: JSON.stringify({ wantTypes }), signal }),
  following: () => call<{ people: SwayFollowedPerson[] }>('/api/sway/following'),
  savePost: (id: number) => call<{ post: SwayPost }>(`/api/sway/posts/${id}/save`, { method: 'POST', body: '{}' }),
  unsavePost: (id: number) => call<{ post: SwayPost }>(`/api/sway/posts/${id}/save`, { method: 'DELETE' }),
  comment: (id: number, body: string, replyTo?: number) =>
    call<{ post: SwayPost }>(`/api/sway/posts/${id}/comments`, { method: 'POST', body: JSON.stringify({ body, replyTo }) }),
  hidePost: (id: number) =>
    call<{ ok: boolean; id: number }>(`/api/sway/posts/${id}/hide`, { method: 'POST', body: '{}' }),
  reportPost: (id: number, reason = 'report') =>
    call<{ ok: boolean; id: number }>(`/api/sway/posts/${id}/report`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
  follow: (id: number) =>
    call<{ ok: boolean; following: boolean; id: number }>(`/api/sway/follow/${id}`, { method: 'POST', body: '{}' }),
  unfollow: (id: number) =>
    call<{ ok: boolean; following: boolean; id: number }>(`/api/sway/follow/${id}`, { method: 'DELETE' }),
  blockUser: (id: number) =>
    call<{ ok: boolean; blocked: boolean; id: number }>(`/api/sway/block/${id}`, { method: 'POST', body: '{}' }),
  reportUser: (id: number, reason = 'user', kind = 'user') =>
    call<{ ok: boolean; id: number }>(`/api/sway/users/${id}/report`, {
      method: 'POST',
      body: JSON.stringify({ reason, kind }),
    }),
  muteChat: (id: number, muted = true) =>
    call<{ ok: boolean; muted: boolean; id: number }>(`/api/sway/chat/${id}/mute`, {
      method: 'POST',
      body: JSON.stringify({ muted }),
    }),
  reportChat: (id: number, reason = 'conversation') =>
    call<{ ok: boolean; id: number }>(`/api/sway/chat/${id}/report`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
  deleteChat: (id: number) =>
    call<{ ok: boolean; deleted: boolean; id: number }>(`/api/sway/chat/${id}`, { method: 'DELETE' }),
  messages: (id: number) =>
    call<{
      messages: SwayMessage[];
      alias: string;
      photo: string;
      online?: boolean;
      spamNotice?: boolean;
      muted?: boolean;
      mutedUntil?: string;
      threadMuted?: boolean;
      pinned?: boolean;
      peerId?: number;
      peerKind?: SwayProfileKind;
      peerGhost?: boolean;
      canReply?: boolean;
      replyBlockedReason?: '' | 'ghost' | 'peer_ghost';
    }>(`/api/sway/messages/${id}`),
  pinChat: (id: number, pinned = true) =>
    call<{ ok: boolean; pinned: boolean; id: number }>(`/api/sway/chat/${id}/pin`, {
      method: 'POST',
      body: JSON.stringify({ pinned }),
    }),
  send: (id: number, body: string, media: SwayMessageMedia[] = []) =>
    call<{ ok: boolean; message: SwayMessage; spamNotice?: boolean; muted?: boolean }>(
      `/api/sway/messages/${id}`,
      { method: 'POST', body: JSON.stringify({ body, media: media.map((item) => ({ url: item.url, kind: item.kind })) }) }
    ),
  markSeen: (id: number, ids?: number[]) =>
    call<{ ok: boolean }>(`/api/sway/messages/${id}/seen`, { method: 'POST', body: JSON.stringify({ ids }) }),
  acceptMedia: (peerId: number, messageId: number) =>
    call<{ ok: boolean; message: SwayMessage }>(`/api/sway/messages/${peerId}/media/${messageId}/accept`, { method: 'POST', body: '{}' }),
  rejectMedia: (peerId: number, messageId: number) =>
    call<{ ok: boolean; message: SwayMessage }>(`/api/sway/messages/${peerId}/media/${messageId}/reject`, { method: 'POST', body: '{}' }),
  notices: () => shareInflight(noticesInflight, () => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 20000);
    return call<{
      notices: SwayNotice[];
      unread: number;
      counts?: { all: number; interactions: number; messages: number };
      mutedCount?: number;
    }>('/api/sway/notices', { signal: controller.signal }).finally(() => window.clearTimeout(timer));
  }),
  readNotices: (ids: string[]) =>
    call<{ ok: boolean }>('/api/sway/notices/read', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    }),
  hideNotice: (id: string) =>
    call<{ ok: boolean; id: string }>('/api/sway/notices/hide', { method: 'POST', body: JSON.stringify({ id }) }),
  noticeMutes: () => call<{ muted: { id: number; alias: string; photo: string }[] }>('/api/sway/notices/mutes'),
  muteNotices: (id: number, muted = true) =>
    call<{ ok: boolean; muted: boolean; id: number }>(`/api/sway/notices/mute/${id}`, {
      method: 'POST',
      body: JSON.stringify({ muted }),
    }),
  strip: () => call<{ people: SwayPerson[] }>('/api/sway/strip')
};
