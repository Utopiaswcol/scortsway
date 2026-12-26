import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { BadgeCheck, BarChart3, Bell, Bookmark, Calculator, Check, CheckCheck, ChevronLeft, ChevronRight, Coins, Crown, Eye, Gift, Globe, Hand, Heart, Images, LocateFixed, Lock, Mail, MapPin, Maximize2, MessagesSquare, Video, MessageCircle, MoreHorizontal, Paperclip, Pencil, Pin, Play, Plus, Search, Settings, ShieldCheck, SlidersHorizontal, Smile, Sparkles, ThumbsDown, ThumbsUp, Trash2, UserCheck, UserPlus, UserRound, Users, X } from 'lucide-react';
import { BottomNav, type MainAppTab, type NavAudience } from './BottomNav';
import { SwayDesktopNav } from './SwayDesktopNav';
import { SwayGateFrame } from './SwayGateFrame';
import { EducationSection } from './EducationSection';
import { Inbox, Notices, SafetyActionSheet, clockTime, dayKey, dayLabel, type SheetItem } from './SwayInbox';
import { SwayCover, SwayMural } from './SwayCover';
import { SwayIntro } from './SwayIntro';
import { SwayIdentity } from './SwayIdentity';
import { SwayPrefs, type SeekGender } from './SwayPrefs';
import { loadToken, saveToken, swayApi, type SwayAdminTokensReport, type SwayComment, type SwayStats, type SwayEvent, type SwayFanClubEntry, type SwayFollowedPerson, type SwayInboxThread, type SwayMessage, type SwayMessageMedia, type SwayModelType, type SwayPendingCryptoPayment, type SwayPerson, type SwayPost, type SwayPostMedia, type SwayProfileType, type SwayPurchase, type SwayTokenLedgerEntry, type SwayUsdtCurrency, type SwayWallet, type SwayWithdrawal, type SwayMemberBadge } from '../sway/client';
import { generateQrSvgPath } from '../sway/qrSvg';
import { BONDS, INTERESTS, LIMITS, PRACTICES, bondLabel, readAffinity, type Taste } from '../sway/affinity';
import { questionsFor } from '../sway/questions';
import { questionsForAdaptive } from '../sway/adaptive';
import { cityName } from '../sway/cityName';
import { NEAR_MARGINS, cityHasSectors, closestSector, haversineKm, marginKm, modelApproxPoint, sectorNamesForCity, type NearMarginId } from '../sway/sectors';
import { formatPlace, searchColombiaPlaces } from '../sway/colombiaPlaces';
import { validateNick } from '../sway/nickRules';
import { validatePassword } from '../sway/passwordRules';
import { LEGAL_DOCUMENTS, getLegalDocument, type LegalDocId } from '../sway/legalDocs';
import { SexosferaHeaderBrand } from './SexosferaBrand';
import { QuitSignupControl } from './QuitSignupControl';
import { BOOST_DURATION_HOURS, CREATOR_USD_PER_TOKEN, DAILY_RECHARGE_LIMIT_TOKENS, DEFAULT_SCHEDULE, EXPLORE_MAIN_SERVICES, EXPLORE_OTHER_SERVICES, INFO_MESSAGE_MAX, INFO_MESSAGE_MIN, MAX_SERVICE_TAGS, MIN_WITHDRAWAL_TOKENS, MIN_WITHDRAWAL_USD, MODEL_LANGUAGES, MODEL_TYPES, MODEL_TYPE_LABELS, ATTRIBUTE_KEYS, ATTRIBUTE_LABELS, PAYOUT_CUTOFF_MESSAGE_LINES, PAYOUT_ETA_LABEL, PAYOUT_HOLD_DAYS, SERVICE_AUDIENCES, SERVICE_AUDIENCE_LABELS, SERVICE_PLACES, SERVICE_PLACE_LABELS, NOVIA_POR_UN_DIA_LABEL, TOKEN_CUSTOM_MAX, TOKEN_CUSTOM_MIN, TOKEN_PACKS, TOKEN_PRICE_USD, USER_USD_PER_TOKEN, WEEKLY_RECHARGE_LIMIT_TOKENS, attributeChipLabel, attributeGender, attributeOptionLabel, attributeOptionsFor, boostCostForCity, boostRemainingLabel, getCurrentCutoffWindow, isSoloConversar, languagesTagLabel, memberSinceLabel, normalizeFeaturedAttrs, noviaOfferReady, noviaPriceLabel, serviceAudiencesLabel, suggestedInfoMessageFor, tokenPriceUsd, type AttributeKey, type ModelAttributes, type ModelLanguage, type ServiceAudience, type ServicePlace, USER_LEVEL_LABELS, MEMBER_BADGE_LABELS, MEMBERSHIP_GIFT_TOKENS, MEMBERSHIP_UNLOCK_DISCOUNT, membershipPlanMeta, nextMemberTier, isMemberTier, memberPrice, GUEST_SIGNUP_MESSAGE, GUEST_PAID_SIGNUP_MESSAGE, WHATSAPP_GUEST_PREFILL, WANT_TYPE_LABELS, WHATSAPP_VISIBILITY_LABELS, mainServicesReady, normalizeExtraServices, parseModelType, parseSchedule, parseUserLevel, rateLabel, scheduleLabel, type MembershipPlan, type ModelSchedule } from '../sway/services';
import { RASCA_LABEL } from '../sway/rasca';
import { LanguagesPicker, ModelAttributesFields, ModelExtraServicesPicker, ModelListingFields, ModelServicesPicker, NoviaPorUnDiaFields, ScheduleFields, ServiceAudiencesPicker, ServicePlacesPicker, SoloConversarToggle, listingFromPerson, listingPayload, type ModelListingValue } from './ModelListingFields';
import { RascaBadge, RascaCreatorEditor, RascaOfferBox, RascaOfferButton, RascaReviewQueue, rascaCreatorHint } from './RascaEspalda';
import { UniqueServicesFab, UniqueServicesFlow } from './UniqueServices';
import { WelcomeBanner, creatorBannerKind } from './WelcomeBanner';
import { BreBAdminPanel } from './BreBAdminPanel';
import { CreatorOnboarding, GhostSeekScreen, GhostWelcomeScreen, RegisteredOnboarding } from './SwayOnboarding';
import { EmailVerificationModal } from './EmailVerificationModal';
import { PanicCalculatorOverlay, PanicIntroModal, hasSeenPanicIntro, loadPanicCode, savePanicCode } from './PanicCalculator';
import { LanguageToggle } from './LanguageToggle';
import { translateLegalDoc, useI18n } from '../sway/i18n';

const GUEST_ACCOUNT_EVENT = 'sway:need-account';

function askGuestAccount(kind: 'account' | 'paid' = 'account') {
  window.dispatchEvent(new CustomEvent(GUEST_ACCOUNT_EVENT, { detail: { kind } }));
}

function nickToneClass(tone?: string) {
  if (tone === 'member') return 'text-[#f0c27a]';
  if (tone === 'tokens') return 'text-[#C17A4A]';
  return '';
}

function personSoloTalk(person: Pick<SwayPerson, 'soloConversar' | 'services'>) {
  return isSoloConversar(person.soloConversar, person.services);
}

/** Tarjeta: sector o «cerca de ti». Nunca kilómetros ni una dirección. */
function placeOnCard(person: Pick<SwayPerson, 'city' | 'sector' | 'nearYou'>) {
  if (person.nearYou) return person.sector ? `${person.sector} · cerca de ti` : 'cerca de ti';
  if (person.sector) return person.sector;
  return person.city || 'Sin ciudad';
}

function placeOnProfile(person: Pick<SwayPerson, 'city' | 'sector'>) {
  if (person.sector) return `${person.city || 'Sin ciudad'} · ${person.sector}`;
  return person.city || 'Sin ciudad';
}

const POST_BODY_MAX = 140;
const POST_LIMIT_HINT = 'Máx. 2 fotos o 1 vídeo · 140 caracteres';
const AFFINITY_HIGH = 70;

type Gate = 'cover' | 'consent' | 'login' | 'identity' | 'who' | 'taste' | 'prefs' | 'choose' | 'kind' | 'app' | 'ghost-welcome' | 'ghost-seek' | 'creator-onboard' | 'user-onboard';
type Mode = 'user' | 'super';
type ProfilePick = Exclude<SwayProfileType, ''>;

const LEGAL_CONSENT_KEY = 'sway_legal_consent_v1';

function hasLegalConsent() {
  try {
    return Boolean(localStorage.getItem(LEGAL_CONSENT_KEY));
  } catch {
    return false;
  }
}

function saveLegalConsent() {
  try {
    localStorage.setItem(LEGAL_CONSENT_KEY, new Date().toISOString());
  } catch {
    /* ignore */
  }
}

/** Same rounding everywhere so explore / perfil / feed never disagree. */
function affinityPct(value: number | null | undefined): number | null {
  if (value == null || Number.isNaN(Number(value))) return null;
  return Math.max(0, Math.min(100, Math.round(Number(value))));
}

function tasteOf(person: Pick<SwayPerson, 'role' | 'seeks' | 'styles' | 'bond' | 'limits' | 'interests'>): Taste {
  return { role: person.role, seeks: person.seeks, styles: person.styles, bond: person.bond, limits: person.limits, interests: person.interests };
}

function hasTaste(profile: SwayPerson) {
  return profile.styles.length > 0 && profile.seeks.length > 0;
}

function routeAfterAuth(profile: SwayPerson, canSuper: boolean): Gate {
  if (!hasLegalConsent()) return 'consent';
  // Cuenta de prueba: elige Creador / Usuario / Super usuario en cada inicio de sesión.
  if (canSuper) return 'choose';
  if (profile.profileKind === 'cliente') return 'app';
  // Acompañante: el registro ya crea el perfil. No se pregunta «Qué quiero ver» ni preferencias de cliente.
  if (profile.profileKind === 'acompanante' && profile.profileType) return 'app';
  if (!profile.profileType) return 'who';
  if (!profile.quizDone && !hasTaste(profile)) return 'taste';
  if (!profile.prefsDone) return 'prefs';
  if (canSuper) return 'choose';
  return 'app';
}

function softVibrate() {
  try {
    navigator.vibrate?.(120);
  } catch {
    /* ignore */
  }
}

/** Igual que la variante `phl:` de index.css. */
const PHONE_LANDSCAPE_QUERY = '(orientation: landscape) and (max-height: 500px) and (max-width: 1023.98px)';

/** Escritorio / tablet horizontal (≥1024px) y teléfono en horizontal: Mensajes en dos paneles. */
function useMedia(query: string) {
  const [matches, setMatches] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const sync = () => setMatches(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, [query]);
  return matches;
}

export const SwayProduct: React.FC = () => {
  const wide = useMedia('(min-width: 1024px)');
  const phoneLandscape = useMedia(PHONE_LANDSCAPE_QUERY);
  const [gate, setGate] = useState<Gate>('cover');
  const [introDone, setIntroDone] = useState(() => {
    try {
      return sessionStorage.getItem('sway_intro_seen') === '1' || Boolean(loadToken());
    } catch {
      return Boolean(loadToken());
    }
  });
  const [guestAsk, setGuestAsk] = useState(false);
  const [guestAskPaid, setGuestAskPaid] = useState(false);
  const [guestFlow, setGuestFlow] = useState(false);
  useEffect(() => {
    const open = (event: Event) => {
      const kind = (event as CustomEvent<{ kind?: string }>).detail?.kind;
      setGuestAskPaid(kind === 'paid');
      setGuestAsk(true);
    };
    window.addEventListener(GUEST_ACCOUNT_EVENT, open);
    return () => window.removeEventListener(GUEST_ACCOUNT_EVENT, open);
  }, []);
  const [mode, setMode] = useState<Mode>('user');
  const [me, setMe] = useState<SwayPerson | null>(null);
  const [canSuper, setCanSuper] = useState(false);
  const [tab, setTab] = useState<MainAppTab>('feed');
  const [openId, setOpenId] = useState<number | null>(null);
  const [chatId, setChatId] = useState<number | null>(null);
  const [notices, setNotices] = useState(false);
  const [settings, setSettings] = useState(false);
  const [settingsStart, setSettingsStart] = useState<SettingsPanel>('home');
  const [panicOpen, setPanicOpen] = useState(false);
  const [uniqueOpen, setUniqueOpen] = useState(false);
  const [panicIntroOpen, setPanicIntroOpen] = useState(false);
  const [noticeUnread, setNoticeUnread] = useState(0);
  const [sheet, setSheet] = useState(false);
  const [sheetOrigin, setSheetOrigin] = useState<'nav' | 'profile'>('nav');
  const [childOverlay, setChildOverlay] = useState(false);
  const [profileRev, setProfileRev] = useState(0);
  const [error, setError] = useState('');
  const [draftType, setDraftType] = useState<ProfilePick | ''>('');
  const [draftAnswers, setDraftAnswers] = useState<number[]>([]);
  const [draftKind, setDraftKind] = useState<'acompanante' | 'cliente' | ''>('');
  const [adaptiveOn, setAdaptiveOn] = useState(false);
  /** Soft Explore peek ended: force Completar perfil before more navigation. */
  const [mustComplete, setMustComplete] = useState(false);
  const [photoPromptDismissed, setPhotoPromptDismissed] = useState(false);
  const [emailVerifyOpen, setEmailVerifyOpen] = useState(false);
  const [emailVerifyResendsLeft, setEmailVerifyResendsLeft] = useState(3);
  const [emailVerifyDevCode, setEmailVerifyDevCode] = useState('');
  const [emailVerifySent, setEmailVerifySent] = useState(true);

  type NavSnapshot = {
    gate: Gate;
    tab: MainAppTab;
    openId: number | null;
    chatId: number | null;
    notices: boolean;
    settings: boolean;
    sheet: boolean;
    adaptiveOn: boolean;
  };
  const navKeyOf = (s: NavSnapshot) =>
    `${s.gate}|${s.tab}|${s.openId ?? ''}|${s.chatId ?? ''}|${s.notices ? 1 : 0}|${s.settings ? 1 : 0}|${s.sheet ? 1 : 0}|${s.adaptiveOn ? 1 : 0}`;
  const navInitRef = useRef(false);
  const navLastKeyRef = useRef('');
  const navFromPopRef = useRef(false);
  const navReplaceNextRef = useRef(false);
  const navStackRef = useRef<NavSnapshot[]>([]);
  const navCurrentSnapRef = useRef<NavSnapshot>({
    gate: 'cover',
    tab: 'explore',
    openId: null,
    chatId: null,
    notices: false,
    settings: false,
    sheet: false,
    adaptiveOn: false,
  });

  const goBackOr = (fallback: () => void) => {
    if (navStackRef.current.length > 1) {
      window.history.back();
      return;
    }
    fallback();
  };

  useEffect(() => {
    const snap: NavSnapshot = { gate, tab, openId, chatId, notices, settings, sheet, adaptiveOn };
    navCurrentSnapRef.current = snap;
    const key = navKeyOf(snap);
    if (!navInitRef.current) {
      navInitRef.current = true;
      navLastKeyRef.current = key;
      navStackRef.current = [snap];
      try {
        // Sentinel entry prevents Android hardware Back from exiting the app or opening an external browser.
        window.history.replaceState({ swayNav: 1, sentinel: true, idx: -1 }, '');
        window.history.pushState({ swayNav: 1, idx: 0, snap }, '');
      } catch {
        /* ignore */
      }
      return;
    }
    if (navFromPopRef.current) {
      navFromPopRef.current = false;
      navLastKeyRef.current = key;
      return;
    }
    if (key === navLastKeyRef.current) return;
    navLastKeyRef.current = key;
    if (navReplaceNextRef.current) {
      navReplaceNextRef.current = false;
      navStackRef.current = [snap];
      try {
        window.history.replaceState({ swayNav: 1, idx: 0, snap }, '');
      } catch {
        /* ignore */
      }
      return;
    }
    const nextIdx = navStackRef.current.length;
    navStackRef.current = [...navStackRef.current, snap];
    try {
      window.history.pushState({ swayNav: 1, idx: nextIdx, snap }, '');
    } catch {
      /* ignore */
    }
  }, [gate, tab, openId, chatId, notices, settings, sheet, adaptiveOn]);

  useEffect(() => {
    const applySnap = (target: NavSnapshot, idx: number) => {
      const authed = Boolean(loadToken());
      const nextGate: Gate = !authed && target.gate === 'app' ? 'cover' : target.gate;
      navFromPopRef.current = true;
      navStackRef.current = navStackRef.current.slice(0, idx + 1);
      if (navStackRef.current.length === 0) navStackRef.current = [{ ...target, gate: nextGate }];
      setChildOverlay(false);
      setGate(nextGate);
      setTab(target.tab);
      setOpenId(target.openId);
      setChatId(target.chatId);
      setNotices(target.notices);
      setSettings(target.settings);
      setSheet(target.sheet);
      setAdaptiveOn(target.adaptiveOn);
    };

    const onPop = (event: PopStateEvent) => {
      const mediaCloser = (window as Window & { __swayMediaCloser?: (() => void) | null }).__swayMediaCloser;
      if (mediaCloser) {
        mediaCloser();
        const cur = navCurrentSnapRef.current;
        const idx = Math.max(0, navStackRef.current.length - 1);
        try {
          window.history.pushState({ swayNav: 1, idx, snap: cur }, '');
        } catch {
          /* ignore */
        }
        return;
      }
      const signupBackGuard = (window as Window & { __swaySignupBackGuard?: (() => void) | null }).__swaySignupBackGuard;
      if (signupBackGuard) {
        signupBackGuard();
        const cur = navCurrentSnapRef.current;
        const idx = Math.max(0, navStackRef.current.length - 1);
        try {
          window.history.pushState({ swayNav: 1, idx, snap: cur }, '');
        } catch {
          /* ignore */
        }
        return;
      }
      const payload = event.state as { swayNav?: number; sentinel?: boolean; idx?: number; snap?: NavSnapshot } | null;
      if (payload && payload.swayNav === 1 && !payload.sentinel && payload.snap) {
        const idx = typeof payload.idx === 'number' && payload.idx >= 0 ? payload.idx : 0;
        applySnap(payload.snap, idx);
        return;
      }
      // Caught the root sentinel or an unknown history state: stay inside the app!
      const cur = navCurrentSnapRef.current;
      const hasOverlay = Boolean(cur.openId || cur.chatId || cur.notices || cur.settings || cur.sheet || cur.adaptiveOn);
      const fallbackSnap: NavSnapshot =
        cur.gate === 'app' && (hasOverlay || cur.tab !== 'explore')
          ? { gate: 'app', tab: 'explore', openId: null, chatId: null, notices: false, settings: false, sheet: false, adaptiveOn: false }
          : cur.gate !== 'app' && cur.gate !== 'cover'
            ? { ...cur, gate: 'cover' }
            : cur;
      try {
        window.history.pushState({ swayNav: 1, idx: 0, snap: fallbackSnap }, '');
      } catch {
        /* ignore */
      }
      if (navKeyOf(fallbackSnap) !== navKeyOf(cur)) {
        applySnap(fallbackSnap, 0);
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const refreshNoticeUnread = () => {
    if (!loadToken()) {
      setNoticeUnread(0);
      return;
    }
    if (!loadNotifyPref()) {
      setNoticeUnread(0);
      return;
    }
    swayApi
      .notices()
      .then((data) => setNoticeUnread(Math.max(0, Number(data.unread) || 0)))
      .catch(() => setNoticeUnread(0));
  };

  useEffect(() => {
    const token = loadToken();
    if (!token) return;
    swayApi.me().then((data) => {
      setMe(data.profile);
      setCanSuper(data.canSuper);
      navReplaceNextRef.current = true;
      setEmailVerifyOpen(data.profile.emailVerified === false);
      setGate(routeAfterAuth(data.profile, data.canSuper));
      const open = sessionStorage.getItem('sway_preview_open');
      if (
        data.profile.previewUsed &&
        !data.profile.adaptiveDone &&
        open &&
        Number(open) === data.profile.previewProfileId
      ) {
        setOpenId(data.profile.previewProfileId);
        setTab('explore');
      }
      refreshNoticeUnread();
    }).catch(() => saveToken(''));
  }, []);

  useEffect(() => {
    if (gate !== 'app' || !me) return;
    refreshNoticeUnread();
    const timer = window.setInterval(refreshNoticeUnread, 45_000);
    return () => window.clearInterval(timer);
  }, [gate, me?.id, profileRev, notices]);

  const clearPreview = () => {
    try { sessionStorage.removeItem('sway_preview_open'); } catch { /* ignore */ }
  };

  const previewCount = me?.previewCount ?? 0;
  const requestComplete = () => {
    if (!me || me.adaptiveDone) return false;
    clearPreview();
    setOpenId(null);
    setChatId(null);
    setChildOverlay(false);
    setMustComplete(true);
    return true;
  };

  const openPerson = (id: number) => {
    if (me && !me.adaptiveDone) {
      const peekId = me.previewProfileId || 0;
      // First profile peek is free; a second (or any beyond the allowed peek) requires completing the profile.
      if (previewCount >= 1 && id !== peekId) {
        requestComplete();
        return;
      }
      try { sessionStorage.setItem('sway_preview_open', String(id)); } catch { /* ignore */ }
    }
    setOpenId(id);
  };

  const leavePerson = () => {
    // Returning to Explore after the first quick view stays allowed.
    clearPreview();
    setChildOverlay(false);
    goBackOr(() => {
      setOpenId(null);
      setTab('explore');
    });
  };

  const enter = (
    session: { token: string; profile: SwayPerson; canSuper: boolean },
    opts?: { tab?: MainAppTab }
  ) => {
    saveToken(session.token);
    setMe(session.profile);
    setCanSuper(session.canSuper);
    setError('');
    setDraftType('');
    setDraftAnswers([]);
    navReplaceNextRef.current = true;
    if (opts?.tab) setTab(opts.tab);
    setEmailVerifyOpen(session.profile.emailVerified === false);
    setGate(routeAfterAuth(session.profile, session.canSuper));
  };

  const continueOnboarding = (profile: SwayPerson) => {
    setMe(profile);
    setGate(routeAfterAuth(profile, canSuper));
  };

  const abandonSignup = () => {
    saveToken('');
    setMe(null);
    setDraftType('');
    setDraftAnswers([]);
    setDraftKind('');
    setGuestFlow(false);
    setAdaptiveOn(false);
    setMustComplete(false);
    setOpenId(null);
    setChatId(null);
    try { sessionStorage.removeItem(HONESTY_KEY); } catch { /* ignore */ }
    clearPreview();
    navReplaceNextRef.current = true;
    setGate('login');
  };

  const startSignup = (preselectedKind: 'acompanante' | 'cliente' | '' = '') => {
    saveToken('');
    setMe(null);
    setDraftType('');
    setDraftAnswers([]);
    setDraftKind(preselectedKind);
    setGuestFlow(false);
    try { sessionStorage.removeItem(HONESTY_KEY); } catch { /* ignore */ }
    if (!hasLegalConsent()) {
      setGate('consent');
      return;
    }
    if (preselectedKind === 'acompanante') {
      setGate('creator-onboard');
      return;
    }
    if (preselectedKind === 'cliente') {
      setGate('user-onboard');
      return;
    }
    setGate('kind');
  };

  const preApp = (() => {
    if (gate === 'cover') {
      return (
        <SwayCover
          onCreate={() => startSignup('')}
          onLogin={() => setGate('login')}
          onExplore={() => {
            setDraftKind('');
            setGuestFlow(true);
            setGate(hasLegalConsent() ? 'ghost-welcome' : 'consent');
          }}
        />
      );
    }
    if (gate === 'consent') {
      return (
        <LegalConsentScreen
          onBack={() => {
            if (me) {
              saveToken('');
              setMe(null);
              setCanSuper(false);
            }
            setDraftKind('');
            setGuestFlow(false);
            goBackOr(() => setGate('cover'));
          }}
          onAccept={() => {
            saveLegalConsent();
            if (me) {
              navReplaceNextRef.current = true;
              setGate(routeAfterAuth(me, canSuper));
            } else if (guestFlow) {
              setGate('ghost-welcome');
            } else if (draftKind === 'acompanante') {
              setGate('creator-onboard');
            } else if (draftKind === 'cliente') {
              setGate('user-onboard');
            } else {
              setGate('kind');
            }
          }}
        />
      );
    }
    if (gate === 'login') {
      return (
        <Login
          onBack={() => goBackOr(() => setGate('cover'))}
          onDone={enter}
          onGuest={() => {
            setDraftKind('');
            setGuestFlow(true);
            setGate(hasLegalConsent() ? 'ghost-welcome' : 'consent');
          }}
        />
      );
    }
    if (gate === 'ghost-welcome') {
      return (
        <GhostWelcomeScreen
          onBack={() => setGate('cover')}
          onCreate={() => {
            setGuestFlow(false);
            startSignup('');
          }}
          onContinue={() => {
            setDraftKind('');
            setGuestFlow(true);
            setGate('ghost-seek');
          }}
        />
      );
    }
    if (gate === 'ghost-seek') {
      return (
        <GhostSeekScreen
          onBack={() => setGate('cover')}
          onDone={(session) => {
            setGuestFlow(false);
            enter(session, { tab: 'explore' });
          }}
        />
      );
    }
    if (gate === 'creator-onboard') {
      return (
        <CreatorOnboarding
          onExit={abandonSignup}
          onDone={(session) => {
            saveToken(session.token);
            setMe(session.profile);
            setCanSuper(session.canSuper);
            setError('');
            setDraftType('');
            setDraftAnswers([]);
            setDraftKind('');
            setEmailVerifyResendsLeft(session.emailVerification?.resendsLeft ?? 3);
            setEmailVerifyDevCode(session.emailVerification?.devCode || '');
            setEmailVerifySent(session.emailVerification?.sent !== false);
            setEmailVerifyOpen(Boolean(session.emailVerification?.required || session.profile.emailVerified === false));
            setTab('dual_profile');
            setGate(session.canSuper ? 'choose' : 'app');
          }}
        />
      );
    }
    if (gate === 'user-onboard') {
      return (
        <RegisteredOnboarding
          onExit={abandonSignup}
          onDone={(session) => {
            saveToken(session.token);
            setMe(session.profile);
            setCanSuper(session.canSuper);
            setError('');
            setDraftType('');
            setDraftAnswers([]);
            setDraftKind('');
            setEmailVerifyResendsLeft(session.emailVerification?.resendsLeft ?? 3);
            setEmailVerifyDevCode(session.emailVerification?.devCode || '');
            setEmailVerifySent(session.emailVerification?.sent !== false);
            setEmailVerifyOpen(Boolean(session.emailVerification?.required || session.profile.emailVerified === false));
            setTab('explore');
            setGate(session.canSuper ? 'choose' : 'app');
          }}
        />
      );
    }
    if (gate === 'kind') {
      return (
        <KindPick
          onExit={abandonSignup}
          onPick={(kind) => {
            setDraftKind(kind);
            setGuestFlow(false);
            if (kind === 'cliente') {
              setDraftType('');
              setDraftAnswers([]);
              setGate('user-onboard');
              return;
            }
            setGate('creator-onboard');
          }}
        />
      );
    }
    if (gate === 'identity' && draftKind === 'cliente') {
      return (
        <SwayIdentity
          profileKind="cliente"
          profileType="hombre"
          answers={[]}
          onExit={abandonSignup}
          onDone={(session) => {
            saveToken(session.token);
            setMe(session.profile);
            setCanSuper(session.canSuper);
            setError('');
            setDraftType('');
            setDraftAnswers([]);
            setDraftKind('');
            setEmailVerifyResendsLeft(session.emailVerification?.resendsLeft ?? 3);
            setEmailVerifyDevCode(session.emailVerification?.devCode || '');
            setEmailVerifySent(session.emailVerification?.sent !== false);
            setEmailVerifyOpen(Boolean(session.emailVerification?.required || session.profile.emailVerified === false));
            setTab('explore');
            setGate(session.canSuper ? 'choose' : 'app');
          }}
        />
      );
    }
    if (gate === 'who' || (gate === 'identity' && !draftType) || (gate === 'taste' && !me && !draftType)) {
      return (
        <WhoAreYou
          onExit={abandonSignup}
          onPick={async (type) => {
            // New accounts always answer the 8 questions before identity.
            saveToken('');
            setMe(null);
            setDraftType(type);
            setDraftAnswers([]);
            setGate('taste');
          }}
        />
      );
    }
    if (gate === 'taste' && me) return <AffinityQuiz onDone={continueOnboarding} />;
    if (gate === 'taste' && draftType) {
      return (
        <AffinityQuiz
          guestType={draftType}
          onExit={abandonSignup}
          onGuestDone={(answers) => {
            if (answers.length < 8) return;
            setDraftAnswers(answers);
            setGate('identity');
          }}
        />
      );
    }
    if (gate === 'identity' && draftType && draftAnswers.length >= 8) {
      return (
        <SwayIdentity
          profileKind="acompanante"
          profileType={draftType}
          answers={draftAnswers}
          onExit={abandonSignup}
          onDone={(session) => {
            // After basic profile → preferences, then explorer.
            saveToken(session.token);
            setMe(session.profile);
            setCanSuper(session.canSuper);
            setError('');
            setDraftType('');
            setDraftAnswers([]);
            setDraftKind('');
            setTab('explore');
            setGate('prefs');
          }}
        />
      );
    }
    if (gate === 'prefs' && me) {
      return (
        <SwayPrefs
          profile={me}
          onExit={abandonSignup}
          onDone={(profile) => {
            setMe(profile);
            setTab('explore');
            if (canSuper) setGate('choose');
            else setGate('app');
          }}
        />
      );
    }
    if (gate === 'identity' && draftType) {
      return (
        <AffinityQuiz
          guestType={draftType}
          onExit={abandonSignup}
          onGuestDone={(answers) => {
            if (answers.length < 8) return;
            setDraftAnswers(answers);
            setGate('identity');
          }}
        />
      );
    }
    if (adaptiveOn && me) {
      const type: ProfilePick = me.profileType === 'mujer' || me.profileType === 'pareja' ? me.profileType : 'hombre';
      return (
        <AdaptiveFlow
          type={type}
          onDone={(profile) => {
            setMe(profile);
            setAdaptiveOn(false);
            setMustComplete(false);
            clearPreview();
            setOpenId(null);
            setTab('dual_profile');
          }}
        />
      );
    }

    if (gate === 'choose') {
      return (
        <AccessChooser
          alias={me?.alias || 'Scortsway'}
          onChosen={(profile, nextMode) => {
            setMe(profile);
            setMode(nextMode);
            setOpenId(null);
            setChatId(null);
            setProfileRev((value) => value + 1);
            setTab(profile.profileKind === 'cliente' ? 'explore' : 'feed');
            setGate('app');
          }}
          onLogout={() => {
            saveToken('');
            setMe(null);
            setCanSuper(false);
            setGate('cover');
          }}
        />
      );
    }
    return null;
  })();
  if (!introDone && !loadToken() && gate === 'cover') {
    return (
      <SwayIntro
        onContinue={() => {
          try { sessionStorage.setItem('sway_intro_seen', '1'); } catch { /* ignore */ }
          setIntroDone(true);
        }}
      />
    );
  }
  if (preApp) return <SwayGateFrame>{preApp}</SwayGateFrame>;

  // Sin correo verificado no se muestra el perfil ni el resto de la app.
  if (me && me.userLevel !== 'fantasma' && me.emailVerified === false) {
    return (
      <EmailVerificationModal
        email={me.email || ''}
        initialResendsLeft={emailVerifyResendsLeft}
        initialDevCode={emailVerifyDevCode}
        initialSent={emailVerifySent}
        onResendsChange={setEmailVerifyResendsLeft}
        onVerified={(next) => {
          setMe(next);
          setProfileRev((value) => value + 1);
          setEmailVerifyOpen(false);
          setEmailVerifyDevCode('');
        }}
        onExit={() => {
          saveToken('');
          setMe(null);
          setCanSuper(false);
          setEmailVerifyOpen(false);
          setEmailVerifyDevCode('');
          setGate('cover');
        }}
      />
    );
  }

  // Menú por tipo de cuenta: las creadoras no tienen Explorar (tienen Educación); los usuarios sí.
  const navAudience: NavAudience = me?.profileKind === 'acompanante' ? 'creadora' : 'usuario';
  const tabFor = (next: MainAppTab): MainAppTab =>
    navAudience === 'creadora' ? (next === 'explore' ? 'feed' : next) : next === 'education' ? 'feed' : next;
  const viewTab = tabFor(tab);
  const freeTab: MainAppTab = navAudience === 'creadora' ? 'feed' : 'explore';
  const needsAdaptive = Boolean(me && me.profileKind !== 'cliente' && !me.adaptiveDone);
  const hardLocked = Boolean(needsAdaptive && mustComplete && openId === null && chatId === null);
  const softNudge = Boolean(needsAdaptive && !mustComplete && previewCount > 0 && openId === null && chatId === null && viewTab === freeTab);
  const registeredAccount = Boolean(me && me.userLevel !== 'fantasma');
  const onOwnProfile = viewTab === 'dual_profile' && openId === null && chatId === null;
  const showPhotoPrompt = Boolean(
    gate === 'app' &&
      registeredAccount &&
      me &&
      !me.photo &&
      !photoPromptDismissed &&
      !emailVerifyOpen &&
      (onOwnProfile || settings) &&
      !hardLocked &&
      !notices &&
      !sheet &&
      !adaptiveOn
  );
  const needsEmailVerify = Boolean(
    gate === 'app' &&
      registeredAccount &&
      me &&
      me.emailVerified === false &&
      !hardLocked
  );
  const goTab = (requested: MainAppTab) => {
    const next = tabFor(requested);
    if (needsAdaptive && next !== freeTab && next !== 'education') {
      // Fuera de la pestaña libre (Explorar o, para creadoras, Inicio) hay que completar el perfil.
      requestComplete();
      return;
    }
    if (openId !== null && me && !me.adaptiveDone) clearPreview();
    setOpenId(null);
    setChatId(null);
    setChildOverlay(false);
    setTab(next);
  };
  const openCompose = (from: 'nav' | 'profile' = 'nav') => {
    if (needsAdaptive) {
      requestComplete();
      return;
    }
    if (from !== 'profile') {
      setOpenId(null);
      setChildOverlay(false);
    }
    setChatId(null);
    setSheetOrigin(from);
    setSheet(true);
  };
  const hideNav = sheet || notices || settings || childOverlay;
  // Publicar es solo de modelos/creadoras: los usuarios no ven compositor ni botón «+».
  const canPost = me?.profileKind === 'acompanante';

  const logout = () => {
    saveToken('');
    setMe(null);
    setCanSuper(false);
    navReplaceNextRef.current = true;
    setGate('cover');
    setMode('user');
    setTab('feed');
    setOpenId(null);
    setChatId(null);
    setNotices(false);
    setSettings(false);
    setNoticeUnread(0);
    setSheet(false);
    setChildOverlay(false);
    setMustComplete(false);
    setAdaptiveOn(false);
    setDraftType('');
    setDraftAnswers([]);
    setDraftKind('');
    clearPreview();
  };

  const messagesSplit = (wide || phoneLandscape) && Boolean(me) && (chatId !== null || (openId === null && viewTab === 'chat'));
  const closeChat = () => goBackOr(() => setChatId(null));
  const profileFromChat = (id: number) => {
    setChatId(null);
    openPerson(id);
  };
  const chatExtras = {
    onProfile: profileFromChat,
    creatorReplies: me?.profileKind === 'acompanante',
    infoMessage: me?.autoReply || '',
  };
  const inboxExtras = {
    onProfile: profileFromChat,
    viewerKind: me?.profileKind,
  };

  return (
    <div className="relative mx-auto flex h-dvh max-w-md overflow-hidden text-[#f3ebe3] md:max-w-none phl:max-w-none phl:pl-[var(--sal)] phl:pr-[var(--sar)]">
      <div className="pointer-events-none absolute inset-0 sway-app-backdrop" />
      <div className="pointer-events-none absolute inset-0 sway-app-texture" />
      {me && !hardLocked && (
        <SwayDesktopNav
          activeTab={chatId !== null ? 'chat' : viewTab}
          onTab={goTab}
          audience={navAudience}
          alias={me.alias}
          photo={me.photo}
          noticeUnread={noticeUnread}
          noticesOpen={notices}
          settingsOpen={settings}
          composeOpen={sheet}
          onNotify={() => setNotices(true)}
          onSettings={() => {
            setSettingsStart('home');
            setSettings(true);
          }}
          onPropose={canPost ? () => openCompose('nav') : undefined}
        />
      )}
      <main className={`relative h-full min-w-0 flex-1 overflow-y-auto scroll-smooth ${hardLocked ? 'pointer-events-none select-none blur-[2px]' : ''}`}>
        {needsEmailVerify && (
          <div
            role="status"
            className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[#C17A4A]/45 bg-[#1b1410]/95 px-4 py-2.5 backdrop-blur-md"
          >
            <div className="flex min-w-0 items-center gap-2">
              <Mail className="h-4 w-4 shrink-0 text-[#C17A4A]" strokeWidth={1.9} aria-hidden />
              <p className="truncate text-[0.84rem] font-medium text-[#f6dcc4]">
                Verifica tu correo para asegurar tu cuenta
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEmailVerifyOpen(true)}
              className="shrink-0 rounded-[0.45rem] border border-[#C17A4A] bg-[#C17A4A]/20 px-3 py-1.5 text-xs font-semibold text-[#f6dcc4] transition-colors hover:bg-[#C17A4A]/32"
            >
              Verificar ahora
            </button>
          </div>
        )}
        {messagesSplit ? (
          <div className="flex h-full">
            <div className="h-full w-[22rem] shrink-0 overflow-y-auto border-r border-[#b0947a]/14 bg-[#0e0c0b]/35 xl:w-[25rem] phl:w-[40%] phl:max-w-[19rem]">
              <Inbox
                onOpen={(id) => setChatId(id)}
                onNotify={() => setNotices(true)}
                noticeUnread={noticeUnread}
                activeId={chatId}
                {...inboxExtras}
              />
            </div>
            <div className="h-full min-w-0 flex-1">
              {chatId !== null ? (
                <React.Fragment key={chatId}>
                  <Chat personId={chatId} mine={me!.id} onBack={closeChat} onGone={closeChat} {...chatExtras} />
                </React.Fragment>
              ) : (
                <div className="flex h-full flex-col items-center justify-center px-10 text-center phl:px-6">
                  <span className="flex h-16 w-16 items-center justify-center rounded-full border border-[#C17A4A]/35 bg-[#C17A4A]/10 phl:h-12 phl:w-12">
                    <MessageCircle className="h-7 w-7 text-[#C17A4A] phl:h-5 phl:w-5" strokeWidth={1.3} />
                  </span>
                  <p className="mt-5 font-sway text-[2rem] leading-none text-[#f3ebe3] phl:mt-3 phl:text-[1.5rem]">Tus conversaciones</p>
                  <p className="mt-3 max-w-[22rem] text-sm leading-relaxed text-[#f3ebe3]/74">
                    Elige un chat de la lista para leerlo aquí. Todo queda entre ustedes.
                  </p>
                </div>
              )}
            </div>
          </div>
        ) : (
          chatId !== null && (
            <div className="h-full md:mx-auto md:max-w-3xl md:border-x md:border-[#b0947a]/12">
              <Chat personId={chatId} mine={me!.id} onBack={closeChat} onGone={closeChat} {...chatExtras} />
            </div>
          )
        )}
        {chatId === null && openId !== null && (
          <div key={openId} className="sway-profile-enter">
            <ProfileView
              id={openId}
              mode={mode}
              onBack={leavePerson}
              onViewer={setMe}
              viewer={me}
              onChat={() => {
                if (requestComplete()) return;
                setChatId(openId);
              }}
              onOpen={openPerson}
              onOverlayChange={setChildOverlay}
              onNotify={() => setNotices(true)}
              noticeUnread={noticeUnread}
            />
          </div>
        )}
        {chatId === null && openId === null && viewTab === 'feed' && (
          <Feed
            mode={mode}
            viewer={me}
            onOpen={openPerson}
            onCompose={canPost ? () => openCompose('nav') : undefined}
            onNotify={() => setNotices(true)}
            noticeUnread={noticeUnread}
            onOverlayChange={setChildOverlay}
            onMorePlanHoy={navAudience === 'usuario' ? () => goTab('explore') : undefined}
          />
        )}
        {chatId === null && openId === null && viewTab === 'education' && me && (
          <div className="mx-auto w-full md:max-w-4xl md:px-4 md:pt-4">
            <EducationSection
              canManage={mode === 'super'}
              bell={<NotifyBell unread={noticeUnread} onClick={() => setNotices(true)} />}
            />
          </div>
        )}
        {chatId === null && openId === null && viewTab === 'explore' && (
          <Explore
            mode={mode}
            viewer={me}
            city={cityName(me?.city || 'Bogotá')}
            onOpen={openPerson}
            onNotify={() => setNotices(true)}
            onRegister={() => askGuestAccount()}
            noticeUnread={noticeUnread}
          />
        )}
        {!messagesSplit && chatId === null && openId === null && viewTab === 'chat' && me && (
          <div className="mx-auto w-full md:max-w-2xl md:pt-4">
            <Inbox
              onOpen={(id) => setChatId(id)}
              onNotify={() => setNotices(true)}
              noticeUnread={noticeUnread}
              {...inboxExtras}
            />
          </div>
        )}
        {chatId === null && openId === null && viewTab === 'dual_profile' && me && (
          <div className="sway-profile-enter">
            <ProfileView
              key={`me-${profileRev}`}
              id={me.id}
              mode={mode}
              mine
              viewer={me}
              onSelf={setMe}
              onChat={() => undefined}
              onOpen={openPerson}
              onCompose={canPost ? () => openCompose('profile') : undefined}
              onOverlayChange={setChildOverlay}
              onNotify={() => setNotices(true)}
              noticeUnread={noticeUnread}
              onSettings={() => {
                setSettingsStart('home');
                setSettings(true);
              }}
              onWantPrefs={me.profileKind === 'cliente' ? () => {
                setSettingsStart('want');
                setSettings(true);
              } : undefined}
              onLogout={logout}
            />
          </div>
        )}
      </main>
      {chatId === null && !hardLocked && !hideNav && (
        <BottomNav
          activeTab={viewTab}
          setActiveTab={goTab}
          audience={navAudience}
          onInicio={() => goTab('feed')}
          onHome={() => goTab('explore')}
          onNotify={() => setNotices(true)}
          doorActive={sheet}
          onPropose={canPost ? () => openCompose('nav') : undefined}
          className="md:hidden phl:hidden"
        />
      )}
      {!panicOpen && !hardLocked && !uniqueOpen && (
        <UniqueServicesFab onClick={() => setUniqueOpen(true)} />
      )}
      <UniqueServicesFlow
        open={uniqueOpen}
        mode={mode}
        onClose={() => setUniqueOpen(false)}
        onOpenPerson={(id) => {
          setUniqueOpen(false);
          openPerson(id);
        }}
      />
      {!panicOpen && !hardLocked && (
        <button
          type="button"
          onClick={() => {
            if (hasSeenPanicIntro()) setPanicOpen(true);
            else setPanicIntroOpen(true);
          }}
          aria-label="Botón de pánico (Calculadora)"
          title="Calculadora (Salida rápida)"
          className="fixed bottom-[5.25rem] right-3 z-40 flex h-10 w-10 items-center justify-center rounded-full border border-red-400/75 bg-red-600 text-white shadow-[0_6px_18px_rgba(220,38,38,0.45)] backdrop-blur-md transition-all hover:border-red-300 hover:bg-red-500 active:scale-95 md:bottom-5 md:right-5"
        >
          <Calculator className="h-4 w-4" strokeWidth={1.9} aria-hidden />
        </button>
      )}
      {(notices || settings) && (
        <button
          type="button"
          tabIndex={-1}
          aria-label="Cerrar"
          className="fixed inset-0 z-[49] hidden cursor-default md:block phl:block"
          onClick={() => {
            if (settings) goBackOr(() => setSettings(false));
            else {
              goBackOr(() => setNotices(false));
              refreshNoticeUnread();
            }
          }}
        />
      )}
      {softNudge && (
        <div className="pointer-events-none absolute inset-x-0 bottom-[4.6rem] z-40 px-4 md:bottom-6 phl:bottom-3">
          <div className="pointer-events-auto sway-card mx-auto flex max-w-md items-center gap-3 rounded-[1.05rem] px-4 py-3">
            <p className="min-w-0 flex-1 text-[0.78rem] leading-snug text-[#f3ebe3]/70">
              Vista rápida lista. Completa tu perfil para seguir explorando con afinidad precisa.
            </p>
            <button type="button" className="shrink-0 text-[0.78rem] tracking-[0.06em] text-[#C17A4A]" onClick={() => setAdaptiveOn(true)}>
              Completar
            </button>
          </div>
        </div>
      )}
      {hardLocked && (
        <div className="absolute inset-0 z-50 flex items-end justify-center bg-[#0c0c0c]/42 px-5 pb-10 backdrop-blur-[3px] md:items-center md:pb-0 phl:items-center phl:pb-0">
          <div className="sway-card w-full rounded-[1.2rem] px-6 py-7 text-center md:max-w-md md:px-8 md:py-9 phl:max-w-md phl:py-5">
            <p className="font-sway text-[1.85rem] leading-snug text-[#f3ebe3]">Completa tu perfil</p>
            <p className="mt-3 text-sm leading-relaxed text-[#f3ebe3]/68">
              Para ver perfiles y ser visto, completa unas preguntas breves. Esto ayuda a mostrar personas con las que tienes más afinidad.
            </p>
            <button type="button" className="sway-select sway-select-on mt-6 flex h-12 w-full items-center justify-center font-sway text-[1.05rem]" onClick={() => setAdaptiveOn(true)}>
              Continuar
            </button>
          </div>
        </div>
      )}
      {notices && (
        <Notices
          onClose={() => {
            goBackOr(() => setNotices(false));
            refreshNoticeUnread();
          }}
          onOpen={(id) => {
            setNotices(false);
            refreshNoticeUnread();
            setChatId(null);
            openPerson(id);
          }}
          onChat={(id) => {
            setNotices(false);
            refreshNoticeUnread();
            setChatId(id);
          }}
          onMyProfile={() => {
            setNotices(false);
            refreshNoticeUnread();
            goTab('dual_profile');
          }}
          onChanged={() => {
            setProfileRev((value) => value + 1);
            refreshNoticeUnread();
          }}
          onUnread={setNoticeUnread}
        />
      )}
      {settings && me && (
        <SettingsScreen
          person={me}
          initialPanel={settingsStart}
          onClose={() => goBackOr(() => setSettings(false))}
          onProfile={(next) => {
            setMe(next);
            setProfileRev((value) => value + 1);
          }}
          onLogout={logout}
        />
      )}
      <PanicIntroModal
        open={panicIntroOpen}
        onClose={() => setPanicIntroOpen(false)}
        onEnter={() => {
          setPanicIntroOpen(false);
          setPanicOpen(true);
        }}
      />
      <PanicCalculatorOverlay open={panicOpen} onUnlock={() => setPanicOpen(false)} />
      {sheet && me && canPost && !hardLocked && (
        <Compose
          mode={mode}
          person={me}
          onClose={() => goBackOr(() => setSheet(false))}
          onPosted={() => {
            setSheet(false);
            if (sheetOrigin === 'profile') {
              setTab('dual_profile');
              setProfileRev((value) => value + 1);
            } else {
              setTab('feed');
            }
          }}
        />
      )}
      {showPhotoPrompt && me && (
        <ProfilePhotoPromptModal
          onLater={() => setPhotoPromptDismissed(true)}
          onSaved={(next) => {
            setMe(next);
            setProfileRev((value) => value + 1);
            setPhotoPromptDismissed(true);
          }}
        />
      )}
      {gate === 'app' && me && me.profileKind === 'cliente' && me.userLevel !== 'fantasma' && !hardLocked && !(me.wantTypes?.length) && (
        <WantTypesGate
          onSaved={(next) => {
            setMe(next);
            setProfileRev((value) => value + 1);
          }}
        />
      )}
      {error && <p className="sr-only">{error}</p>}
      {guestAsk && (
        <GuestSignupSheet
          paid={guestAskPaid}
          onClose={() => setGuestAsk(false)}
          onCreate={() => {
            setGuestAsk(false);
            setOpenId(null);
            setChatId(null);
            startSignup('');
          }}
        />
      )}
    </div>
  );
};

const MEMBERSHIP_DISCOUNT_PCT = Math.round(MEMBERSHIP_UNLOCK_DISCOUNT * 100);

const RECHARGE_BTN_CLASS =
  'border border-[#e05252]/70 bg-[#b91c1c] text-[#fff5f5] shadow-[0_8px_22px_rgba(185,28,28,0.28)] hover:bg-[#991b1b]';

function GuestSignupSheet({ paid = false, onClose, onCreate }: { paid?: boolean; onClose: () => void; onCreate: () => void }) {
  return (
    <div className="sway-dialog-overlay fixed inset-0 z-[140] flex items-end justify-center px-4 pb-8 md:items-center md:pb-0" role="dialog" aria-modal="true" aria-labelledby="guest-signup-title">
      <div className="sway-dialog w-full max-w-md rounded-[1.1rem] px-5 py-6">
        <p className="text-xs font-medium tracking-[0.16em] text-[#C17A4A]">CUENTA</p>
        <h2 id="guest-signup-title" className="mt-1.5 font-sway text-[1.95rem] leading-tight text-[#f3ebe3]">Crea tu cuenta</h2>
        <p className="mt-2.5 text-base leading-relaxed text-[#f3ebe3]/78">{paid ? GUEST_PAID_SIGNUP_MESSAGE : GUEST_SIGNUP_MESSAGE}</p>
        <p className="mt-2.5 text-[0.92rem] leading-relaxed text-[#f3ebe3]/62">
          El registro es rápido. Si prefieres, sigue explorando y crea la cuenta cuando quieras.
        </p>
        <button type="button" onClick={onCreate} className="sway-btn sway-btn-primary mt-5 h-[3.25rem] w-full text-base font-medium">
          Crear cuenta
        </button>
        <button type="button" onClick={onClose} className="sway-btn sway-btn-ghost mt-2.5 h-12 w-full text-[0.95rem]">
          Seguir mirando
        </button>
      </div>
    </div>
  );
}

function Login({
  onBack,
  onDone,
  onGuest,
}: {
  onBack: () => void;
  onDone: (session: { token: string; profile: SwayPerson; canSuper: boolean }) => void;
  onGuest?: () => void;
}) {
  const [mode, setMode] = useState<'login' | 'recover' | 'recover-code'>('login');
  const [email, setEmail] = useState('');
  const [nick, setNick] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const goLogin = () => {
    setMode('login');
    setError('');
    setNote('');
    setNick('');
    setCode('');
    setPassword('');
    setPasswordConfirm('');
    setShowPassword(false);
  };

  const goRecover = () => {
    setMode('recover');
    setError('');
    setNote('');
    setCode('');
    setPassword('');
    setPasswordConfirm('');
    setShowPassword(false);
  };

  const submitLogin = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      onDone(await swayApi.login(email, password));
    } catch (err) {
      setBusy(false);
      setError(err instanceof Error ? err.message : 'No se pudo entrar.');
    }
  };

  const submitRecoverRequest = async () => {
    if (busy) return;
    setError('');
    setNote('');
    if (!email.trim() || !email.includes('@')) {
      setError('Escribe tu correo electrónico.');
      return;
    }
    if (!nick.trim()) {
      setError('Escribe el nick de tu perfil.');
      return;
    }
    setBusy(true);
    try {
      await swayApi.recover({ email: email.trim(), nick: nick.trim() });
      setBusy(false);
      setPassword('');
      setPasswordConfirm('');
      setCode('');
      setMode('recover-code');
      setNote('Listo. Revisá tu correo: ahí van las instrucciones y el código.');
    } catch (err) {
      setBusy(false);
      setError(err instanceof Error ? err.message : 'No se pudo enviar la recuperación.');
    }
  };

  const submitRecoverConfirm = async () => {
    if (busy) return;
    setError('');
    if (password !== passwordConfirm) {
      setError('Las claves deben coincidir.');
      return;
    }
    setBusy(true);
    try {
      await swayApi.recoverConfirm({ email, code, password });
      setBusy(false);
      setNote('Clave actualizada. Ya puedes entrar.');
      setMode('login');
      setCode('');
      setPassword('');
      setPasswordConfirm('');
      setNick('');
    } catch (err) {
      setBusy(false);
      setError(err instanceof Error ? err.message : 'No se pudo restablecer la clave.');
    }
  };

  if (mode === 'recover') {
    return (
      <div className="relative flex h-dvh flex-col overflow-y-auto bg-[#0c0c0c] px-6 py-8 text-[#f3ebe3]">
        <div className="sway-glow pointer-events-none absolute inset-x-0 top-0 h-56" />
        <button type="button" onClick={goLogin} className="relative self-start text-[0.95rem] text-[#C17A4A]">Volver a entrar</button>
        <h1 className="relative mt-8 font-sway text-5xl">Recuperar cuenta</h1>
        <p className="relative mt-2.5 text-base leading-relaxed text-[#f3ebe3]/68">
          Solo correo y nick. Te enviamos las instrucciones a tu correo electrónico.
        </p>
        <label className="relative mt-8 text-[0.95rem] font-medium text-[#f3ebe3]/75">Correo electrónico</label>
        <input
          className="sway-field mt-1.5 min-h-[3.25rem] px-4 py-3.5 text-base"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="username"
          inputMode="email"
          placeholder="tu@correo.com"
        />
        <label className="relative mt-5 text-[0.95rem] font-medium text-[#f3ebe3]/75">Nick del perfil</label>
        <input
          className="sway-field mt-1.5 min-h-[3.25rem] px-4 py-3.5 text-base"
          value={nick}
          onChange={(event) => setNick(event.target.value)}
          autoComplete="nickname"
          placeholder="Tu nick"
        />
        {error && <p className="relative mt-3.5 text-[0.95rem] text-[#C17A4A]">{error}</p>}
        <button
          type="button"
          disabled={busy}
          className="sway-btn sway-btn-primary relative mt-8 flex h-[3.5rem] w-full font-sway text-[1.15rem] font-medium disabled:opacity-50"
          onClick={() => void submitRecoverRequest()}
        >
          {busy ? 'Enviando…' : 'Enviar instrucciones al correo'}
        </button>
      </div>
    );
  }

  if (mode === 'recover-code') {
    return (
      <div className="relative flex h-dvh flex-col overflow-y-auto bg-[#0c0c0c] px-6 py-8 text-[#f3ebe3]">
        <div className="sway-glow pointer-events-none absolute inset-x-0 top-0 h-56" />
        <button type="button" onClick={goRecover} className="relative self-start text-[0.95rem] text-[#C17A4A]">Volver</button>
        <h1 className="relative mt-8 font-sway text-5xl">Código</h1>
        <p className="relative mt-2.5 text-base leading-relaxed text-[#f3ebe3]/68">
          Revisa el correo <span className="text-[#f3ebe3]/90">{email}</span>. Escribe el código y tu clave nueva.
        </p>
        <label className="relative mt-8 text-[0.95rem] font-medium text-[#f3ebe3]/75">Código del correo</label>
        <input
          className="sway-field mt-1.5 min-h-[3.25rem] px-4 py-3.5 text-base"
          value={code}
          onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="6 dígitos"
        />
        <label className="relative mt-5 text-[0.95rem] font-medium text-[#f3ebe3]/75">Nueva clave</label>
        <input
          className="sway-field mt-1.5 min-h-[3.25rem] px-4 py-3.5 text-base"
          type={showPassword ? 'text' : 'password'}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="new-password"
        />
        <label className="relative mt-5 text-[0.95rem] font-medium text-[#f3ebe3]/75">Confirma la clave</label>
        <input
          className="sway-field mt-1.5 min-h-[3.25rem] px-4 py-3.5 text-base"
          type={showPassword ? 'text' : 'password'}
          value={passwordConfirm}
          onChange={(event) => setPasswordConfirm(event.target.value)}
          autoComplete="new-password"
        />
        <button
          type="button"
          onClick={() => setShowPassword((on) => !on)}
          className="relative mt-2.5 self-start py-1 text-[0.92rem] tracking-[0.04em] text-[#C17A4A]/85"
        >
          {showPassword ? 'Ocultar clave' : 'Ver clave'}
        </button>
        {note && <p className="relative mt-3.5 text-[0.95rem] text-[#a8d4b4]">{note}</p>}
        {error && <p className="relative mt-3.5 text-[0.95rem] text-[#C17A4A]">{error}</p>}
        <button
          type="button"
          disabled={busy}
          className="sway-btn sway-btn-primary relative mt-8 flex h-[3.5rem] w-full font-sway text-[1.15rem] font-medium disabled:opacity-50"
          onClick={() => void submitRecoverConfirm()}
        >
          {busy ? '…' : 'Guardar clave nueva'}
        </button>
      </div>
    );
  }

  return (
    <div className="relative flex h-dvh flex-col bg-[#0c0c0c] px-6 py-8 text-[#f3ebe3] phl:px-8 phl:py-4">
      <div className="sway-glow pointer-events-none absolute inset-x-0 top-0 h-56" />
      <div className="relative flex items-center justify-between gap-2">
        <button type="button" onClick={onBack} className="text-[0.95rem] text-[#C17A4A]">Volver</button>
        <LanguageToggle variant="compact" />
      </div>
      <h1 className="relative mt-8 font-sway text-5xl phl:mt-2 phl:text-[2.3rem]">Entrar</h1>
      <p className="relative mt-2 text-base text-[#f3ebe3]/68 phl:mt-1">Privado. Discreto.</p>
      <label className="relative mt-8 text-[0.95rem] font-medium text-[#f3ebe3]/75 phl:mt-4">Correo</label>
      <input className="sway-field mt-1.5 min-h-[3.25rem] px-4 py-3.5 text-base" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="username" />
      <label className="relative mt-5 text-[0.95rem] font-medium text-[#f3ebe3]/75 phl:mt-3">Contraseña</label>
      <input className="sway-field mt-1.5 min-h-[3.25rem] px-4 py-3.5 text-base" type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" />
      <button
        type="button"
        onClick={() => setShowPassword((on) => !on)}
        className="relative mt-2.5 self-start py-1 text-[0.92rem] tracking-[0.04em] text-[#C17A4A]/85 transition-colors hover:text-[#C17A4A]"
      >
        {showPassword ? 'Ocultar clave' : 'Ver clave'}
      </button>
      <button
        type="button"
        onClick={goRecover}
        className="relative mt-2.5 self-start py-1 text-[0.95rem] tracking-[0.02em] text-[#C17A4A] transition-colors hover:text-[#e0a77c]"
      >
        ¿Olvidaste tu clave? Recuperar cuenta
      </button>
      {note && <p className="relative mt-3.5 text-[0.95rem] text-[#a8d4b4]">{note}</p>}
      {error && <p className="relative mt-3.5 text-[0.95rem] text-[#d49262]">{error}</p>}
      <button
        type="button"
        disabled={busy}
        className="sway-btn sway-btn-primary relative mt-8 flex h-[3.5rem] w-full font-sway text-[1.18rem] font-medium disabled:opacity-50 phl:mt-5 phl:h-12 phl:shrink-0"
        onClick={() => void submitLogin()}
      >
        {busy ? '…' : 'Entrar'}
      </button>
      {onGuest && (
        <button
          type="button"
          disabled={busy}
          onClick={onGuest}
          className="sway-btn relative mt-3 flex h-[3.5rem] w-full border border-[#C17A4A] bg-[#C17A4A]/16 font-sway text-[1.15rem] font-medium tracking-[0.02em] text-[#f0c9a6] shadow-[0_10px_24px_rgba(193,122,74,0.18)] disabled:opacity-50 phl:mt-2 phl:h-12"
        >
          Explorar sin cuenta
        </button>
      )}
    </div>
  );
}

/** Cuenta de prueba con varios accesos: carga el perfil y permisos según la elección. */
function AccessChooser({
  alias,
  onChosen,
  onLogout,
}: {
  alias: string;
  onChosen: (profile: SwayPerson, mode: Mode) => void;
  onLogout: () => void;
}) {
  const [level, setLevel] = useState<'caballero' | 'registrado' | 'fantasma'>('caballero');
  const [busy, setBusy] = useState<'' | 'creador' | 'usuario' | 'super'>('');
  const [note, setNote] = useState('');
  const choose = async (as: 'creador' | 'usuario' | 'super') => {
    if (busy) return;
    setBusy(as);
    setNote('');
    try {
      const result = await swayApi.chooseAccess(as, as === 'usuario' ? level : undefined);
      onChosen(result.profile, result.mode);
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo entrar.');
      setBusy('');
    }
  };
  const option = (as: 'creador' | 'usuario' | 'super', title: string, hint: string) => (
    <button
      type="button"
      disabled={Boolean(busy)}
      onClick={() => void choose(as)}
      className="relative w-full rounded-[0.8rem] border border-[#C17A4A]/45 bg-[#16120f]/90 px-4 py-3.5 text-left transition-colors hover:border-[#C17A4A] disabled:opacity-60 phl:py-2.5"
    >
      <p className="font-sway text-[1.35rem] leading-none text-[#f3ebe3] phl:text-[1.2rem]">{busy === as ? 'Entrando…' : title}</p>
      <p className="mt-1.5 text-[0.74rem] leading-snug text-[#f3ebe3]/55">{hint}</p>
    </button>
  );
  return (
    <div className="relative flex h-dvh flex-col justify-end overflow-hidden bg-[#0c0c0c] px-6 pb-10 text-white phl:px-8 phl:pb-4 phl:pt-4">
      <div className="pointer-events-none absolute inset-0"><SwayMural className="h-full w-full" /><div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/65 to-[#0c0c0c]" /></div>
      <p className="relative text-[0.66rem] tracking-[0.2em] text-[#C17A4A]">ELIGE TU ACCESO</p>
      <p className="relative mt-1.5 font-sway text-5xl phl:mt-1 phl:text-[2.1rem]">{alias}</p>
      <p className="relative mt-2 text-sm text-white/60 phl:mt-1">Esta cuenta puede entrar de tres maneras.</p>
      <div className="relative mt-6 space-y-2.5 phl:mt-3 phl:space-y-2">
        {option('creador', 'Entrar como Creador', 'Perfil completo de acompañante: publica gratis, ficha en Explorar y estadísticas.')}
        <div>
          {option('usuario', 'Entrar como Usuario', 'Perfil limitado de cliente: nick y nivel. Explora y escribe a acompañantes.')}
          <div className="mt-1.5 flex items-center gap-2 px-1">
            <span className="text-[0.66rem] tracking-[0.1em] text-[#f3ebe3]/55">NIVEL</span>
            {(['caballero', 'registrado', 'fantasma'] as const).map((id) => (
              <button key={id} type="button" onClick={() => setLevel(id)} className={`sway-chip px-2.5 py-1 text-[0.72rem] ${level === id ? 'sway-chip-on' : ''}`}>
                {id === 'caballero' ? 'Caballero' : USER_LEVEL_LABELS[id]}
              </button>
            ))}
          </div>
        </div>
        {option('super', 'Entrar como Super usuario', 'Admin: editar cualquier perfil, verificar y destacar acompañantes.')}
      </div>
      {note && <p className="relative mt-3 text-sm text-[#e0b08a]">{note}</p>}
      <button type="button" onClick={onLogout} className="relative mt-5 text-center text-[0.78rem] text-[#f3ebe3]/55 phl:mt-3">Salir</button>
    </div>
  );
}

function KindPick({ onExit, onPick }: { onExit: () => void; onPick: (kind: 'acompanante' | 'cliente') => void }) {
  const [picked, setPicked] = useState<'acompanante' | 'cliente' | ''>('');
  return (
    <div
      className="relative mx-auto flex h-dvh min-h-[100svh] w-full max-w-md flex-col overflow-hidden px-8 text-[#f3ebe3]"
      style={{
        background:
          'radial-gradient(ellipse 110% 80% at 12% -8%, rgba(193,122,74,0.28) 0%, rgba(28,22,18,0.18) 36%, transparent 62%), linear-gradient(180deg, #1a1614 0%, #141210 30%, #101010 64%, #0c0c0c 100%)',
      }}
    >
      <QuitSignupControl onConfirm={onExit} />
      <div className="absolute left-5 top-5 z-20">
        <LanguageToggle variant="compact" />
      </div>
      <div className="relative flex flex-1 flex-col items-center justify-center pb-12 pt-10">
        <h1 className="text-center font-sway text-[clamp(2.15rem,8.2vw,2.8rem)] font-medium leading-none tracking-[0.01em] text-[#f3ebe3]">
          ¿Cómo entras?
        </h1>
        <p className="mt-3.5 max-w-[19rem] text-center text-base leading-relaxed text-[#f3ebe3]/70">
          Las acompañantes aparecen en Explorar. Los clientes buscan con un perfil mínimo.
        </p>
        <div className="mt-10 flex w-full max-w-[19rem] flex-col gap-3.5">
          {([
            { id: 'acompanante' as const, label: 'Soy acompañante' },
            { id: 'cliente' as const, label: 'Busco compañía' },
          ]).map((item) => {
            const on = picked === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  softVibrate();
                  setPicked(item.id);
                }}
                className={`sway-select flex min-h-[3.5rem] w-full items-center justify-center font-sway text-[1.22rem] text-[#f3ebe3] ${
                  on ? 'sway-select-on' : ''
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        {picked && (
          <button
            type="button"
            onClick={() => onPick(picked)}
            className="sway-select sway-select-on mt-10 flex h-[3.25rem] w-full max-w-[19rem] items-center justify-center font-sway text-[1.18rem] font-medium text-[#f3ebe3]"
          >
            Continuar
          </button>
        )}
      </div>
    </div>
  );
}

function WhoAreYou({ onExit, onPick }: { onExit: () => void; onPick: (type: ProfilePick) => Promise<void> | void }) {
  const [picked, setPicked] = useState<ProfilePick | ''>('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const choose = (type: ProfilePick) => {
    if (busy) return;
    softVibrate();
    setPicked(type);
    setError('');
  };
  const confirm = async () => {
    if (!picked || busy) return;
    softVibrate();
    setBusy(true);
    try {
      await onPick(picked);
    } catch (err) {
      setBusy(false);
      setError(err instanceof Error ? err.message : 'No se pudo continuar.');
    }
  };
  const options: { id: ProfilePick; label: string }[] = [
    { id: 'hombre', label: 'Hombre' },
    { id: 'mujer', label: 'Mujer' },
    { id: 'pareja', label: 'Pareja' },
  ];
  return (
    <div
      className="relative mx-auto flex h-dvh min-h-[100svh] w-full max-w-md flex-col overflow-hidden px-8 text-[#f3ebe3]"
      style={{
        /* Navy only — same shell as prefs / identity / quiz (no warm art). */
        background:
          'radial-gradient(ellipse 110% 80% at 12% -8%, rgba(193,122,74,0.38) 0%, rgba(48,32,24,0.16) 36%, transparent 62%), linear-gradient(180deg, #1a1614 0%, #1c1816 30%, #12100e 64%, #0c0c0c 100%)',
      }}
    >
      <QuitSignupControl onConfirm={onExit} />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.18] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 220 220' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.7'/%3E%3C/svg%3E\")",
        }}
      />
      <div className="relative flex flex-1 flex-col items-center justify-center pb-12 pt-10">
        <h1 className="text-center font-sway text-[clamp(2.15rem,8.2vw,2.8rem)] font-medium leading-none tracking-[0.01em] text-[#f3ebe3]">
          ¿Qué eres?
        </h1>
        <div className="mt-12 flex w-full max-w-[19rem] flex-col gap-3.5">
          {options.map((item) => {
            const on = picked === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={busy}
                onClick={() => choose(item.id)}
                className={`sway-select flex min-h-[3.5rem] w-full items-center justify-center font-sway text-[1.22rem] text-[#f3ebe3] ${
                  on ? 'sway-select-on' : ''
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        {picked && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void confirm()}
            className="sway-select sway-select-on mt-10 flex h-[3.25rem] w-full max-w-[19rem] items-center justify-center font-sway text-[1.18rem] font-medium text-[#f3ebe3] disabled:opacity-50"
            style={{ animation: 'swayRise 340ms ease-out' }}
          >
            {busy ? '…' : 'Continuar'}
          </button>
        )}
        {error && <p className="mt-4 text-center text-[0.95rem] text-[#e0b08a]">{error}</p>}
      </div>
      <p className="relative pb-8 text-center text-[0.9rem] tracking-[0.04em] text-[#b0947a]/82">
        Esto define tu experiencia
      </p>
      <style>{`@keyframes swayRise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}`}</style>
    </div>
  );
}

const HONESTY_KEY = 'sway_honesty_seen';

function honestySeen() {
  try {
    return sessionStorage.getItem(HONESTY_KEY) === '1';
  } catch {
    return false;
  }
}

function markHonestySeen() {
  try {
    sessionStorage.setItem(HONESTY_KEY, '1');
  } catch {
    /* ignore */
  }
}

const quizBackdrop =
  'radial-gradient(ellipse 120% 90% at 8% -10%, rgba(193,122,74,0.34) 0%, rgba(48,32,24,0.18) 34%, transparent 60%), linear-gradient(180deg, #1a1614 0%, #1c1816 28%, #12100e 62%, #0c0c0c 100%)';

function AffinityQuiz({ guestType, onDone, onGuestDone, onExit }: {
  guestType?: ProfilePick;
  onDone?: (profile: SwayPerson) => void;
  onGuestDone?: (answers: number[]) => void;
  onExit?: () => void;
}) {
  const guest = Boolean(guestType);
  const [loading, setLoading] = useState(!guest);
  const [questions, setQuestions] = useState<{ index: number; id: string; prompt: string; options: string[] }[]>(() => {
    if (!guestType) return [];
    return questionsFor(guestType).map((item, index) => ({ index, id: item.id, prompt: item.prompt, options: [...item.options] }));
  });
  const [answers, setAnswers] = useState<number[]>([]);
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState<'honesty' | 'ask' | 'leaving' | 'done'>(() => (guest && !honestySeen() ? 'honesty' : 'ask'));
  const [error, setError] = useState('');

  useEffect(() => {
    if (guest) {
      setLoading(false);
      return;
    }
    let live = true;
    swayApi.quiz().then(async (data) => {
      if (!live) return;
      setQuestions(data.questions);
      const answered = Object.keys(data.answers).map(Number).sort((a, b) => a - b);
      const next = Math.min(answered.length, Math.max(data.questions.length - 1, 0));
      setStep(data.done ? data.questions.length - 1 : next);
      if (data.done) {
        setPhase('done');
        const me = await swayApi.me();
        if (live) onDone?.(me.profile);
        return;
      }
      if (answered.length === 0 && !honestySeen()) setPhase('honesty');
      else setPhase('ask');
      setLoading(false);
    }).catch((err) => {
      if (!live) return;
      setError(err instanceof Error ? err.message : 'No se pudo cargar el test.');
      setLoading(false);
    });
    return () => { live = false; };
  }, [guest, onDone]);

  const beginQuiz = () => {
    softVibrate();
    markHonestySeen();
    setPhase('ask');
  };

  const total = questions.length || 8;
  const current = questions[step];
  const progress = total > 1 ? step / (total - 1) : 0;

  const select = async (optionIndex: number) => {
    if (busy || !current || phase !== 'ask') return;
    softVibrate();
    setPicked(optionIndex);
    setBusy(true);
    setError('');
    try {
      await new Promise((resolve) => setTimeout(resolve, 220));
      if (guest) {
        const nextAnswers = [...answers.slice(0, step), optionIndex];
        setAnswers(nextAnswers);
        if (nextAnswers.length >= total) {
          setPhase('done');
          await new Promise((resolve) => setTimeout(resolve, 900));
          onGuestDone?.(nextAnswers);
          return;
        }
        setPhase('leaving');
        await new Promise((resolve) => setTimeout(resolve, 320));
        setStep((value) => value + 1);
        setPicked(null);
        setPhase('ask');
        setBusy(false);
        return;
      }
      const result = await swayApi.answerQuiz(current.index, optionIndex);
      if (result.done) {
        setPhase('done');
        await new Promise((resolve) => setTimeout(resolve, 900));
        onDone?.(result.profile);
        return;
      }
      setPhase('leaving');
      await new Promise((resolve) => setTimeout(resolve, 320));
      setStep((value) => value + 1);
      setPicked(null);
      setPhase('ask');
      setBusy(false);
    } catch (err) {
      setBusy(false);
      setPicked(null);
      setError(err instanceof Error ? err.message : 'No se pudo guardar.');
    }
  };

  if (loading) {
    return (
      <div className="flex h-dvh items-center justify-center bg-[#0c0c0c] font-sway text-[#f3ebe3]/70">
        Cargando…
      </div>
    );
  }

  if (phase === 'honesty') {
    return (
      <div
        className="relative mx-auto flex h-dvh min-h-[100svh] w-full max-w-md flex-col overflow-hidden px-8"
        style={{ background: quizBackdrop }}
      >
        {onExit && <QuitSignupControl onConfirm={onExit} />}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.2] mix-blend-overlay"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 220 220' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.7'/%3E%3C/svg%3E\")",
          }}
        />
        <div className="relative flex flex-1 flex-col items-center justify-center px-2" style={{ animation: 'swayRise 420ms ease-out' }}>
          <p
            className="max-w-[17.5rem] text-center font-sway text-[clamp(1.55rem,6.2vw,1.85rem)] font-medium leading-[1.35] tracking-[0.01em] text-[#f3ebe3]"
            style={{ textShadow: '0 0 18px rgba(232,238,246,0.18)' }}
          >
            Responde con honestidad.
          </p>
          <p
            className="mt-5 max-w-[18.5rem] text-center font-sway text-[clamp(1.05rem,4.2vw,1.2rem)] font-medium leading-[1.45] tracking-[0.01em] text-[#f3ebe3]/88"
            style={{ textShadow: '0 0 14px rgba(232,238,246,0.12)' }}
          >
            Son obligatorias: así afinamos afinidades y cuidamos la calidad de la sala.
          </p>
        </div>
        <button
          type="button"
          onClick={beginQuiz}
          className="sway-select relative mb-10 flex h-12 w-full max-w-[16.5rem] items-center justify-center self-center font-sway text-[1.05rem]"
        >
          Comenzar
        </button>
        <style>{`@keyframes swayRise{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}`}</style>
      </div>
    );
  }

  if (phase === 'done') {
    return (
      <div
        className="relative mx-auto flex h-dvh min-h-[100svh] w-full max-w-md flex-col items-center justify-center overflow-hidden px-8"
        style={{ background: quizBackdrop }}
      >
        <p className="font-sway text-3xl text-[#f3ebe3]" style={{ animation: 'swayFade 700ms ease' }}>Bloque completado</p>
        <style>{`@keyframes swayFade{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}`}</style>
      </div>
    );
  }

  return (
    <div
      className="relative mx-auto flex h-dvh min-h-[100svh] w-full max-w-md flex-col overflow-hidden px-7"
      style={{ background: quizBackdrop }}
    >
      {onExit && <QuitSignupControl onConfirm={onExit} />}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.2] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 220 220' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.7'/%3E%3C/svg%3E\")",
        }}
      />
      <div className="relative pt-10 text-center">
        <p className="text-[0.8rem] tracking-[0.2em] text-[#c4a48a]/90">PREGUNTA {step + 1} DE {total}</p>
        <div className="mx-auto mt-3 h-px w-[88%] overflow-hidden bg-[#b0947a]/25">
          <div className="h-full bg-[#C17A4A]/70 transition-[width] duration-500 ease-out" style={{ width: `${Math.max(8, progress * 100)}%` }} />
        </div>
      </div>

      <div
        key={current?.id || step}
        className={`relative mt-[9%] flex flex-1 flex-col items-center ${phase === 'leaving' ? 'opacity-0 translate-y-[-6px]' : 'opacity-100 translate-y-0'} transition-all duration-[340ms] ease-out`}
      >
        <h1
          className="max-w-[22rem] text-center font-sway text-[clamp(1.65rem,6.8vw,2rem)] font-medium leading-[1.26] tracking-[0.01em] text-[#f3ebe3]"
          style={{ textShadow: '0 0 18px rgba(232,238,246,0.18)' }}
        >
          {current?.prompt}
        </h1>
        <div className="mt-9 flex w-full flex-col items-center gap-3.5">
          {(current?.options || []).map((label, index) => {
            const on = picked === index;
            return (
              <button
                key={`${current?.id}-${label}`}
                type="button"
                disabled={busy}
                onClick={() => select(index)}
                className={`sway-select flex min-h-[3.5rem] w-[92%] max-w-[23rem] items-center justify-center px-5 py-3.5 text-center font-sway text-[1.08rem] leading-snug ${
                  on ? 'sway-select-on' : ''
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
        {error && <p className="mt-5 text-sm text-[#e0b08a]">{error}</p>}
      </div>

      <p className="relative mb-8 mt-auto text-center text-[0.84rem] tracking-[0.06em] text-[#c4a48a]/80">
        Bloque 1 • Afinidad de estilo
      </p>
    </div>
  );
}

function Field({ label, value, onChange, bad, error, type = 'text', inputMode, autoComplete }: { label: string; value: string; onChange: (value: string) => void; bad?: boolean; error?: string; type?: string; inputMode?: 'numeric' | 'email' | 'text'; autoComplete?: string }) {
  return (
    <label className="block text-sm text-white/60">
      {label}
      <input className={`sway-field mt-1 ${bad ? 'sway-bad' : ''}`} type={type} inputMode={inputMode} autoComplete={autoComplete} value={value} onChange={(event) => onChange(event.target.value)} />
      {error && <span className="mt-1 block text-sm text-[#d49262]">{error}</span>}
    </label>
  );
}

function Choice({ title, options, selected, onToggle }: { title: string; options: string[]; selected: string[]; onToggle: (value: string) => void }) {
  return (
    <div>
      <p className="text-[0.72rem] tracking-[0.04em] text-[#f3ebe3]/62">{title}</p>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {options.map((item) => (
          <button key={item} type="button" onClick={() => onToggle(item)} className={`sway-select rounded-full px-2.5 py-1 text-[0.78rem] ${selected.includes(item) ? 'sway-select-on' : ''}`}>{item}</button>
        ))}
      </div>
    </div>
  );
}

function kindOf(role: SwayPerson['role']) {
  return role === 'couple' ? 'Pareja' : role === 'solo_female' ? 'Mujer' : 'Hombre';
}

function typeLabel(person: Pick<SwayPerson, 'role' | 'profileType' | 'coupleComposition'>) {
  if (person.profileType === 'pareja' || person.role === 'couple') {
    if (person.coupleComposition === 'hombre_mujer') return 'Pareja · Hombre y Mujer';
    if (person.coupleComposition === 'dos_mujeres') return 'Pareja · Dos mujeres';
    if (person.coupleComposition === 'dos_hombres') return 'Pareja · Dos hombres';
    return 'Pareja';
  }
  if (person.profileType === 'mujer') return 'Mujer';
  if (person.profileType === 'hombre') return 'Hombre';
  return kindOf(person.role);
}

function typeKey(person: Pick<SwayPerson, 'role' | 'profileType'>): ProfilePick {
  if (person.profileType === 'mujer' || person.profileType === 'pareja' || person.profileType === 'hombre') {
    return person.profileType;
  }
  if (person.role === 'solo_female') return 'mujer';
  if (person.role === 'couple') return 'pareja';
  return 'hombre';
}

function Face({
  person,
  size = 'h-[4.75rem] w-[4.75rem]',
  onOpen,
  ringClass = 'sway-ring',
}: {
  person: { alias: string; photo: string };
  size?: string;
  onOpen?: () => void;
  ringClass?: string;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [person.photo]);
  const face = person.photo && !failed ? (
    <img src={person.photo} alt="" onError={() => setFailed(true)} className={`${ringClass} ${size} shrink-0 rounded-full object-cover`} />
  ) : (
    <span className={`${ringClass} flex ${size} shrink-0 items-center justify-center rounded-full bg-[#2a221c] font-sway text-xl text-[#C17A4A]`}>{person.alias.slice(0, 1) || '?'}</span>
  );
  if (!onOpen) return face;
  return (
    <button type="button" onClick={onOpen} className="shrink-0 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C17A4A]/55" aria-label="Ver foto de perfil">
      {face}
    </button>
  );
}

/** Own-profile photo: change works from the profile itself (no dark full-screen trap). */
function OwnProfilePhoto({
  person,
  onSaved,
}: {
  person: SwayPerson;
  onSaved: (person: SwayPerson) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [person.photo]);

  const upload = async (file: File | null) => {
    if (!file || busy) return;
    setBusy(true);
    setNote('');
    try {
      const photo = await compressProfilePhoto(file);
      const result = await swayApi.savePhoto(photo);
      onSaved(result.profile);
      setFailed(false);
      setNote('Foto actualizada.');
      setPreviewOpen(false);
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo guardar la foto.');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="relative shrink-0">
      <input
        ref={inputRef}
        type="file"
        accept="image/*,.jpg,.jpeg,.png,.webp"
        className="hidden"
        onChange={(event) => void upload(event.target.files?.[0] || null)}
      />
      <button
        type="button"
        onClick={() => setPreviewOpen(true)}
        className="relative block rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C17A4A]/55"
        aria-label="Ver o cambiar foto de perfil"
      >
        {person.photo && !failed ? (
          <img
            src={person.photo}
            alt=""
            onError={() => setFailed(true)}
            className="sway-ring h-[6.75rem] w-[6.75rem] rounded-full object-cover"
          />
        ) : (
          <span className="sway-ring flex h-[6.75rem] w-[6.75rem] items-center justify-center rounded-full bg-[#2a221c] font-sway text-3xl text-[#C17A4A]">
            {person.alias.slice(0, 1) || '?'}
          </span>
        )}
        <span className="absolute bottom-0.5 right-0.5 flex h-8 w-8 items-center justify-center rounded-full border border-[#C17A4A]/55 bg-[#1c1816] text-[#C17A4A] shadow-[0_4px_12px_rgba(0,0,0,0.35)]">
          <Pencil className="h-3.5 w-3.5" strokeWidth={1.7} />
        </span>
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        className="mt-2 block w-full text-center text-[0.72rem] tracking-[0.06em] text-[#C17A4A] disabled:opacity-50"
      >
        {busy ? 'Guardando…' : 'Cambiar foto'}
      </button>
      {note && !previewOpen && (
        <p className={`mt-1 max-w-[6.75rem] text-center text-[0.62rem] leading-snug ${note.includes('actualizada') ? 'text-[#a8d4b4]' : 'text-[#e0b08a]'}`}>
          {note}
        </p>
      )}

      {previewOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]"
            role="dialog"
            aria-modal="true"
            onClick={() => !busy && setPreviewOpen(false)}
          >
            <div className="absolute inset-0 bg-[#0c0c0c]/62 backdrop-blur-[2px]" aria-hidden />
            <div
              className="sway-card relative z-10 w-full max-w-[22rem] rounded-[1.35rem] border border-[#b0947a]/30 px-5 py-5"
              style={{ background: 'linear-gradient(180deg, #1c1816 0%, #0c0c0c 100%)' }}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="mb-4 flex items-center justify-between">
                <p className="font-sway text-[1.25rem] text-[#f3ebe3]">Tu foto</p>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(false)}
                  aria-label="Cerrar"
                  className="rounded-full border border-[#b0947a]/35 p-2 text-[#f3ebe3]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mx-auto flex h-56 w-56 items-center justify-center overflow-hidden rounded-full border border-[#C17A4A]/30 bg-[#2a221c]">
                {person.photo && !failed ? (
                  <img src={person.photo} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span className="font-sway text-6xl text-[#C17A4A]">{person.alias.slice(0, 1) || '?'}</span>
                )}
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => inputRef.current?.click()}
                className="sway-clay mt-5 flex h-12 w-full items-center justify-center rounded-2xl text-[0.95rem] tracking-[0.04em] disabled:opacity-50"
              >
                {busy ? 'Guardando…' : 'Cambiar foto'}
              </button>
              <p className="mt-2.5 text-center text-[0.7rem] text-[#f3ebe3]/76">Elige una imagen de la galería · JPEG o PNG</p>
              {note && (
                <p className={`mt-2 text-center text-[0.78rem] ${note.includes('actualizada') ? 'text-[#a8d4b4]' : 'text-[#e0b08a]'}`}>
                  {note}
                </p>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

function sharedAffinityTags(viewer: SwayPerson | null | undefined, person: SwayPerson) {
  const pAll = [...(person.styles || []), ...(person.interests || [])].filter(
    (v, i, arr) => Boolean(v) && arr.indexOf(v) === i
  );
  if (viewer) {
    const vSet = new Set([...(viewer.styles || []), ...(viewer.interests || [])]);
    const shared = pAll.filter((item) => vSet.has(item));
    if (shared.length >= 2) {
      return { tags: shared.slice(0, 2), line: `Comparten ${shared[0]} y ${shared[1]}` };
    }
    if (shared.length === 1) {
      return { tags: [shared[0]], line: `Comparten ${shared[0]}` };
    }
  }
  return { tags: pAll.slice(0, 2), line: '' };
}

function companionCountLabel(count: number) {
  return `${count} ${count === 1 ? 'acompañante' : 'acompañantes'}`;
}

type ExploreTightFilter = { key: string; label: string };

/** El filtro extra más estrecho, para sugerir qué quitar cuando no hay resultados. */
function tightestExploreFilter(input: {
  sector: string;
  tipos: SwayModelType[];
  services: string[];
  lugar: ServicePlace[];
  audiencias: ServiceAudience[];
  attrsPicked: number;
  ageMin: number;
  ageMax: number;
  onlineOnly: boolean;
  availableOnly: boolean;
  featuredOnly: boolean;
  verifiedOnly: boolean;
  sellsOnly: boolean;
  noviaOnly: boolean;
  rascaOnly: boolean;
  soloTalkOnly: boolean;
  near: boolean;
  margin: NearMarginId;
}): ExploreTightFilter | null {
  const items: { key: string; label: string; score: number }[] = [];
  if (input.near && input.margin === '5') items.push({ key: 'margin', label: '5 km', score: 100 });
  if (input.sector) items.push({ key: 'sector', label: input.sector, score: 92 });
  if (input.soloTalkOnly) items.push({ key: 'solo', label: 'Solo conversar', score: 88 });
  if (input.rascaOnly) items.push({ key: 'rasca', label: RASCA_LABEL, score: 86 });
  if (input.noviaOnly) items.push({ key: 'novia', label: NOVIA_POR_UN_DIA_LABEL, score: 82 });
  if (input.sellsOnly) items.push({ key: 'sells', label: 'Creadoras de contenido', score: 80 });
  if (input.verifiedOnly) items.push({ key: 'verified', label: 'Verificadas', score: 76 });
  if (input.near && input.margin === '10') items.push({ key: 'margin', label: '10 km', score: 72 });
  if (input.featuredOnly) items.push({ key: 'featured', label: 'Destacadas', score: 68 });
  if (input.onlineOnly) items.push({ key: 'online', label: 'En línea', score: 64 });
  if (input.availableOnly) items.push({ key: 'available', label: 'Disponible', score: 60 });
  if (input.services.length === 1) items.push({ key: 'services', label: input.services[0], score: 58 });
  else if (input.services.length > 1) items.push({ key: 'services', label: 'Servicios', score: 60 });
  if (input.lugar.length === 1) items.push({ key: 'lugar', label: SERVICE_PLACE_LABELS[input.lugar[0]], score: 54 });
  else if (input.lugar.length > 1) items.push({ key: 'lugar', label: 'Lugar', score: 56 });
  if (input.audiencias.length === 1) items.push({ key: 'audiencias', label: SERVICE_AUDIENCE_LABELS[input.audiencias[0]], score: 52 });
  else if (input.audiencias.length > 1) items.push({ key: 'audiencias', label: 'Presta servicio a', score: 53 });
  if (input.tipos.length > 0) items.push({ key: 'tipo', label: input.tipos.map((id) => MODEL_TYPE_LABELS[id]).join(', '), score: 48 });
  if (input.ageMin > EXPLORE_AGE_FLOOR || input.ageMax < EXPLORE_AGE_CEIL) items.push({ key: 'age', label: 'Edad', score: 46 });
  if (input.attrsPicked > 0) items.push({ key: 'attrs', label: 'Apariencia', score: 44 });
  if (input.near && input.margin === '20') items.push({ key: 'margin', label: '20 km', score: 40 });
  if (items.length === 0) return null;
  items.sort((a, b) => b.score - a.score);
  return { key: items[0].key, label: items[0].label };
}

/** Interruptor principal de Explorar: mismo tamaño y visibilidad en teléfono, tablet y escritorio. */
function ExploreMainToggle({
  on,
  onToggle,
  icon,
  title,
  hint,
}: {
  on: boolean;
  onToggle: () => void;
  icon: React.ReactNode;
  title: string;
  hint: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onToggle}
      className={`flex h-[2.9rem] w-full items-center gap-2.5 rounded-[0.7rem] border px-3 text-left transition-colors ${
        on ? 'border-[#C17A4A] bg-[#C17A4A]/20 shadow-[inset_0_1px_0_rgba(232,196,168,0.1)]' : 'border-[#C17A4A]/32 bg-[#16120f]/88 hover:border-[#C17A4A]/50 hover:bg-[#C17A4A]/10'
      }`}
    >
      {icon}
      <span className="min-w-0 flex-1">
        <span className="block text-[0.86rem] font-medium leading-tight text-[#f6dcc4]">{title}</span>
        <span className="block truncate text-[0.66rem] leading-tight text-[#f3ebe3]/58">{hint}</span>
      </span>
      <span
        aria-hidden
        className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${on ? 'bg-[#C17A4A]' : 'bg-[#f3ebe3]/15'}`}
      >
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-[#f6dcc4] transition-all ${on ? 'left-[1.1rem]' : 'left-0.5'}`} />
      </span>
    </button>
  );
}

type ExploreMainKey = 'solo' | 'sells' | 'novia' | 'rasca';

const EXPLORE_MAIN_COPY: Record<ExploreMainKey, { title: string; summary: string; activate: string }> = {
  solo: {
    title: 'Solo conversar',
    summary:
      'Perfiles que ofrecen únicamente conversación. En la ficha no hay otros servicios: el encuentro es hablar, conocerse y decidir con calma, sin presión.',
    activate: 'Al activar esta búsqueda, Explorar muestra solo estos perfiles.',
  },
  sells: {
    title: 'Creadoras de contenido',
    summary:
      'Aquí ves perfiles de creadoras que tienen fotos y videos en su perfil. Puedes conocer su estilo, su galería y lo que publican, todo dentro de Scortsway.',
    activate: 'Al activar esta búsqueda, Explorar muestra solo estos perfiles.',
  },
  novia: {
    title: NOVIA_POR_UN_DIA_LABEL,
    summary:
      'Un acompañamiento con precio y descripción propios. Cada perfil cuenta qué incluye ese día, para que sepas de antemano cómo es el plan y lo acuerden con claridad.',
    activate: 'Al activar esta búsqueda, Explorar muestra solo estos perfiles.',
  },
  rasca: {
    title: RASCA_LABEL,
    summary:
      'Un servicio de cuidado: rascar la espalda con calma, higiene y consentimiento. No es un encuentro sexual. Solo aparecen perfiles aceptados por Scortsway.',
    activate: 'Al activar esta búsqueda, Explorar muestra solo estos perfiles.',
  },
};

function ExploreMainExplain({
  option,
  icon,
  onConfirm,
  onClose,
}: {
  option: ExploreMainKey;
  icon: React.ReactNode;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const copy = EXPLORE_MAIN_COPY[option];
  const modal = (
    <div
      className="sway-dialog-overlay fixed inset-0 z-[120] flex items-center justify-center px-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="explore-main-title"
      onClick={onClose}
    >
      <div className="sway-dialog w-full max-w-sm rounded-[1.2rem] px-5 py-5 text-[#f3ebe3]" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-2.5">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[0.55rem] border border-[#C17A4A]/45 bg-[#241c18]">
              {icon}
            </span>
            <div className="min-w-0">
              <p className="text-[0.62rem] tracking-[0.16em] text-[#C17A4A]">OPCIÓN PRINCIPAL</p>
              <h2 id="explore-main-title" className="mt-1 font-sway text-[1.45rem] leading-tight text-[#f3ebe3]">
                {copy.title}
              </h2>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="rounded-full border border-[#b0947a]/25 p-1.5 text-[#f3ebe3]/70">
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-3.5 text-[0.88rem] leading-relaxed text-[#f3ebe3]/82">{copy.summary}</p>
        <p className="mt-2.5 text-[0.8rem] leading-relaxed text-[#f3ebe3]/62">{copy.activate}</p>
        <div className="mt-5 space-y-2">
          <button type="button" onClick={onConfirm} className="sway-btn sway-btn-primary h-11 w-full text-[0.95rem]">
            Activar búsqueda
          </button>
          <button type="button" onClick={onClose} className="sway-btn sway-btn-ghost h-10 w-full text-[0.88rem]">
            Ahora no
          </button>
        </div>
      </div>
    </div>
  );
  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
}

function Explore({
  mode,
  viewer,
  city,
  onOpen,
  onNotify,
  onRegister,
  noticeUnread = 0,
}: {
  mode: Mode;
  viewer?: SwayPerson | null;
  city: string;
  onOpen: (id: number) => void;
  onNotify?: () => void;
  onRegister?: () => void;
  noticeUnread?: number;
}) {
  const mine = cityName(city) || 'Bogotá';
  const [picked, setPicked] = useState(mine);
  const [query, setQuery] = useState(mine);
  const [suggesting, setSuggesting] = useState(false);
  // «Qué quiero ver» define los tipos con los que arranca Explorar (el filtro sigue siendo editable; vacío = Todas).
  const wantKey = (viewer?.wantTypes || []).join(',');
  const prefTypes = useMemo<SwayModelType[]>(() => {
    const picked = (viewer?.wantTypes || []).filter((type) => MODEL_TYPES.includes(type));
    return picked.length > 0 && picked.length < MODEL_TYPES.length ? picked : [];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantKey]);
  const [tipos, setTipos] = useState<SwayModelType[]>(prefTypes);
  const tiposKey = tipos.join(',');
  useEffect(() => {
    setTipos((current) => (current.join(',') === prefTypes.join(',') ? current : prefTypes));
  }, [prefTypes]);
  const toggleTipo = (type: SwayModelType) =>
    setTipos((list) => {
      const next = list.includes(type) ? list.filter((item) => item !== type) : [...list, type];
      return next.length >= MODEL_TYPES.length ? [] : MODEL_TYPES.filter((item) => next.includes(item));
    });
  const [services, setServices] = useState<string[]>([]);
  const [lugar, setLugar] = useState<ServicePlace[]>([]);
  const [audiencias, setAudiencias] = useState<ServiceAudience[]>([]);
  const [idiomas, setIdiomas] = useState<ModelLanguage[]>([]);
  const [othersOpen, setOthersOpen] = useState(false);
  // «Más filtros · Apariencia»: varias opciones por atributo; aparte para no cargar los filtros principales.
  const [attrs, setAttrs] = useState<Partial<Record<AttributeKey, string[]>>>({});
  const [moreOpen, setMoreOpen] = useState(false);
  const attrsKey = JSON.stringify(attrs);
  const attrsPicked = ATTRIBUTE_KEYS.reduce((sum, key) => sum + (attrs[key]?.length || 0), 0);
  const toggleAttr = (key: AttributeKey, id: string) =>
    setAttrs((current) => {
      const list = current[key] || [];
      const nextList = list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
      const next = { ...current, [key]: nextList };
      if (nextList.length === 0) delete next[key];
      return next;
    });
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [ageMin, setAgeMin] = useState(() => (viewer?.seekAgeMin && viewer.seekAgeMin >= EXPLORE_AGE_FLOOR ? viewer.seekAgeMin : EXPLORE_AGE_FLOOR));
  const [ageMax, setAgeMax] = useState(() => (viewer?.seekAgeMax && viewer.seekAgeMax > 0 ? Math.min(EXPLORE_AGE_CEIL, viewer.seekAgeMax) : EXPLORE_AGE_CEIL));
  const [onlineOnly, setOnlineOnly] = useState(false);
  const [availableOnly, setAvailableOnly] = useState(false);
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sellsOnly, setSellsOnly] = useState(false);
  const [noviaOnly, setNoviaOnly] = useState(false);
  const [rascaOnly, setRascaOnly] = useState(false);
  const [soloTalkOnly, setSoloTalkOnly] = useState(false);
  const [mainExplain, setMainExplain] = useState<ExploreMainKey | null>(null);
  const [sector, setSector] = useState('');
  const [fetched, setFetched] = useState<SwayPerson[]>([]);
  const citySectors = useMemo(() => sectorNamesForCity(picked), [picked]);
  // «Cerca de mí»: GPS solo en esta sesión del navegador. Nunca se guarda ni se muestra.
  const [near, setNear] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [nearNote, setNearNote] = useState('');
  const [ghostBanner, setGhostBanner] = useState(false);
  const exploreScrollDone = useRef(false);
  const [margin, setMargin] = useState<NearMarginId>('city');
  // Estado, margen y orden por cercanía se resuelven en el cliente: el GPS no sale de esta sesión.
  const people = useMemo(() => {
    const filtered = fetched.filter(
      (person) =>
        (tipos.length === 0 || (person.modelType ? tipos.includes(person.modelType) : false)) &&
        (!onlineOnly || person.online) &&
        (!availableOnly || person.available) &&
        (!featuredOnly || person.featured) &&
        (!verifiedOnly || person.verifiedApp || person.verifiedUsers || (person.communityCount || 0) > 0) &&
        (!sellsOnly || person.sellsContent) &&
        (!noviaOnly || person.noviaPorUnDia) &&
        (!rascaOnly || person.rascaApproved),
    );
    if (!near) return filtered;
    const limit = marginKm(margin);
    const ranked = filtered
      .map((person) => {
        const point = modelApproxPoint(person.city, person.sector || '', null, null);
        const km = point ? haversineKm(near, point) : Number.POSITIVE_INFINITY;
        return { person, km };
      })
      .filter((item) => limit <= 0 || item.km <= limit)
      .sort(
        (a, b) =>
          a.km - b.km ||
          Number(Boolean(b.person.boostActive)) - Number(Boolean(a.person.boostActive)) ||
          Number(b.person.featured) - Number(a.person.featured) ||
          b.person.id - a.person.id
      );
    return ranked.map((item, index) => ({
      ...item.person,
      nearYou: item.km <= 5 || index < 3,
    }));
  }, [fetched, tiposKey, onlineOnly, availableOnly, featuredOnly, verifiedOnly, sellsOnly, noviaOnly, rascaOnly, near, margin]);
  const suggestions = useMemo(() => {
    const seen = new Set<string>();
    const names: string[] = [];
    for (const place of searchColombiaPlaces(query, 10)) {
      const name = cityName(place.m);
      const key = name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
      if (!name || seen.has(key)) continue;
      seen.add(key);
      names.push(name);
    }
    return names.slice(0, 6);
  }, [query]);
  const toggleNear = () => {
    if (near) {
      setNear(null);
      setNearNote('');
      setMargin('city');
      return;
    }
    if (!navigator.geolocation) {
      setNearNote('Este navegador no puede usar la ubicación. Puedes seguir buscando por ciudad.');
      return;
    }
    setLocating(true);
    setNearNote('');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const point = { lat: position.coords.latitude, lng: position.coords.longitude };
        setLocating(false);
        setNear(point);
        setMargin('city');
        if (cityHasSectors(picked)) {
          const closest = closestSector(picked, point);
          if (closest) setSector(closest.name);
        }
      },
      (error) => {
        setLocating(false);
        setNear(null);
        setNearNote(
          error.code === error.PERMISSION_DENIED
            ? 'No usamos tu ubicación porque el permiso está desactivado. Puedes seguir buscando por ciudad.'
            : 'No pudimos obtener tu ubicación. Puedes intentar de nuevo o buscar por ciudad.',
        );
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 },
    );
  };
  useEffect(() => {
    if (!cityHasSectors(picked)) {
      setSector('');
      return;
    }
    if (near) {
      const closest = closestSector(picked, near);
      if (closest) setSector(closest.name);
      return;
    }
    if (sector && !sectorNamesForCity(picked).includes(sector)) setSector('');
  }, [picked, near]);
  const exploreBaseKey = [
    picked,
    cityHasSectors(picked) ? sector : '',
    services.join(','),
    soloTalkOnly ? '1' : '0',
    lugar.join(','),
    audiencias.join(','),
    idiomas.join(','),
    attrsKey,
    ageMin,
    ageMax,
    mode,
  ].join('|');
  const typeCacheRef = useRef<{ baseKey: string; allLoaded: boolean; byType: Map<string, SwayPerson[]> }>({
    baseKey: '',
    allLoaded: false,
    byType: new Map(),
  });
  const prevAgeRef = useRef<{ min: number; max: number }>({ min: ageMin, max: ageMax });
  useEffect(() => {
    const controller = new AbortController();
    const ageChanged = prevAgeRef.current.min !== ageMin || prevAgeRef.current.max !== ageMax;
    prevAgeRef.current = { min: ageMin, max: ageMax };

    // Optimistic in-memory cache for instant tipo switching under the same base filters.
    if (typeCacheRef.current.baseKey !== exploreBaseKey) {
      typeCacheRef.current = { baseKey: exploreBaseKey, allLoaded: false, byType: new Map() };
    }
    const cache = typeCacheRef.current;
    const exactCached = cache.byType.get(tiposKey);
    const allCached = cache.allLoaded ? cache.byType.get('') : undefined;
    if (exactCached) {
      setFetched(exactCached);
      setLoading(false);
    } else if (allCached) {
      const subset = tipos.length === 0
        ? allCached
        : allCached.filter((person) => person.modelType && tipos.includes(person.modelType));
      cache.byType.set(tiposKey, subset);
      setFetched(subset);
      setLoading(false);
    } else {
      setLoading(true);
    }

    const runFetch = () => {
      swayApi
        .people({
          city: picked,
          sector: cityHasSectors(picked) ? sector : '',
          kind: 'acompanante',
          explore: true,
          tipos,
          services,
          soloConversar: soloTalkOnly,
          lugar,
          audiencias,
          idiomas,
          attrs,
          ageMin,
          ageMax: ageMax >= EXPLORE_AGE_CEIL ? 99 : ageMax,
          usePrefs: false,
        }, mode, controller.signal)
        .then((data) => {
          if (controller.signal.aborted) return;
          const list = data.people.filter((person) => person.profileKind === 'acompanante');
          if (typeCacheRef.current.baseKey === exploreBaseKey) {
            typeCacheRef.current.byType.set(tiposKey, list);
            if (tiposKey === '') typeCacheRef.current.allLoaded = true;
          }
          setFetched(list);
          setLoading(false);
        })
        .catch(() => {
          if (controller.signal.aborted) return;
          setFetched([]);
          setLoading(false);
        });
    };

    // Only debounce when dragging the age slider; tipo / wantTypes and chip toggles fire immediately.
    if (ageChanged) {
      const timer = window.setTimeout(runFetch, 90);
      return () => {
        window.clearTimeout(timer);
        controller.abort();
      };
    }
    runFetch();
    return () => {
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exploreBaseKey, tiposKey]);
  const toggleService = (service: string) =>
    setServices((list) => (list.includes(service) ? list.filter((item) => item !== service) : [...list, service]));
  const otherPicked = services.filter((service) => (EXPLORE_OTHER_SERVICES as readonly string[]).includes(service));
  const statusFilters = [
    { key: 'online', label: 'En línea', on: onlineOnly, toggle: () => setOnlineOnly((on) => !on), dot: 'bg-[#3ddc84]' },
    { key: 'available', label: 'Disponible', on: availableOnly, toggle: () => setAvailableOnly((on) => !on), dot: 'bg-[#f0c9a6]' },
    { key: 'featured', label: 'Destacadas', on: featuredOnly, toggle: () => setFeaturedOnly((on) => !on), dot: '' },
    { key: 'verified', label: 'Verificadas', on: verifiedOnly, toggle: () => setVerifiedOnly((on) => !on), dot: '' },
  ];
  const soloTalkCount = fetched.filter((person) => personSoloTalk(person)).length;
  const sellersCount = fetched.filter((person) => person.sellsContent).length;
  const noviaCount = fetched.filter((person) => person.noviaPorUnDia).length;
  const rascaCount = fetched.filter((person) => person.rascaApproved).length;
  const statusActive = onlineOnly || availableOnly || featuredOnly || verifiedOnly || sellsOnly || noviaOnly || rascaOnly || soloTalkOnly;
  const anyFilter = tipos.length > 0 || services.length > 0 || lugar.length > 0 || audiencias.length > 0 || idiomas.length > 0 || attrsPicked > 0 || ageMin > EXPLORE_AGE_FLOOR || ageMax < EXPLORE_AGE_CEIL || statusActive || Boolean(sector);
  const tightFilter = !loading && people.length === 0
    ? tightestExploreFilter({
        sector,
        tipos,
        services,
        lugar,
        audiencias,
        attrsPicked,
        ageMin,
        ageMax,
        onlineOnly,
        availableOnly,
        featuredOnly,
        verifiedOnly,
        sellsOnly,
        noviaOnly,
        rascaOnly,
        soloTalkOnly,
        near: Boolean(near),
        margin,
      })
    : null;
  // Etiquetas de Apariencia según el tipo filtrado: solo Hombre = masculinas; si hay mezcla, se suman las de ambos.
  const attrGenders: ('f' | 'm')[] = tipos.length === 1 && tipos[0] === 'hombre' ? ['m'] : tipos.length === 0 || tipos.includes('hombre') ? ['f', 'm'] : ['f'];
  const clearFilters = () => {
    setTipos([]);
    setServices([]);
    setLugar([]);
    setAudiencias([]);
    setIdiomas([]);
    setAttrs({});
    setAgeMin(EXPLORE_AGE_FLOOR);
    setAgeMax(EXPLORE_AGE_CEIL);
    setOnlineOnly(false);
    setAvailableOnly(false);
    setFeaturedOnly(false);
    setVerifiedOnly(false);
    setSellsOnly(false);
    setNoviaOnly(false);
    setRascaOnly(false);
    setSoloTalkOnly(false);
    setSector('');
  };
  const chooseCity = (name: string) => {
    const next = cityName(name) || name;
    setPicked(next);
    setQuery(next);
    setSuggesting(false);
    setSector('');
  };
  useEffect(() => {
    const ghost = !viewer || viewer.userLevel === 'fantasma';
    if (!ghost) return;
    const key = 'sway_ghost_banner_views';
    const seen = Number(localStorage.getItem(key) || '0');
    if (seen >= 2) return;
    if (sessionStorage.getItem('sway_ghost_banner_visit') === '1') return;
    sessionStorage.setItem('sway_ghost_banner_visit', '1');
    localStorage.setItem(key, String(seen + 1));
    setGhostBanner(true);
  }, [viewer]);

  useEffect(() => {
    if (ghostBanner || loading || people.length < 10 || exploreScrollDone.current) return;
    if (localStorage.getItem('sway_explore_scroll_hint_v1') === '1') {
      exploreScrollDone.current = true;
      return;
    }
    const card = document.querySelector('[data-explore-card="9"]');
    if (!(card instanceof HTMLElement)) return;
    exploreScrollDone.current = true;
    localStorage.setItem('sway_explore_scroll_hint_v1', '1');
    const scroller = card.closest('main');
    const timer = window.setTimeout(() => {
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      window.setTimeout(() => {
        if (scroller instanceof HTMLElement) scroller.scrollTo({ top: 0, behavior: 'smooth' });
        else window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 1600);
    }, 500);
    return () => window.clearTimeout(timer);
  }, [ghostBanner, loading, people.length]);

  return (
    <div className="relative min-h-full pb-28 md:pb-14 phl:pb-8">
      {ghostBanner && (
        <WelcomeBanner
          kind="fantasma"
          onClose={() => setGhostBanner(false)}
          onRegister={onRegister}
          onExplore={() => setGhostBanner(false)}
        />
      )}
      <div className="relative px-5 pt-5 md:px-8 md:pt-8 phl:px-6 phl:pt-3 lg:mx-auto lg:grid lg:max-w-[88rem] lg:grid-cols-[18.5rem_minmax(0,1fr)] lg:gap-8 xl:grid-cols-[20rem_minmax(0,1fr)] xl:gap-10 xl:px-10">
        <aside className="scrollbar-none lg:sticky lg:top-0 lg:-mt-8 lg:max-h-dvh lg:self-start lg:overflow-y-auto lg:scroll-smooth lg:pb-8 lg:pt-8">
          <SexosferaHeaderBrand className="lg:hidden phl:hidden" />
          <div className="sway-explore-sticky">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="mt-1 font-sway text-[1.7rem] font-medium tracking-[0.03em] text-[#f3ebe3] md:text-[2.4rem] md:leading-none lg:mt-0 phl:mt-0 phl:text-[1.7rem] phl:leading-none">Explorar</h1>
            </div>
            <div className="flex items-center gap-2">
              <LanguageToggle variant="compact" />
              <button
                type="button"
                aria-expanded={filtersOpen}
                onClick={() => setFiltersOpen((open) => !open)}
                className={`sway-chip hidden h-9 gap-1.5 px-3 phl:inline-flex ${filtersOpen || anyFilter ? 'sway-chip-on' : ''}`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.7} />
                Filtros{anyFilter ? ' ·' : ''} {filtersOpen ? '▴' : '▾'}
              </button>
              {onNotify && <NotifyBell unread={noticeUnread} onClick={onNotify} />}
            </div>
          </div>
          <p className="mt-1 text-[0.76rem] leading-snug text-[#f3ebe3]/62 md:text-[0.85rem] phl:hidden">
            Acompañantes por ciudad, servicio y edad. Todo ocurre dentro de Scortsway.
          </p>
          <div className="mt-2 flex items-center gap-2">
            <label className="relative min-w-0 flex-1">
              <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#C17A4A]/55" strokeWidth={1.25} />
              <input
                className="sway-field sway-field-search"
                placeholder="Buscar ciudad"
                value={query}
                autoComplete="off"
                inputMode="search"
                enterKeyHint="search"
                aria-label="Buscar por ciudad"
                onChange={(event) => {
                  const value = event.target.value;
                  setQuery(value);
                  setSuggesting(true);
                  if (!value.trim()) {
                    setPicked('');
                    setSector('');
                  }
                }}
                onFocus={() => setSuggesting(true)}
                onBlur={() => setTimeout(() => setSuggesting(false), 150)}
              />
            </label>
            <button
              type="button"
              aria-pressed={Boolean(near)}
              disabled={locating}
              onClick={toggleNear}
              className={`sway-chip h-[2.75rem] shrink-0 gap-1.5 px-3 ${near ? 'sway-chip-on' : ''}`}
            >
              <LocateFixed className={`h-4 w-4 ${locating ? 'animate-pulse' : ''}`} strokeWidth={1.6} />
              {locating ? 'Ubicando…' : 'Cerca de mí'}
            </button>
          </div>
          </div>
          {(nearNote || near) && (
            <p className={`mt-1.5 text-[0.68rem] leading-snug ${nearNote ? 'text-[#e0b08a]' : 'text-[#f3ebe3]/55'}`}>
              {nearNote || 'Ordenadas de la más cercana a la más lejana. No mostramos distancias ni tu ubicación.'}
            </p>
          )}
          {near && (
            <div className={`mt-1.5 ${tightFilter?.key === 'margin' ? 'sway-filter-hint px-1.5 py-1.5' : ''}`}>
              <p className="text-[0.6rem] tracking-[0.16em] text-[#C17A4A]/80">MARGEN</p>
              <div className="scrollbar-none mt-1 flex gap-1.5 overflow-x-auto md:flex-wrap md:overflow-visible">
                {NEAR_MARGINS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={margin === item.id}
                    onClick={() => setMargin(item.id)}
                    className={`sway-chip shrink-0 ${margin === item.id ? 'sway-chip-on' : ''}`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          )}
          {citySectors.length > 0 && (
            <div className={`mt-1.5 ${tightFilter?.key === 'sector' ? 'sway-filter-hint px-1.5 py-1.5' : ''}`}>
              <p className="text-[0.6rem] tracking-[0.16em] text-[#C17A4A]/80">SECTOR / ZONA</p>
              <div className="scrollbar-none mt-1 flex gap-1.5 overflow-x-auto md:flex-wrap md:overflow-visible">
                <button
                  type="button"
                  aria-pressed={!sector}
                  onClick={() => setSector('')}
                  className={`sway-chip shrink-0 ${!sector ? 'sway-chip-on' : ''}`}
                >
                  Toda la ciudad
                </button>
                {citySectors.map((name) => (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={sector === name}
                    onClick={() => setSector(name)}
                    className={`sway-chip shrink-0 ${sector === name ? 'sway-chip-on' : ''}`}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>
          )}
          {suggesting && suggestions.length > 0 && (
            <div className="sway-card mt-1.5 overflow-hidden rounded-[1rem]">
              {suggestions.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => chooseCity(name)}
                  className="block w-full border-b border-[#b0947a]/10 px-4 py-2.5 text-left font-sway text-[1.05rem] text-[#f3ebe3] last:border-0"
                >
                  {name}
                </button>
              ))}
            </div>
          )}
          <div className={`sway-explore-main mt-2 space-y-1.5 ${tightFilter && ['solo', 'sells', 'novia', 'rasca'].includes(tightFilter.key) ? 'sway-filter-hint' : ''}`} role="group" aria-label="Opciones principales">
            <p className="text-[0.6rem] tracking-[0.16em] text-[#C17A4A]/80">OPCIONES PRINCIPALES</p>
            <ExploreMainToggle
              on={soloTalkOnly}
              onToggle={() => (soloTalkOnly ? setSoloTalkOnly(false) : setMainExplain('solo'))}
              icon={<MessagesSquare className="h-4 w-4 shrink-0 text-[#C17A4A]" strokeWidth={1.8} />}
              title="Solo conversar"
              hint={soloTalkOnly ? 'Activo · toca para desactivar' : `Conversación, sin otros servicios · ${soloTalkCount}`}
            />
            <ExploreMainToggle
              on={sellsOnly}
              onToggle={() => (sellsOnly ? setSellsOnly(false) : setMainExplain('sells'))}
              icon={<Images className="h-4 w-4 shrink-0 text-[#C17A4A]" strokeWidth={1.8} />}
              title="Creadoras de contenido"
              hint={sellsOnly ? 'Activo · toca para desactivar' : `Fotos y videos en su perfil · ${sellersCount}`}
            />
            <ExploreMainToggle
              on={noviaOnly}
              onToggle={() => (noviaOnly ? setNoviaOnly(false) : setMainExplain('novia'))}
              icon={<Heart className="h-4 w-4 shrink-0 text-[#C17A4A]" strokeWidth={1.8} />}
              title={NOVIA_POR_UN_DIA_LABEL}
              hint={noviaOnly ? 'Activo · toca para desactivar' : `Acompañamiento con precio y descripción · ${noviaCount}`}
            />
            <ExploreMainToggle
              on={rascaOnly}
              onToggle={() => (rascaOnly ? setRascaOnly(false) : setMainExplain('rasca'))}
              icon={<Hand className="h-4 w-4 shrink-0 text-[#C17A4A]" strokeWidth={1.8} />}
              title={RASCA_LABEL}
              hint={rascaOnly ? 'Activo · toca para desactivar' : `Cuidado, higiene y consentimiento · ${rascaCount}`}
            />
          </div>
          {mainExplain && (
            <ExploreMainExplain
              option={mainExplain}
              icon={
                mainExplain === 'solo' ? (
                  <MessagesSquare className="h-4 w-4 text-[#C17A4A]" strokeWidth={1.8} />
                ) : mainExplain === 'sells' ? (
                  <Images className="h-4 w-4 text-[#C17A4A]" strokeWidth={1.8} />
                ) : mainExplain === 'novia' ? (
                  <Heart className="h-4 w-4 text-[#C17A4A]" strokeWidth={1.8} />
                ) : (
                  <Hand className="h-4 w-4 text-[#C17A4A]" strokeWidth={1.8} />
                )
              }
              onConfirm={() => {
                if (mainExplain === 'solo') setSoloTalkOnly(true);
                else if (mainExplain === 'sells') setSellsOnly(true);
                else if (mainExplain === 'novia') setNoviaOnly(true);
                else setRascaOnly(true);
                setMainExplain(null);
              }}
              onClose={() => setMainExplain(null)}
            />
          )}
          {mode === 'super' && <AdminTokensPanel />}
          {mode === 'super' && <BreBAdminPanel />}
          {mode === 'super' && <RascaReviewQueue />}
          {mode === 'super' && <VerifyReviewQueue />}
          {mode === 'super' && <WhatsappReviewQueue />}
          <div className={filtersOpen ? '' : 'phl:hidden'}>
          <div className={`mt-2 flex items-baseline justify-between gap-2 ${tightFilter?.key === 'tipo' ? 'sway-filter-hint px-1.5 py-1' : ''}`}>
            <p className="text-[0.6rem] tracking-[0.16em] text-[#C17A4A]/80">TIPO DE ACOMPAÑANTE</p>
            {prefTypes.length > 0 && wantKey && tipos.join(',') === prefTypes.join(',') && (
              <p className="truncate text-[0.62rem] text-[#f3ebe3]/55">Según «Qué quiero ver»</p>
            )}
          </div>
          <div className="scrollbar-none mt-1 flex gap-1.5 overflow-x-auto md:flex-wrap md:overflow-visible">
            {MODEL_TYPES.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={tipos.includes(id)}
                onClick={() => toggleTipo(id)}
                className={`sway-chip sway-chip-sm shrink-0 ${tipos.includes(id) ? 'sway-chip-on' : ''}`}
              >
                {MODEL_TYPE_LABELS[id]}
              </button>
            ))}
            <button type="button" aria-pressed={tipos.length === 0} onClick={() => setTipos([])} className={`sway-chip sway-chip-sm shrink-0 ${tipos.length === 0 ? 'sway-chip-on' : ''}`}>
              Todas
            </button>
          </div>
          <p className={`mt-2 text-[0.6rem] tracking-[0.16em] text-[#C17A4A]/80 ${tightFilter?.key === 'services' ? 'sway-filter-hint px-1.5 py-1' : ''}`}>SERVICIOS</p>
          <div className="scrollbar-none mt-1 flex gap-1.5 overflow-x-auto md:flex-wrap md:overflow-visible">
            {EXPLORE_MAIN_SERVICES.map((service) => (
              <button
                key={service}
                type="button"
                aria-pressed={services.includes(service)}
                onClick={() => toggleService(service)}
                className={`sway-chip sway-chip-sm shrink-0 ${services.includes(service) ? 'sway-chip-on' : ''}`}
              >
                {service}
              </button>
            ))}
            <button
              type="button"
              aria-expanded={othersOpen}
              onClick={() => setOthersOpen((open) => !open)}
              className={`sway-chip sway-chip-sm shrink-0 ${othersOpen || otherPicked.length > 0 ? 'sway-chip-on' : ''}`}
            >
              Otros{otherPicked.length > 0 ? ` · ${otherPicked.length}` : ''} {othersOpen ? '▴' : '▾'}
            </button>
          </div>
          {othersOpen && (
            <div className="mt-2 flex flex-wrap gap-1.5 rounded-[0.7rem] border border-[#b0947a]/15 bg-[#16120f]/70 p-2">
              {EXPLORE_OTHER_SERVICES.map((service) => (
                <button
                  key={service}
                  type="button"
                  aria-pressed={services.includes(service)}
                  onClick={() => toggleService(service)}
                  className={`sway-chip px-2.5 py-1 text-[0.76rem] ${services.includes(service) ? 'sway-chip-on' : ''}`}
                >
                  {service}
                </button>
              ))}
            </div>
          )}
          <p className={`mt-2 text-[0.6rem] tracking-[0.16em] text-[#C17A4A]/80 ${tightFilter?.key === 'lugar' ? 'sway-filter-hint px-1.5 py-1' : ''}`}>LUGAR</p>
          <div className="scrollbar-none mt-1 flex gap-1.5 overflow-x-auto md:flex-wrap md:overflow-visible">
            {SERVICE_PLACES.map((place) => (
              <button
                key={place}
                type="button"
                aria-pressed={lugar.includes(place)}
                onClick={() => setLugar((list) => (list.includes(place) ? list.filter((item) => item !== place) : [...list, place]))}
                className={`sway-chip sway-chip-sm shrink-0 ${lugar.includes(place) ? 'sway-chip-on' : ''}`}
              >
                {SERVICE_PLACE_LABELS[place]}
              </button>
            ))}
          </div>
          <p className={`mt-2 text-[0.6rem] tracking-[0.16em] text-[#C17A4A]/80 ${tightFilter?.key === 'audiencias' ? 'sway-filter-hint px-1.5 py-1' : ''}`}>PRESTA SERVICIO A</p>
          <div className="scrollbar-none mt-1 flex gap-1.5 overflow-x-auto md:flex-wrap md:overflow-visible">
            {SERVICE_AUDIENCES.map((aud) => (
              <button
                key={aud}
                type="button"
                aria-pressed={audiencias.includes(aud)}
                onClick={() => setAudiencias((list) => (list.includes(aud) ? list.filter((item) => item !== aud) : [...list, aud]))}
                className={`sway-chip sway-chip-sm shrink-0 ${audiencias.includes(aud) ? 'sway-chip-on' : ''}`}
              >
                {SERVICE_AUDIENCE_LABELS[aud]}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[0.6rem] tracking-[0.16em] text-[#C17A4A]/80">IDIOMAS (BILINGÜE)</p>
          <div className="scrollbar-none mt-1 flex gap-1.5 overflow-x-auto md:flex-wrap md:overflow-visible">
            {MODEL_LANGUAGES.map((lang) => (
              <button
                key={lang}
                type="button"
                aria-pressed={idiomas.includes(lang)}
                onClick={() => setIdiomas((list) => (list.includes(lang) ? list.filter((item) => item !== lang) : [...list, lang]))}
                className={`sway-chip sway-chip-sm shrink-0 ${idiomas.includes(lang) ? 'sway-chip-on' : ''}`}
              >
                {lang}
              </button>
            ))}
          </div>
          <p className={`mt-2 text-[0.6rem] tracking-[0.16em] text-[#C17A4A]/80 ${tightFilter && ['online', 'available', 'featured', 'verified'].includes(tightFilter.key) ? 'sway-filter-hint px-1.5 py-1' : ''}`}>ESTADO</p>
          <div className="scrollbar-none mt-1 flex gap-1.5 overflow-x-auto md:flex-wrap md:overflow-visible">
            {statusFilters.map((item) => (
              <button
                key={item.key}
                type="button"
                aria-pressed={item.on}
                onClick={item.toggle}
                className={`sway-chip sway-chip-sm inline-flex shrink-0 items-center gap-1.5 ${item.on ? 'sway-chip-on' : ''}`}
              >
                {item.dot && <span className={`h-1.5 w-1.5 rounded-full ${item.dot}`} aria-hidden />}
                {item.label}
              </button>
            ))}
          </div>
          <AgeRangeSlider
            min={ageMin}
            max={ageMax}
            onChange={(lo, hi) => {
              setAgeMin(lo);
              setAgeMax(hi);
            }}
          />
          <button
            type="button"
            aria-expanded={moreOpen}
            onClick={() => setMoreOpen((open) => !open)}
            className={`sway-chip mt-2 flex w-full items-center justify-between gap-2 px-3 py-1.5 ${moreOpen || attrsPicked > 0 ? 'sway-chip-on' : ''} ${tightFilter?.key === 'attrs' ? 'sway-filter-hint' : ''}`}
          >
            <span className="inline-flex items-center gap-1.5">
              <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.7} />
              Más filtros · Apariencia{attrsPicked > 0 ? ` · ${attrsPicked}` : ''}
            </span>
            <span aria-hidden>{moreOpen ? '▴' : '▾'}</span>
          </button>
          {moreOpen && (
            <div className="mt-2 space-y-2.5 rounded-[0.7rem] border border-[#b0947a]/15 bg-[#16120f]/70 p-2.5">
              {ATTRIBUTE_KEYS.map((key) => {
                const labelGender = attrGenders.length === 1 ? attrGenders[0] : 'f';
                const options = attrGenders
                  .flatMap((gender) => attributeOptionsFor(key, gender))
                  .filter((option, index, list) => list.findIndex((item) => item.id === option.id) === index);
                const picked = attrs[key] || [];
                return (
                  <div key={key}>
                    <p className="text-[0.58rem] tracking-[0.16em] text-[#d8c4a8]/65">{ATTRIBUTE_LABELS[key].toUpperCase()}</p>
                    <div className="mt-1 flex flex-wrap gap-1.5" role="group" aria-label={ATTRIBUTE_LABELS[key]}>
                      {options.map((option) => (
                        <button
                          key={option.id}
                          type="button"
                          aria-pressed={picked.includes(option.id)}
                          onClick={() => toggleAttr(key, option.id)}
                          className={`sway-chip px-2.5 py-1 text-[0.74rem] ${picked.includes(option.id) ? 'sway-chip-on' : ''}`}
                        >
                          {attributeOptionLabel(key, option.id, option.only || labelGender).split(' · ')[0]}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
              <p className="text-[0.62rem] leading-snug text-[#f3ebe3]/55">Varias opciones en un atributo suman resultados; entre atributos se combinan.</p>
            </div>
          )}
          </div>
        </aside>
        <section className="min-w-0" aria-label="Resultados">
          <div className="mt-3 flex items-center justify-between gap-2 text-[0.7rem] text-[#f3ebe3]/58 md:text-[0.8rem] phl:mt-2 lg:mt-1 lg:min-h-[2.5rem] lg:border-b lg:border-[#b0947a]/12 lg:pb-3">
            <span className="tabular-nums" aria-live="polite">
              <span className="mr-2 hidden font-sway text-[1.35rem] text-[#f3ebe3] lg:inline">{near ? 'Cerca de ti' : picked || 'Todas las ciudades'}</span>
              {companionCountLabel(people.length)}
              {loading && <span className="ml-1.5 text-[#C17A4A]/70">{people.length === 0 ? '· buscando' : '· actualizando'}</span>}
            </span>
            {anyFilter && (
              <button type="button" onClick={clearFilters} className="text-[#C17A4A]">
                Quitar filtros
              </button>
            )}
          </div>
          <div
            className={`mt-2 space-y-2.5 transition-opacity duration-150 md:mt-3 md:grid md:grid-cols-3 md:gap-3.5 md:space-y-0 phl:mt-2 phl:grid phl:grid-cols-2 phl:gap-3 phl:space-y-0 lg:grid-cols-2 xl:grid-cols-3 xl:gap-4 2xl:grid-cols-4 ${
              loading && people.length > 0 ? 'opacity-70' : ''
            }`}
          >
            {!loading && people.length === 0 && (
              <div className="sway-card rounded-[0.9rem] px-5 py-8 text-center md:col-span-full md:py-12 phl:col-span-full phl:py-8">
                <p className="font-sway text-lg text-[#f3ebe3]/70 md:text-2xl">No hay resultados con estos filtros. Prueba quitando uno o más.</p>
                {tightFilter && (
                  <p className="mt-1.5 text-[0.8rem] text-[#e0b08a]">El más restrictivo ahora: {tightFilter.label}.</p>
                )}
              </div>
            )}
            {people.map((person, index) => (
              <div key={person.id} data-explore-card={index}>
                <Card person={person} viewer={viewer} onOpen={() => onOpen(person.id)} />
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

const EXPLORE_AGE_FLOOR = 18;
const EXPLORE_AGE_CEIL = 70;

/** Fill between two native-range thumbs: thumb centres travel inside half a thumb (1.15rem) from each edge. */
function rangeFillStyle(leftPct: number, rightPct: number): React.CSSProperties {
  return {
    left: `calc(0.575rem + (100% - 1.15rem) * ${leftPct / 100})`,
    right: `calc(0.575rem + (100% - 1.15rem) * ${(100 - rightPct) / 100})`,
  };
}

/** Explorar · Edad: rango ajustable con dos tiradores (18 – 70+). */
function AgeRangeSlider({ min, max, onChange }: { min: number; max: number; onChange: (min: number, max: number) => void }) {
  const span = EXPLORE_AGE_CEIL - EXPLORE_AGE_FLOOR;
  const left = ((min - EXPLORE_AGE_FLOOR) / span) * 100;
  const right = ((max - EXPLORE_AGE_FLOOR) / span) * 100;
  const full = min <= EXPLORE_AGE_FLOOR && max >= EXPLORE_AGE_CEIL;
  return (
    <div className="mt-2">
      <div className="flex items-baseline justify-between">
        <p className="text-[0.6rem] tracking-[0.16em] text-[#C17A4A]/80">EDAD</p>
        <p className="font-sway text-[0.95rem] tabular-nums text-[#f3ebe3]">
          {min} – {max >= EXPLORE_AGE_CEIL ? `${EXPLORE_AGE_CEIL}+` : max} años
          {!full && (
            <button
              type="button"
              onClick={() => onChange(EXPLORE_AGE_FLOOR, EXPLORE_AGE_CEIL)}
              className="ml-2 text-[0.68rem] tracking-[0.04em] text-[#f3ebe3]/74 underline-offset-2 hover:underline"
            >
              Todas
            </button>
          )}
        </p>
      </div>
      <div className="sway-range mt-1">
        <div className="sway-range-track" />
        <div className="sway-range-fill" style={rangeFillStyle(left, right)} />
        <input
          type="range"
          min={EXPLORE_AGE_FLOOR}
          max={EXPLORE_AGE_CEIL}
          step={1}
          value={min}
          aria-label="Edad mínima"
          style={{ zIndex: min >= EXPLORE_AGE_CEIL - 1 ? 3 : 2 }}
          onChange={(event) => onChange(Math.min(Number(event.target.value), max - 1), max)}
        />
        <input
          type="range"
          min={EXPLORE_AGE_FLOOR}
          max={EXPLORE_AGE_CEIL}
          step={1}
          value={max}
          aria-label="Edad máxima"
          style={{ zIndex: 2 }}
          onChange={(event) => onChange(min, Math.max(Number(event.target.value), min + 1))}
        />
      </div>
      <div className="flex justify-between text-[0.6rem] text-[#f3ebe3]/32">
        <span>{EXPLORE_AGE_FLOOR}</span>
        <span>{EXPLORE_AGE_CEIL}+</span>
      </div>
    </div>
  );
}

function Pill({ on, onClick, children, compact = false }: { on: boolean; onClick: () => void; children: React.ReactNode; compact?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`sway-chip shrink-0 font-sway tracking-[0.03em] ${
        compact ? 'px-3 py-1 text-[0.88rem]' : 'px-3.5 py-1.5 text-[0.95rem]'
      } ${on ? 'sway-chip-on' : ''}`}
    >
      {children}
    </button>
  );
}

/** «Novia por un día»: caja destacada en la tarjeta, igual de visible que Solo conversar. */
function NoviaOfferBox({ compact = false, price }: { compact?: boolean; price?: number }) {
  return (
    <div
      className={`sway-offer flex items-center gap-2 rounded-[0.55rem] ${
        compact ? 'mt-2 px-2 py-1.5' : 'px-3 py-2.5'
      }`}
    >
      <Heart className={`${compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} shrink-0 text-[#f0c9a6]`} strokeWidth={1.7} />
      <span className="min-w-0">
        <span className={`block font-medium leading-tight text-[#f6dcc4] ${compact ? 'text-[0.72rem]' : 'text-[0.86rem]'}`}>{NOVIA_POR_UN_DIA_LABEL}</span>
        <span className={`block leading-snug text-[#f3ebe3]/55 ${compact ? 'text-[0.6rem]' : 'text-[0.7rem]'}`}>
          {price ? `Oferta · ${noviaPriceLabel(price)}` : 'Oferta con precio y descripción'}
        </span>
      </span>
    </div>
  );
}

/** «Solo conversar»: caja destacada (tarjeta y perfil), nunca un tag más. */
function SoloTalkBox({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`sway-offer flex items-center gap-2 rounded-[0.55rem] ${
        compact ? 'mt-2 px-2 py-1.5' : 'px-3 py-2.5'
      }`}
    >
      <MessagesSquare className={`${compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} shrink-0 text-[#f0c9a6]`} strokeWidth={1.7} />
      <span className="min-w-0">
        <span className={`block font-medium leading-tight text-[#f6dcc4] ${compact ? 'text-[0.72rem]' : 'text-[0.86rem]'}`}>Solo conversar</span>
        <span className={`block leading-snug text-[#f3ebe3]/55 ${compact ? 'text-[0.6rem]' : 'text-[0.7rem]'}`}>Solo ofrece conversación, sin otros servicios.</span>
      </span>
    </div>
  );
}

function Card({ person, viewer, onOpen }: { person: SwayPerson; viewer?: SwayPerson | null; onOpen: () => void; showAffinityLabel?: boolean }) {
  const [failed, setFailed] = useState(false);
  const type = MODEL_TYPE_LABELS[parseModelType(person.modelType, person.profileType)];
  // «Solo conversar» no es un tag: es un modo y se muestra como caja propia.
  const soloTalk = personSoloTalk(person);
  const tags = soloTalk ? [] : (person.services || []).slice(0, MAX_SERVICE_TAGS);
  const community = person.verifiedUsers || (person.communityCount || 0) > 0;
  const places = person.places || [];
  const gender = attributeGender(person.modelType);
  const featuredAttrs = normalizeFeaturedAttrs(person.featuredAttrs, person.attributes || {});
  const [photoOpen, setPhotoOpen] = useState(false);
  const hasPhoto = Boolean(person.photo) && !failed;
  // Sin tarifa en la tarjeta: se ve al abrir el perfil. La foto abre a pantalla completa; el resto abre el perfil.
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onOpen();
        }
      }}
      aria-label={`Abrir perfil de ${person.alias}`}
      className={`sway-model-card w-full cursor-pointer overflow-hidden rounded-[0.9rem] text-left md:h-full md:rounded-[1.05rem] phl:h-full ${person.featured ? 'sway-model-card--featured' : ''}`}
    >
      <div className="flex items-stretch gap-3 md:h-full md:flex-col md:gap-0 phl:h-full phl:flex-row phl:gap-2.5">
        <button
          type="button"
          disabled={!hasPhoto}
          onClick={(event) => {
            event.stopPropagation();
            setPhotoOpen(true);
          }}
          aria-label={`Ver foto de ${person.alias} a pantalla completa`}
          className="group relative min-h-[10.25rem] w-[8.5rem] shrink-0 overflow-hidden bg-[#1a1512] disabled:cursor-pointer md:aspect-[4/5] md:min-h-0 md:w-full phl:aspect-auto phl:min-h-[8.75rem] phl:w-[clamp(5.75rem,13vw,7rem)]"
        >
          {hasPhoto ? (
            <img src={person.photo} alt="" onError={() => setFailed(true)} className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
          ) : (
            <span className="absolute inset-0 flex items-center justify-center font-sway text-3xl text-[#C17A4A]">
              {person.alias.slice(0, 1) || '?'}
            </span>
          )}
          {person.featured && (
            <span className="absolute left-1.5 top-1.5 rounded-[0.3rem] bg-[#C17A4A] px-1.5 py-0.5 text-[0.55rem] font-medium tracking-[0.12em] text-[#16110d]">
              DESTACADA
            </span>
          )}
          {hasPhoto && (
            <span className="absolute bottom-1.5 right-1.5 rounded-[0.3rem] bg-[#0c0c0c]/60 p-1 text-[#f3ebe3] backdrop-blur-sm" aria-hidden>
              <Maximize2 className="h-3 w-3" strokeWidth={1.8} />
            </span>
          )}
        </button>
        <div className="min-w-0 flex-1 py-2.5 pr-3 md:px-3.5 md:pb-3.5 md:pt-3 phl:py-2.5 phl:pl-0 phl:pr-2.5">
          <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <p className={`sway-name max-w-full shrink-0 truncate font-sway text-[1.3rem] leading-tight md:text-[1.4rem] phl:text-[1.25rem] ${nickToneClass(person.nickTone) || 'text-[#f3ebe3]'}`}>{person.alias}</p>
            {person.sellsContent && (
              <span
                title="Vende contenido: tiene publicaciones Solo Fans o Exclusivas"
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-[0.3rem] border border-[#C17A4A]/55 bg-[#C17A4A]/15 px-1.5 py-0.5 text-[0.58rem] font-medium tracking-[0.03em] text-[#f0c9a6]"
              >
                <Lock className="h-2.5 w-2.5" strokeWidth={2} aria-hidden />
                Venta de contenido
              </span>
            )}
            {person.rascaApproved && <RascaBadge />}
          </div>
          <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[0.76rem] text-[#f3ebe3]/68">
            <span className="shrink-0 text-[#C17A4A]">{type}</span>
            <span className="text-[#f3ebe3]/38">·</span>
            <span className="truncate">{placeOnCard(person)}</span>
            <span className="text-[#f3ebe3]/38">·</span>
            <span className="shrink-0 tabular-nums">{ageRange(person)}</span>
          </p>
          {places.length > 0 && (
            <p className="mt-1 flex min-w-0 items-center gap-1 text-[0.7rem] text-[#f3ebe3]/62">
              <MapPin className="h-3 w-3 shrink-0 text-[#C17A4A]/80" strokeWidth={1.6} />
              <span className="truncate">{places.map((place) => SERVICE_PLACE_LABELS[place]).join(' · ')}</span>
            </p>
          )}
          {(person.online || person.available) && (
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {person.online && (
                <span className="inline-flex items-center gap-1 rounded-[0.3rem] border border-[#3ddc84]/35 bg-[#3ddc84]/10 px-1.5 py-0.5 text-[0.64rem] tracking-[0.04em] text-[#9fe3b8]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#3ddc84]" aria-hidden />
                  En línea
                </span>
              )}
              {person.available && (
                <span className="inline-flex items-center gap-1 rounded-[0.3rem] border border-[#f0c9a6]/40 bg-[#f0c9a6]/10 px-1.5 py-0.5 text-[0.64rem] tracking-[0.04em] text-[#f6dcc4]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#f0c9a6]" aria-hidden />
                  Disponible
                </span>
              )}
            </div>
          )}
          {soloTalk && <SoloTalkBox compact />}
          {person.noviaPorUnDia && <NoviaOfferBox compact price={person.noviaPrice} />}
          {person.rascaApproved && <RascaOfferBox compact price={person.rascaPrice} />}
          {tags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-0.5 rounded-[0.3rem] border border-[#C17A4A]/30 bg-[#C17A4A]/8 px-1.5 py-0.5 text-[0.66rem] text-[#e6c4a8]"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
          {featuredAttrs.length > 0 && (
            <div className="mt-1.5 flex min-w-0 gap-1.5" aria-label="Atributos destacados">
              {featuredAttrs.map((key) => (
                <span
                  key={key}
                  title={ATTRIBUTE_LABELS[key]}
                  className="min-w-0 truncate rounded-[0.3rem] border border-[#b0947a]/28 bg-[#16120f]/70 px-1.5 py-0.5 text-[0.64rem] text-[#f3ebe3]/72"
                >
                  {attributeChipLabel(key, person.attributes?.[key] || '', gender)}
                </span>
              ))}
            </div>
          )}
          {(person.verifiedApp || community) && (
            <div className="mt-2 flex flex-wrap gap-x-2.5 gap-y-1 text-[0.62rem] tracking-[0.02em]">
              {person.verifiedApp && (
                <span className="inline-flex items-center gap-1 text-[#e0a77c]" title="Verificación oficial de Scortsway">
                  <BadgeCheck className="h-3 w-3" strokeWidth={1.6} />
                  Verificada
                </span>
              )}
              {community && (
                <span className="inline-flex items-center gap-1 text-[#e6c4a8]/85" title="Verificada por la comunidad">
                  <Users className="h-3 w-3" strokeWidth={1.6} />
                  Verificada por la comunidad
                </span>
              )}
            </div>
          )}
        </div>
      </div>
      {photoOpen && hasPhoto && (
        // The viewer is portaled, but React events still bubble to the card: keep them from opening the profile.
        <div onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
          <MediaFullscreenViewer
            items={[{ url: person.photo, kind: 'image' }]}
            label={person.alias}
            onClose={() => setPhotoOpen(false)}
            footer={
              <button
                type="button"
                onClick={() => {
                  setPhotoOpen(false);
                  onOpen();
                }}
                className="mx-auto block rounded-[0.6rem] bg-[#C17A4A] px-5 py-2.5 text-sm font-medium text-[#16110d]"
              >
                Ver perfil de {person.alias}
              </button>
            }
          />
        </div>
      )}
    </div>
  );
}

/**
 * Own model profile: «En línea» y «Disponible». En línea se ve solo si está encendido Y hubo actividad reciente;
 * con cualquiera de los dos apagado baja en Explorar.
 */
function ModelStatusToggles({ person, onSaved }: { person: SwayPerson; onSaved: (profile: SwayPerson) => void }) {
  const [busy, setBusy] = useState<'' | 'online' | 'available'>('');
  const [note, setNote] = useState('');
  const onlineOn = person.onlineToggle !== false;
  const availableOn = Boolean(person.available);
  const flip = async (key: 'online' | 'available', next: boolean) => {
    if (busy) return;
    setBusy(key);
    setNote('');
    try {
      const result = await swayApi.setStatus({ [key]: next });
      onSaved(result.profile);
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo actualizar.');
    } finally {
      setBusy('');
    }
  };
  const row = (key: 'online' | 'available', label: string, hint: string, on: boolean) => (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className={`inline-flex items-center gap-1.5 font-sway text-[1.05rem] leading-tight ${on ? 'text-[#f3ebe3]' : 'text-[#f3ebe3]/55'}`}>
          <span className={`h-1.5 w-1.5 rounded-full ${on ? (key === 'online' ? 'bg-[#3ddc84]' : 'bg-[#f0c9a6]') : 'bg-[#f3ebe3]/25'}`} aria-hidden />
          {label}
        </p>
        <p className="mt-0.5 text-[0.7rem] leading-snug text-[#f3ebe3]/72">{hint}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        disabled={Boolean(busy)}
        onClick={() => void flip(key, !on)}
        className={`relative h-7 w-12 shrink-0 rounded-[0.5rem] border transition-colors disabled:opacity-50 ${
          on ? 'border-[#C17A4A] bg-[#C17A4A]/25' : 'border-[#b0947a]/30 bg-[#16120f]'
        }`}
      >
        <span className={`absolute top-0.5 h-5 w-5 rounded-[0.35rem] transition-all ${on ? 'left-6 bg-[#C17A4A]' : 'left-0.5 bg-[#f3ebe3]/35'}`} />
      </button>
    </div>
  );
  return (
    <div className="sway-card mt-4 space-y-3 rounded-[0.95rem] px-4 py-3.5">
      <p className="text-[0.68rem] tracking-[0.12em] text-[#C17A4A]/80">TU ESTADO EN EXPLORAR</p>
      {row('online', 'En línea', onlineOn ? (person.online ? 'Apareces En línea ahora.' : 'Se mostrará mientras uses la app.') : 'Oculto: no apareces En línea.', onlineOn)}
      {row('available', 'Disponible', availableOn ? 'Apareces Disponible para servicios.' : 'Apagado: bajas en el orden de Explorar.', availableOn)}
      <p className="text-[0.66rem] leading-snug text-[#f3ebe3]/38">Primero salen las destacadas, luego quienes están En línea y Disponible.</p>
      {note && <p className="text-[0.74rem] text-[#e0b08a]">{note}</p>}
    </div>
  );
}

/** Cabecera del perfil propio: interruptor deslizante «Disponible». */
function HeaderAvailableSwitch({ person, onSaved }: { person: SwayPerson; onSaved: (profile: SwayPerson) => void }) {
  const [busy, setBusy] = useState(false);
  const on = Boolean(person.available);
  const flip = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const result = await swayApi.setStatus({ available: !on });
      onSaved(result.profile);
    } catch {
      /* the switch simply stays as it was */
    } finally {
      setBusy(false);
    }
  };
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label="Disponible"
      disabled={busy}
      onClick={() => void flip()}
      className={`inline-flex h-7 items-center gap-2 rounded-[0.5rem] border pl-2 pr-1 text-[0.7rem] tracking-[0.04em] transition-colors disabled:opacity-60 ${
        on ? 'border-[#C17A4A] bg-[#C17A4A]/18 text-[#f6dcc4]' : 'border-[#b0947a]/30 bg-[#16120f]/85 text-[#f3ebe3]/55'
      }`}
    >
      Disponible
      <span className={`relative h-5 w-9 rounded-[0.35rem] ${on ? 'bg-[#C17A4A]/45' : 'bg-[#f3ebe3]/10'}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-[0.3rem] transition-all ${on ? 'left-[1.15rem] bg-[#C17A4A]' : 'left-0.5 bg-[#f3ebe3]/40'}`} />
      </span>
    </button>
  );
}

/** Hoja a pantalla completa para las secciones de Ajustes de la creadora. */
function CreatorSheet({ title, kicker, onClose, children }: { title: string; kicker?: string; onClose: () => void; children: React.ReactNode }) {
  const sheet = (
    <div className="fixed inset-0 z-[125] flex justify-center bg-black/70 backdrop-blur-[3px] md:items-center md:p-8 phl:items-center phl:p-2" role="dialog" aria-modal="true" aria-label={title}>
      <div className="flex h-full w-full max-w-md flex-col bg-[#0f0d0c] md:h-auto md:max-h-[min(52rem,calc(100dvh-4rem))] md:max-w-xl md:overflow-hidden md:rounded-[1.35rem] md:border md:border-[#b0947a]/22 md:shadow-[0_30px_80px_rgba(0,0,0,0.6)] phl:h-auto phl:max-h-[calc(100dvh-1rem)] phl:max-w-xl phl:overflow-hidden phl:rounded-[1.1rem] phl:border phl:border-[#b0947a]/22">
        <div className="flex items-center justify-between gap-3 border-b border-[#b0947a]/15 px-5 py-4">
          <div className="min-w-0">
            {kicker && <p className="text-[0.62rem] tracking-[0.16em] text-[#C17A4A]/85">{kicker}</p>}
            <p className="truncate font-sway text-[1.45rem] leading-tight text-[#f3ebe3]">{title}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="rounded-[0.5rem] border border-[#b0947a]/28 p-2 text-[#f3ebe3]/75">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-10 pt-1">{children}</div>
      </div>
    </div>
  );
  return typeof document !== 'undefined' ? createPortal(sheet, document.body) : sheet;
}

/**
 * WhatsApp de la creadora: 1) número con formato válido → código de 6 dígitos; 2) confirma el código → verificado;
 * 3) elige quién lo ve. Sin verificar, el botón de WhatsApp sale gris para los visitantes.
 */
function WhatsappSettings({ person, onSaved }: { person: SwayPerson; onSaved: (profile: SwayPerson) => void }) {
  const [number, setNumber] = useState(person.whatsapp || '');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'idle' | 'code'>(person.whatsappPending ? 'code' : 'idle');
  const [devCode, setDevCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [awaitingReview, setAwaitingReview] = useState(Boolean(person.whatsappAwaitingReview));
  const verified = Boolean(person.whatsappVerified);
  const visibility = person.whatsappVisibility === 'publico' || person.whatsappVisibility === 'desactivado' ? person.whatsappVisibility : 'registrados';
  useEffect(() => {
    setAwaitingReview(Boolean(person.whatsappAwaitingReview));
    if (person.whatsappPending) setStep('code');
    else if (!person.whatsappPending) setStep((current) => (person.whatsappAwaitingReview || person.whatsappVerified ? 'idle' : current));
  }, [person.whatsappAwaitingReview, person.whatsappPending, person.whatsappVerified]);
  const run = async (task: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setNote('');
    try {
      await task();
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo completar.');
    } finally {
      setBusy(false);
    }
  };
  const start = () => run(async () => {
    const result = await swayApi.whatsappStart(number);
    onSaved(result.profile);
    setNumber(result.number);
    setCode('');
    if (result.mode === 'manual_review' || result.profile.whatsappAwaitingReview) {
      setDevCode('');
      setAwaitingReview(true);
      setStep('idle');
      setNote(result.message || 'Número guardado. Quedó pendiente de verificación manual.');
      return;
    }
    setAwaitingReview(false);
    setDevCode(result.devCode || '');
    setStep('code');
    setNote(`Te enviamos un código de 6 dígitos para +${result.number}.`);
  });
  const confirm = () => run(async () => {
    const result = await swayApi.whatsappConfirm(code);
    onSaved(result.profile);
    setStep('idle');
    setDevCode('');
    setAwaitingReview(false);
    setNote('WhatsApp verificado.');
  });
  const remove = () => run(async () => {
    const result = await swayApi.whatsappSettings({ remove: true });
    onSaved(result.profile);
    setNumber('');
    setStep('idle');
    setAwaitingReview(false);
    setNote('Número quitado.');
  });
  const setVisibility = (next: 'publico' | 'registrados' | 'desactivado') => run(async () => {
    const result = await swayApi.whatsappSettings({ visibility: next });
    onSaved(result.profile);
  });
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[0.68rem] tracking-[0.12em] text-[#C17A4A]/85">WHATSAPP</p>
        <span
          className={`rounded-[0.35rem] border px-2 py-0.5 text-[0.64rem] tracking-[0.04em] ${
            verified ? 'border-[#3ddc84]/40 bg-[#3ddc84]/10 text-[#9fe3b8]' : awaitingReview ? 'border-[#f0c9a6]/40 text-[#f0c9a6]' : person.whatsappPending ? 'border-[#f0c9a6]/40 text-[#f0c9a6]' : 'border-[#b0947a]/30 text-[#f3ebe3]/76'
          }`}
        >
          {verified ? 'Verificado' : awaitingReview ? 'En revisión' : person.whatsappPending ? 'Falta el código' : person.whatsapp ? 'Sin verificar' : 'Sin número'}
        </span>
      </div>
      <div className="flex gap-2">
        <input
          className="sway-field min-w-0 flex-1"
          inputMode="tel"
          placeholder="Ej. 573001234567"
          aria-label="Número de WhatsApp"
          value={number}
          onChange={(event) => setNumber(event.target.value.replace(/[^\d+ ]/g, '').slice(0, 18))}
        />
        <button type="button" disabled={busy || !number.trim()} onClick={() => void start()} className="sway-chip shrink-0 px-3 disabled:opacity-40">
          {verified && number === person.whatsapp ? 'Cambiar' : awaitingReview ? 'Actualizar' : step === 'code' ? 'Reenviar' : 'Verificar'}
        </button>
      </div>
      {awaitingReview && step !== 'code' && (
        <p className="rounded-[0.7rem] border border-[#C17A4A]/30 bg-[#C17A4A]/6 px-3 py-2.5 text-[0.72rem] text-[#f3ebe3]/78">
          El número quedó guardado. Super Admin lo revisa antes de activar el botón. No hace falta escribir un código.
        </p>
      )}
      {step === 'code' && (
        <div className="rounded-[0.7rem] border border-[#C17A4A]/30 bg-[#C17A4A]/6 px-3 py-2.5">
          <p className="text-[0.72rem] text-[#f3ebe3]/70">Escribe el código de 6 dígitos que llegó a tu WhatsApp.</p>
          {devCode && <p className="mt-1 text-[0.66rem] text-[#f0c9a6]/80">Modo prueba · código: <span className="font-medium tabular-nums">{devCode}</span></p>}
          <div className="mt-2 flex gap-2">
            <input
              className="sway-field min-w-0 flex-1 tracking-[0.3em]"
              inputMode="numeric"
              placeholder="••••••"
              aria-label="Código de verificación"
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
            />
            <button type="button" disabled={busy || code.length !== 6} onClick={() => void confirm()} className="shrink-0 rounded-[0.55rem] bg-[#C17A4A] px-4 text-sm font-medium text-[#16110d] disabled:opacity-40">
              Confirmar
            </button>
          </div>
        </div>
      )}
      <div>
        <p className="mb-1.5 text-[0.68rem] tracking-[0.1em] text-[#f3ebe3]/76">QUIÉN VE TU WHATSAPP</p>
        <div className="grid grid-cols-1 gap-2">
          {(['publico', 'registrados', 'desactivado'] as const).map((id) => (
            <button key={id} type="button" disabled={busy} onClick={() => void setVisibility(id)} className={`sway-chip flex-col items-start py-2 text-left ${visibility === id ? 'sway-chip-on' : ''}`}>
              <span>{WHATSAPP_VISIBILITY_LABELS[id]}</span>
              <span className="mt-0.5 text-[0.62rem] text-[#f3ebe3]/74">
                {id === 'publico' ? 'Lo abre cualquiera, incluso sin cuenta' : id === 'registrados' ? 'Solo usuarios con cuenta' : 'El botón no se muestra'}
              </span>
            </button>
          ))}
        </div>
        {!verified && <p className="mt-1.5 text-[0.68rem] text-[#f3ebe3]/72">Mientras no esté verificado, el botón de WhatsApp sale gris en tu perfil.</p>}
      </div>
      {person.whatsapp && (
        <button type="button" disabled={busy} onClick={() => void remove()} className="text-[0.72rem] text-[#f3ebe3]/74 underline-offset-2 hover:underline">
          Quitar número
        </button>
      )}
      {note && <p className="text-[0.74rem] text-[#e0b08a]">{note}</p>}
    </div>
  );
}

/** Mensaje predefinido (obligatorio): lo recibe quien toca «Pedir información» y quien te escribe por primera vez. */
function InfoMessageEditor({ person, onSaved }: { person: SwayPerson; onSaved: (profile: SwayPerson) => void }) {
  const suggested = useMemo(
    () =>
      suggestedInfoMessageFor({
        services: person.services,
        soloConversar: personSoloTalk(person),
        noviaPorUnDia: person.noviaPorUnDia,
      }),
    [person.services, person.soloConversar, person.noviaPorUnDia],
  );
  const [text, setText] = useState(() => (person.autoReply || '').trim() || suggested);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const trimmed = text.trim();
  const short = trimmed.length < INFO_MESSAGE_MIN;
  const save = async () => {
    if (busy) return;
    if (!trimmed) {
      setError('El mensaje predefinido es obligatorio. Escribe tu respuesta antes de guardar.');
      setNote('');
      return;
    }
    if (short) {
      setError(`El mensaje predefinido es obligatorio (mínimo ${INFO_MESSAGE_MIN} caracteres).`);
      setNote('');
      return;
    }
    setBusy(true);
    setError('');
    setNote('');
    try {
      const result = await swayApi.saveListing({ autoReply: trimmed });
      onSaved(result.profile);
      setNote('Mensaje guardado.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[0.68rem] tracking-[0.12em] text-[#C17A4A]/85">MENSAJE PREDEFINIDO · OBLIGATORIO</p>
        <span className="text-[0.66rem] tabular-nums text-[#f3ebe3]/74">{text.length}/{INFO_MESSAGE_MAX}</span>
      </div>
      <p className="text-[0.76rem] leading-relaxed text-[#f3ebe3]/72">
        Este mensaje lo recibe al instante quien te contacta por primera vez (incluso sin cuenta). Una buena respuesta aumenta las posibilidades de que te escriban o te contraten.
      </p>
      <div className="rounded-[0.7rem] border border-[#C17A4A]/32 bg-[#C17A4A]/[0.08] px-3 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[0.64rem] uppercase tracking-[0.12em] text-[#C17A4A]">Sugerencia según tus servicios</p>
          <button
            type="button"
            onClick={() => {
              setText(suggested);
              setError('');
              setNote('');
            }}
            className="rounded-[0.4rem] border border-[#C17A4A]/55 bg-[#C17A4A]/18 px-2 py-0.5 text-[0.68rem] font-medium text-[#f6dcc4] hover:bg-[#C17A4A]/28"
          >
            Usar sugerencia
          </button>
        </div>
        <p className="mt-1.5 text-[0.76rem] leading-snug text-[#f3ebe3]/82">{suggested}</p>
      </div>
      <textarea
        className={`sway-field h-24 py-2 ${error ? 'border-[#e08b78]/70' : ''}`}
        maxLength={INFO_MESSAGE_MAX}
        placeholder="Hola, gracias por tu interés 💋 Escríbeme y te cuento tarifas, disponibilidad y lo que incluye."
        value={text}
        onChange={(event) => {
          setText(event.target.value.slice(0, INFO_MESSAGE_MAX));
          setError('');
          setNote('');
        }}
      />
      <p className="text-[0.68rem] leading-snug text-[#f3ebe3]/74">
        Es obligatorio y personalizable: edítalo a tu estilo cuando quieras (mín. {INFO_MESSAGE_MIN}, máx. {INFO_MESSAGE_MAX} caracteres).
      </p>
      <button type="button" disabled={busy} onClick={() => void save()} className="h-10 w-full rounded-[0.6rem] bg-[#C17A4A] text-sm font-medium text-[#16110d] disabled:opacity-40">
        {busy ? 'Guardando…' : 'Guardar mensaje'}
      </button>
      {error && <p role="alert" className="text-[0.74rem] text-[#f2a898]">{error}</p>}
      {note && <p className="text-[0.74rem] text-[#9fe3b8]">{note}</p>}
    </div>
  );
}

const INTRO_VIDEO_MAX_MB = 20;
const INTRO_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];

/** Perfil de la modelo: vídeo de presentación reproducible; la dueña ve la invitación a subirlo. */
function IntroVideoBlock({ person, onEdit }: { person: SwayPerson; onEdit?: () => void }) {
  if (!person.introVideo) {
    if (!onEdit) return null;
    return (
      <button
        type="button"
        onClick={onEdit}
        className="group relative z-10 mt-4 flex w-full items-center gap-3.5 overflow-hidden rounded-[0.95rem] border border-[#C17A4A]/45 bg-gradient-to-br from-[#231812] via-[#18120e] to-[#120e0b] p-3.5 text-left shadow-[0_10px_24px_rgba(0,0,0,0.32)] transition-all hover:border-[#C17A4A]/80"
      >
        <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-[0.8rem] border border-[#C17A4A]/50 bg-[#C17A4A]/18 text-[#f0c9a6] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
          <Video className="h-5 w-5 text-[#C17A4A]" strokeWidth={1.8} aria-hidden />
          <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#C17A4A] text-[#16110d] shadow">
            <Play className="ml-0.5 h-2.5 w-2.5 fill-current" aria-hidden />
          </span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="inline-flex items-center gap-1.5 text-[0.6rem] font-semibold uppercase tracking-[0.16em] text-[#C17A4A]">
            VÍDEO DE PRESENTACIÓN · OPCIONAL
          </span>
          <span className="mt-0.5 block text-[0.86rem] font-semibold leading-snug text-[#f6dcc4]">
            Sube un vídeo corto de presentación.
          </span>
          <span className="mt-0.5 block text-[0.74rem] leading-snug text-[#f3ebe3]/70">
            Es opcional, pero los usuarios estarán más interesados en ti.
          </span>
        </span>
        <span className="shrink-0 rounded-[0.55rem] bg-[#C17A4A] px-3 py-1.5 text-[0.74rem] font-semibold text-[#16110d] transition-transform group-hover:scale-[1.03]">
          Subir
        </span>
      </button>
    );
  }
  return (
    <div className="relative z-10 mt-4 overflow-hidden rounded-[0.8rem] border border-[#b0947a]/18 bg-[#16120f]/90">
      <div className="flex items-center justify-between gap-2 px-3 pb-2 pt-2.5">
        <p className="inline-flex items-center gap-1.5 text-[0.6rem] tracking-[0.16em] text-[#C17A4A]/85">
          <Video className="h-3 w-3" strokeWidth={1.8} />
          VÍDEO DE PRESENTACIÓN
        </p>
        {onEdit && (
          <button type="button" onClick={onEdit} className="text-[0.72rem] text-[#C17A4A]">
            Editar
          </button>
        )}
      </div>
      <video key={person.introVideo} src={person.introVideo} controls playsInline preload="metadata" className="block max-h-[62vh] w-full bg-black phl:max-h-[78dvh]" />
    </div>
  );
}

function IntroVideoEditor({ person, onSaved }: { person: SwayPerson; onSaved: (profile: SwayPerson) => void }) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const upload = async (file: File) => {
    if (!INTRO_VIDEO_TYPES.includes(file.type)) {
      setNote('Formato no válido: usa MP4, WebM o MOV.');
      return;
    }
    if (file.size > INTRO_VIDEO_MAX_MB * 1024 * 1024) {
      setNote(`El vídeo pesa más de ${INTRO_VIDEO_MAX_MB} MB. Recórtalo o grábalo en menor calidad.`);
      return;
    }
    setBusy(true);
    setNote('');
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('No se pudo leer el vídeo.'));
        reader.readAsDataURL(file);
      });
      const result = await swayApi.saveIntroVideo(dataUrl);
      onSaved(result.profile);
      setNote('Vídeo guardado. Ya se ve en tu perfil.');
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo subir el vídeo.');
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    if (busy) return;
    setBusy(true);
    setNote('');
    try {
      const result = await swayApi.saveIntroVideo('');
      onSaved(result.profile);
      setNote('Vídeo quitado.');
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo quitar.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-2.5">
      <p className="text-[0.76rem] font-medium leading-snug text-[#f3ebe3]/82">
        Sube un vídeo corto de presentación. Es opcional, pero los usuarios estarán más interesados en ti.
      </p>
      <p className="text-[0.68rem] leading-snug text-[#f3ebe3]/74">
        Formatos aceptados: MP4, WebM o MOV (hasta {INTRO_VIDEO_MAX_MB} MB).
      </p>
      {person.introVideo && (
        <video key={person.introVideo} src={person.introVideo} controls playsInline preload="metadata" className="block max-h-[45vh] w-full rounded-[0.7rem] bg-black" />
      )}
      <input
        ref={inputRef}
        type="file"
        accept={INTRO_VIDEO_TYPES.join(',')}
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) void upload(file);
        }}
      />
      <div className="flex gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="h-10 flex-1 rounded-[0.55rem] bg-[#C17A4A] px-4 text-sm font-medium text-[#16110d] disabled:opacity-40"
        >
          {busy ? 'Subiendo…' : person.introVideo ? 'Cambiar vídeo' : 'Subir vídeo'}
        </button>
        {person.introVideo && (
          <button type="button" disabled={busy} onClick={() => void remove()} className="sway-chip h-10 px-4">
            Quitar
          </button>
        )}
      </div>
      {note && <p className="text-[0.74rem] text-[#e0b08a]">{note}</p>}
    </div>
  );
}

/** Sector / zona: solo en las 4 ciudades grandes. Nunca se pide ni se muestra una ubicación exacta. */
function SectorControl({ person, onSaved }: { person: SwayPerson; onSaved: (profile: SwayPerson) => void }) {
  const sectors = sectorNamesForCity(person.city);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  if (sectors.length === 0) return null;
  const save = async (next: string) => {
    if (busy) return;
    setBusy(true);
    setNote('');
    try {
      const result = await swayApi.saveSector(next);
      onSaved(result.profile);
      setNote(next ? 'Sector guardado. En Explorar solo se ve el sector, nunca una dirección.' : 'Sector quitado.');
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="mt-4 rounded-[0.8rem] border border-[#b0947a]/18 bg-[#16120f]/90 px-3.5 py-3">
      <p className="inline-flex items-center gap-1.5 text-[0.62rem] tracking-[0.14em] text-[#C17A4A]/85">
        <MapPin className="h-3 w-3" strokeWidth={1.8} />
        SECTOR / ZONA
      </p>
      <p className="mt-1 text-[0.72rem] leading-snug text-[#f3ebe3]/55">
        Elige el sector donde atiendes en {cityName(person.city) || person.city}. Los visitantes ven el sector, nunca tu ubicación exacta.
      </p>
      <div className="scrollbar-none mt-2.5 flex flex-wrap gap-1.5">
        <button
          type="button"
          disabled={busy}
          aria-pressed={!person.sector}
          onClick={() => void save('')}
          className={`sway-chip ${!person.sector ? 'sway-chip-on' : ''}`}
        >
          Sin sector
        </button>
        {sectors.map((name) => (
          <button
            key={name}
            type="button"
            disabled={busy}
            aria-pressed={person.sector === name}
            onClick={() => void save(name)}
            className={`sway-chip ${person.sector === name ? 'sway-chip-on' : ''}`}
          >
            {name}
          </button>
        ))}
      </div>
      {note && <p className="mt-2 text-[0.72rem] text-[#e0b08a]">{note}</p>}
    </div>
  );
}

/** Own model profile: what Explorar shows on her card (type, services, hourly rate). */
function ModelListingEditor({ person, onSaved, defaultOpen = false }: { person: SwayPerson; onSaved: (profile: SwayPerson) => void; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const [listing, setListing] = useState<ModelListingValue>(() => listingFromPerson(person));
  const [services, setServices] = useState<string[]>(person.services || []);
  const [soloConversar, setSoloConversar] = useState(personSoloTalk(person));
  const [extraDraft, setExtraDraft] = useState<string[]>(person.servicesExtra || []);
  const [servesAudiences, setServesAudiences] = useState<ServiceAudience[]>(person.servesAudiences || []);
  const [languages, setLanguages] = useState<ModelLanguage[]>(person.languages || []);
  const [noviaOn, setNoviaOn] = useState(Boolean(person.noviaPorUnDia));
  const [noviaPrice, setNoviaPrice] = useState(person.noviaPrice ? String(person.noviaPrice) : '');
  const [noviaDescription, setNoviaDescription] = useState(person.noviaDescription || '');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const extra = normalizeExtraServices(extraDraft, services, soloConversar);
  const tagsReady = mainServicesReady(services, soloConversar);
  const audiencesReady = servesAudiences.length > 0;
  const noviaReady = noviaOfferReady(noviaOn, noviaPrice, noviaDescription);
  const save = async () => {
    if (busy) return;
    if (!tagsReady) {
      setNote(`Elige exactamente ${MAX_SERVICE_TAGS} tags principales.`);
      return;
    }
    if (!audiencesReady) {
      setNote('Selecciona al menos una opción en «¿A quién prestas servicio?».');
      return;
    }
    if (!noviaReady) {
      setNote('Para activar Novia por un día indica el precio y escribe qué incluye.');
      return;
    }
    setBusy(true);
    setNote('');
    try {
      const result = await swayApi.saveListing({
        soloConversar,
        services: soloConversar ? [] : services,
        servicesExtra: soloConversar ? [] : extra,
        servesAudiences,
        languages,
        noviaPorUnDia: noviaOn,
        noviaPrice: Number(noviaPrice) || 0,
        noviaDescription: noviaDescription.trim(),
      });
      onSaved(result.profile);
      setListing(listingFromPerson(result.profile));
      setServices(result.profile.services || []);
      setSoloConversar(personSoloTalk(result.profile));
      setExtraDraft(result.profile.servicesExtra || []);
      setServesAudiences(result.profile.servesAudiences || []);
      setLanguages(result.profile.languages || []);
      setNoviaOn(Boolean(result.profile.noviaPorUnDia));
      setNoviaPrice(result.profile.noviaPrice ? String(result.profile.noviaPrice) : '');
      setNoviaDescription(result.profile.noviaDescription || '');
      setNote('Guardado.');
      if (!defaultOpen) setOpen(false);
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="sway-card mt-4 rounded-[0.95rem] px-4 py-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[0.68rem] tracking-[0.12em] text-[#C17A4A]/80">TU FICHA EN EXPLORAR</p>
          <p className="mt-1.5 text-sm text-[#f3ebe3]/75">
            {MODEL_TYPE_LABELS[parseModelType(person.modelType, person.profileType)]}
            {person.rateOnRequest || !person.rateMin ? ' · Tarifa sin configurar' : ` · ${rateLabel(person)}`}
          </p>
          <p className="mt-0.5 truncate text-[0.74rem] text-[#e6c4a8]/80">{personSoloTalk(person) ? 'Solo conversar' : ((person.services || []).join(' · ') || 'Sin servicios')}</p>
          {(person.servesAudiences || []).length > 0 && (
            <p className="mt-0.5 truncate text-[0.7rem] text-[#f3ebe3]/58">
              Presta servicio a: {serviceAudiencesLabel(person.servesAudiences || [])}
            </p>
          )}
          {(person.languages || []).length > 0 && (
            <p className="mt-0.5 truncate text-[0.7rem] text-[#f0c9a6]/85">
              Idiomas: {languagesTagLabel(person.languages || [])}
            </p>
          )}
          <p className="mt-0.5 truncate text-[0.7rem] text-[#f3ebe3]/74">
            {person.schedule && person.schedule.mode !== 'consultar' ? `Horario: ${scheduleLabel(person.schedule)}` : 'Horarios sin configurar'}
          </p>
          {person.sector && <p className="mt-0.5 truncate text-[0.7rem] text-[#f3ebe3]/74">Sector: {person.sector}</p>}
          <p className="mt-0.5 truncate text-[0.7rem] text-[#f0c9a6]">
            {person.noviaPorUnDia ? `${NOVIA_POR_UN_DIA_LABEL} · ${noviaPriceLabel(person.noviaPrice)}` : `${NOVIA_POR_UN_DIA_LABEL} · sin activar`}
          </p>
        </div>
        {!defaultOpen && (
          <button type="button" onClick={() => setOpen((value) => !value)} className={`sway-chip shrink-0 ${open ? 'sway-chip-on' : ''}`}>
            {open ? 'Cerrar' : 'Editar'}
          </button>
        )}
      </div>
      {open && (
        <div className="mt-4 space-y-4">
          <div>
            <p className="mb-2 text-[0.72rem] tracking-[0.14em] text-[#d8c4a8]/75">¿A QUIÉN PRESTAS SERVICIO?</p>
            <ServiceAudiencesPicker value={servesAudiences} onChange={setServesAudiences} />
          </div>
          <div>
            <p className="mb-2 text-[0.72rem] tracking-[0.14em] text-[#d8c4a8]/75">IDIOMAS (OPCIONAL · 1 O 2)</p>
            <LanguagesPicker value={languages} onChange={setLanguages} />
          </div>
          <div>
            <p className="mb-2 text-[0.72rem] tracking-[0.14em] text-[#d8c4a8]/75">OPCIONES PRINCIPALES</p>
            <div className="space-y-2.5">
              <SoloConversarToggle on={soloConversar} onChange={setSoloConversar} />
              <NoviaPorUnDiaFields
                on={noviaOn}
                price={noviaPrice}
                description={noviaDescription}
                onToggle={setNoviaOn}
                onPrice={setNoviaPrice}
                onDescription={setNoviaDescription}
              />
            </div>
          </div>
          <div>
            <p className="mb-2 text-[0.72rem] tracking-[0.14em] text-[#d8c4a8]/75">4 TAGS PRINCIPALES · TARJETA Y PERFIL</p>
            <ModelServicesPicker value={services} onChange={setServices} locked={soloConversar} />
          </div>
          <div>
            <p className="mb-2 text-[0.72rem] tracking-[0.14em] text-[#d8c4a8]/75">TAGS SECUNDARIOS · SOLO PERFIL</p>
            <ModelExtraServicesPicker main={services} value={extra} onChange={setExtraDraft} locked={soloConversar} />
          </div>
          <ModelListingFields value={listing} onChange={setListing} hideRate lockType />
          <RateEditor person={person} onSaved={onSaved} />
          <HoursEditor person={person} onSaved={onSaved} />
          <button
            type="button"
            disabled={busy || !tagsReady || !audiencesReady || !noviaReady}
            onClick={() => void save()}
            className="h-11 w-full rounded-[0.7rem] bg-[#C17A4A] text-sm font-medium text-[#16110d] disabled:opacity-50"
          >
            {busy ? 'Guardando…' : !tagsReady ? `Elige ${MAX_SERVICE_TAGS} principales para guardar` : !noviaReady ? 'Completa precio y descripción' : 'Guardar ficha'}
          </button>
        </div>
      )}
      {note && <p className="mt-2 text-[0.74rem] text-[#e0b08a]">{note}</p>}
    </div>
  );
}

function RateEditor({ person, onSaved, defaultOpen = false }: { person: SwayPerson; onSaved: (profile: SwayPerson) => void; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const [listing, setListing] = useState<ModelListingValue>(() => listingFromPerson(person));
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const unset = Boolean(person.rateOnRequest) || !person.rateMin;
  const save = async () => {
    if (busy) return;
    setBusy(true);
    setNote('');
    try {
      const result = await swayApi.saveListing(listingPayload(listing));
      onSaved(result.profile);
      setListing(listingFromPerson(result.profile));
      setNote('Tarifa guardada.');
      setOpen(false);
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="sway-card mt-4 rounded-[0.95rem] px-4 py-3.5">
      <p className="text-[0.68rem] tracking-[0.12em] text-[#C17A4A]/80">TARIFA</p>
      <p className="mt-1.5 text-sm text-[#f3ebe3]/75">{unset ? 'Tarifa sin configurar' : rateLabel(person)}</p>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="sway-outline mt-3 flex h-10 w-full items-center justify-center rounded-2xl text-sm"
      >
        {open ? 'Cerrar tarifa' : 'Editar tarifa'}
      </button>
      {open && (
        <div className="mt-4 space-y-3">
          <ModelListingFields value={listing} onChange={setListing} hideType />
          <button
            type="button"
            disabled={busy}
            onClick={() => void save()}
            className="h-11 w-full rounded-[0.7rem] bg-[#C17A4A] text-sm font-medium text-[#16110d] disabled:opacity-50"
          >
            {busy ? 'Guardando…' : listing.rateOnRequest ? 'Guardar como A consultar' : 'Guardar tarifa'}
          </button>
        </div>
      )}
      {note && <p className="mt-2 text-[0.74rem] text-[#e0b08a]">{note}</p>}
    </div>
  );
}

function HoursEditor({ person, onSaved, defaultOpen = false }: { person: SwayPerson; onSaved: (profile: SwayPerson) => void; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const [schedule, setSchedule] = useState<ModelSchedule>(() => person.schedule || { ...DEFAULT_SCHEDULE });
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const scheduleCheck = parseSchedule(schedule);
  const unset = !person.schedule || person.schedule.mode === 'consultar';
  const save = async () => {
    if (busy) return;
    if (scheduleCheck.ok === false) {
      setNote(scheduleCheck.error);
      return;
    }
    setBusy(true);
    setNote('');
    try {
      const result = await swayApi.saveListing({ schedule: scheduleCheck.schedule });
      onSaved(result.profile);
      setSchedule(result.profile.schedule || { ...DEFAULT_SCHEDULE });
      setNote('Horario guardado.');
      setOpen(false);
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="sway-card mt-4 rounded-[0.95rem] px-4 py-3.5">
      <p className="text-[0.68rem] tracking-[0.12em] text-[#C17A4A]/80">HORARIO</p>
      <p className="mt-1.5 text-sm text-[#f3ebe3]/75">{unset ? 'Horarios sin configurar' : scheduleLabel(person.schedule)}</p>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="sway-outline mt-3 flex h-10 w-full items-center justify-center rounded-2xl text-sm"
      >
        {open ? 'Cerrar horarios' : 'Editar horarios'}
      </button>
      {open && (
        <div className="mt-4 space-y-3">
          <ScheduleFields value={schedule} onChange={setSchedule} />
          <button
            type="button"
            disabled={busy || scheduleCheck.ok === false}
            onClick={() => void save()}
            className="h-11 w-full rounded-[0.7rem] bg-[#C17A4A] text-sm font-medium text-[#16110d] disabled:opacity-50"
          >
            {busy ? 'Guardando…' : 'Guardar horarios'}
          </button>
        </div>
      )}
      {note && <p className="mt-2 text-[0.74rem] text-[#e0b08a]">{note}</p>}
    </div>
  );
}

/** Ajuste propio de la oferta «Novia por un día»: interruptor, precio y descripción. */
function NoviaOfferEditor({ person, onSaved }: { person: SwayPerson; onSaved: (profile: SwayPerson) => void }) {
  const [noviaOn, setNoviaOn] = useState(Boolean(person.noviaPorUnDia));
  const [noviaPrice, setNoviaPrice] = useState(person.noviaPrice ? String(person.noviaPrice) : '');
  const [noviaDescription, setNoviaDescription] = useState(person.noviaDescription || '');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const noviaReady = noviaOfferReady(noviaOn, noviaPrice, noviaDescription);
  const save = async () => {
    if (busy) return;
    if (!noviaReady) {
      setNote('Para activar Novia por un día indica el precio y escribe qué incluye.');
      return;
    }
    setBusy(true);
    setNote('');
    try {
      const result = await swayApi.saveListing({
        noviaPorUnDia: noviaOn,
        noviaPrice: Number(noviaPrice) || 0,
        noviaDescription: noviaDescription.trim(),
      });
      onSaved(result.profile);
      setNoviaOn(Boolean(result.profile.noviaPorUnDia));
      setNoviaPrice(result.profile.noviaPrice ? String(result.profile.noviaPrice) : '');
      setNoviaDescription(result.profile.noviaDescription || '');
      setNote('Guardado.');
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="sway-card mt-4 rounded-[0.95rem] px-4 py-3.5">
      <p className="text-[0.68rem] tracking-[0.12em] text-[#C17A4A]/80">OPCIÓN PRINCIPAL EN EXPLORAR</p>
      <p className="mt-1.5 text-sm leading-snug text-[#f3ebe3]/75">
        Activa Novia por un día para aparecer en esa opción de Explorar. El precio y lo que incluye se ven en tu perfil.
      </p>
      <div className="mt-4">
        <NoviaPorUnDiaFields
          on={noviaOn}
          price={noviaPrice}
          description={noviaDescription}
          onToggle={setNoviaOn}
          onPrice={setNoviaPrice}
          onDescription={setNoviaDescription}
        />
      </div>
      <button
        type="button"
        disabled={busy || !noviaReady}
        onClick={() => void save()}
        className="mt-4 h-11 w-full rounded-[0.7rem] bg-[#C17A4A] text-sm font-medium text-[#16110d] disabled:opacity-50"
      >
        {busy ? 'Guardando…' : !noviaReady ? 'Completa precio y descripción' : 'Guardar oferta'}
      </button>
      {note && <p className="mt-2 text-[0.74rem] text-[#e0b08a]">{note}</p>}
    </div>
  );
}

/** Lugar de servicio: sección propia (A domicilio, Hotel, Lugar propio). */
function ServicePlacesEditor({ person, onSaved }: { person: SwayPerson; onSaved: (profile: SwayPerson) => void }) {
  const [places, setPlaces] = useState<ServicePlace[]>(person.places || []);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const dirty = places.join(',') !== (person.places || []).join(',');
  const save = async () => {
    if (busy) return;
    setBusy(true);
    setNote('');
    try {
      const result = await swayApi.saveListing({ places });
      onSaved(result.profile);
      setNote('Guardado.');
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-4 pt-4">
      <div>
        <p className="mb-1 text-[0.72rem] tracking-[0.14em] text-[#d8c4a8]/75">¿DÓNDE OFRECES TU SERVICIO?</p>
        <p className="mb-2.5 text-[0.74rem] leading-snug text-[#f3ebe3]/76">Se muestra en tu tarjeta de Explorar y en tu perfil, y los usuarios pueden filtrar por lugar.</p>
        <ServicePlacesPicker value={places} onChange={setPlaces} />
      </div>
      <button
        type="button"
        disabled={busy || !dirty}
        onClick={() => void save()}
        className="h-11 w-full rounded-[0.7rem] bg-[#C17A4A] text-sm font-medium text-[#16110d] disabled:opacity-50"
      >
        {busy ? 'Guardando…' : 'Guardar lugar de servicio'}
      </button>
      {note && <p className="text-[0.74rem] text-[#e0b08a]">{note}</p>}
    </div>
  );
}

/** Mis atributos: apariencia opcional (una opción por atributo) y hasta 2 destacados en la tarjeta. */
function AttributesEditor({ person, onSaved }: { person: SwayPerson; onSaved: (profile: SwayPerson) => void }) {
  const [attributes, setAttributes] = useState<ModelAttributes>(person.attributes || {});
  const [featured, setFeatured] = useState<AttributeKey[]>(person.featuredAttrs || []);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const gender = attributeGender(person.modelType);
  const shown = normalizeFeaturedAttrs(featured, attributes);
  const soloTalk = personSoloTalk(person);
  const save = async () => {
    if (busy) return;
    setBusy(true);
    setNote('');
    try {
      const result = await swayApi.saveListing({ attributes, featuredAttrs: shown });
      onSaved(result.profile);
      setAttributes(result.profile.attributes || {});
      setFeatured(result.profile.featuredAttrs || []);
      setNote('Guardado.');
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-4 pt-4">
      <p className="text-[0.74rem] leading-snug text-[#f3ebe3]/76">
        Opcional. Se ven en tu perfil como «Apariencia» y ayudan a que te encuentren con los filtros de Explorar.
      </p>
      <ModelAttributesFields value={attributes} onChange={setAttributes} gender={gender} featured={shown} onFeaturedChange={setFeatured} />
      <div className="rounded-[0.7rem] border border-[#b0947a]/18 bg-[#16120f]/80 px-3 py-2.5">
        <p className="text-[0.58rem] tracking-[0.14em] text-[#f3ebe3]/58">ASÍ SE VE EN TU TARJETA</p>
        {soloTalk ? (
          <SoloTalkBox compact />
        ) : (
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {(person.services || []).slice(0, MAX_SERVICE_TAGS).map((tag) => (
              <span key={tag} className="rounded-[0.3rem] border border-[#C17A4A]/30 bg-[#C17A4A]/8 px-1.5 py-0.5 text-[0.66rem] text-[#e6c4a8]">
                {tag}
              </span>
            ))}
          </div>
        )}
        <div className="mt-1.5 flex min-w-0 gap-1.5">
          {shown.length > 0 ? (
            shown.map((key) => (
              <span key={key} className="min-w-0 truncate rounded-[0.3rem] border border-dashed border-[#f3ebe3]/22 px-1.5 py-0.5 text-[0.64rem] text-[#f3ebe3]/68">
                {attributeChipLabel(key, attributes[key] || '', gender)}
              </span>
            ))
          ) : (
            <span className="text-[0.64rem] text-[#f3ebe3]/35">Sin atributos destacados</span>
          )}
        </div>
      </div>
      <button
        type="button"
        disabled={busy}
        onClick={() => void save()}
        className="h-11 w-full rounded-[0.7rem] bg-[#C17A4A] text-sm font-medium text-[#16110d] disabled:opacity-50"
      >
        {busy ? 'Guardando…' : 'Guardar atributos'}
      </button>
      {note && <p className="text-[0.74rem] text-[#e0b08a]">{note}</p>}
    </div>
  );
}

function Checks({
  person,
  compact = false,
  creator = false,
}: {
  person: Pick<
    SwayPerson,
    'verifiedApp' | 'verifiedUsers' | 'verificationStatus' | 'communityCount'
  >;
  compact?: boolean;
  /** Creator profiles spell out who verified: the app or the community. */
  creator?: boolean;
}) {
  const community = person.verifiedUsers || (person.communityCount || 0) > 0;
  const pending = !person.verifiedApp && person.verificationStatus === 'pending';
  if (!person.verifiedApp && !community && !pending) return null;
  return (
    <span className={`inline-flex flex-wrap items-center gap-x-2 gap-y-1 ${compact ? 'mt-1.5' : 'mt-2'}`}>
      {person.verifiedApp && (
        <span className="sway-verify sway-verify-official" title="Verificación oficial de Scortsway">
          <BadgeCheck className="sway-verify-check" strokeWidth={1.35} />
          {creator ? 'Verificada' : 'Verificado'}
        </span>
      )}
      {pending && (
        <span className="sway-verify sway-verify-pending" title="Pedido en revisión">
          En revisión
        </span>
      )}
      {community && (
        <span
          className="sway-verify sway-verify-community"
          title="Afirmación de otros usuarios, no es verificación oficial"
        >
          <Users className="sway-verify-check" strokeWidth={1.35} />
          Verificada por la comunidad
        </span>
      )}
    </span>
  );
}

const COMMUNITY_CLAUSE =
  'Usted afirma conocer a esta persona en persona y haber tenido algún tipo de interacción.';

function LegalDocModal({ docId, onClose }: { docId: LegalDocId; onClose: () => void }) {
  const { lang } = useI18n();
  const doc = translateLegalDoc(getLegalDocument(docId), lang);
  const modal = (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-[#0c0c0c]/78 px-4 backdrop-blur-[4px]"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="max-h-[84dvh] w-full phl:max-h-[92dvh] max-w-sm overflow-y-auto rounded-[1.25rem] border border-[#C17A4A]/35 bg-gradient-to-b from-[#1c1816] to-[#12100e] p-5 text-left text-[#f3ebe3] shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[0.66rem] uppercase tracking-[0.14em] text-[#C17A4A]/80">Legal · Scortsway</p>
            <h2 className="mt-1 font-sway text-[1.38rem] leading-tight text-[#f3ebe3]">{doc.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="shrink-0 rounded-full border border-[#b0947a]/25 p-1.5 text-[#f3ebe3]/75"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-4 space-y-3.5 text-[0.84rem] leading-relaxed text-[#f3ebe3]/78">
          {doc.sections.map((section) => (
            <div key={section.heading}>
              <p className="font-medium text-[#f0d2bc]">{section.heading}</p>
              <p className="mt-1 text-[#f3ebe3]/74">{section.body}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 border-t border-[#b0947a]/16 pt-3 text-[0.7rem] text-[#f3ebe3]/74">
          {doc.updatedNote}
        </p>
        <button
          type="button"
          onClick={onClose}
          className="mt-3.5 flex h-10 w-full items-center justify-center rounded-xl bg-[#C17A4A] text-sm font-medium text-white"
        >
          Entendido
        </button>
      </div>
    </div>
  );
  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
}

function LegalConsentScreen({
  onBack,
  onAccept,
}: {
  onBack: () => void;
  onAccept: () => void;
}) {
  const [over18, setOver18] = useState(false);
  const [terms, setTerms] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [sensitive, setSensitive] = useState(false);
  const [docView, setDocView] = useState<LegalDocId | null>(null);
  const [consentError, setConsentError] = useState('');
  const allAccepted = over18 && terms && privacy && sensitive;

  const items: {
    id: string;
    checked: boolean;
    toggle: () => void;
    label: string;
    doc?: LegalDocId;
  }[] = [
    {
      id: 'age',
      checked: over18,
      toggle: () => setOver18((v) => !v),
      label: 'Confirmo que soy mayor de 18 años.',
      doc: 'adult',
    },
    {
      id: 'terms',
      checked: terms,
      toggle: () => setTerms((v) => !v),
      label: 'Acepto los Términos y Condiciones.',
      doc: 'terms',
    },
    {
      id: 'privacy',
      checked: privacy,
      toggle: () => setPrivacy((v) => !v),
      label: 'Acepto la Política de Privacidad.',
      doc: 'privacy',
    },
    {
      id: 'sensitive',
      checked: sensitive,
      toggle: () => setSensitive((v) => !v),
      label: 'Autorizo el tratamiento de datos sensibles (fotos de verificación y preferencias).',
      doc: 'sensitive',
    },
  ];

  return (
    <div
      className="relative mx-auto flex h-dvh min-h-[100svh] w-full max-w-md flex-col overflow-y-auto px-6 pb-10 pt-8 text-[#f3ebe3]"
      style={{
        background:
          'radial-gradient(ellipse 120% 90% at 8% -10%, rgba(193,122,74,0.34) 0%, rgba(48,32,24,0.18) 34%, transparent 60%), linear-gradient(180deg, #1a1614 0%, #1c1816 28%, #12100e 62%, #0c0c0c 100%)',
      }}
    >
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 rounded-[0.55rem] border border-[#b0947a]/28 bg-[#161311]/70 px-3.5 py-2 text-sm text-[#f3ebe3]/82"
        >
          <ChevronLeft className="h-4 w-4" />
          Volver
        </button>
        <p className="text-[0.82rem] font-medium uppercase tracking-[0.14em] text-[#C17A4A]/85">Scortsway</p>
      </div>

      <div className="mt-7 text-center">
        <h1 className="font-sway text-[clamp(1.9rem,7.2vw,2.2rem)] font-medium leading-[1.18] text-[#f3ebe3]">
          Antes de entrar
        </h1>
        <p className="mt-2.5 text-base leading-relaxed text-[#f3ebe3]/72">
          Confirma estos consentimientos obligatorios para continuar.
        </p>
      </div>

      <div className="mt-6 space-y-3">
        {items.map((item) => (
          <div
            key={item.id}
            className={`flex items-start gap-3 rounded-[1rem] border px-4 py-3.5 transition-colors ${
              item.checked
                ? 'border-[#C17A4A]/65 bg-[#241c18]/80'
                : 'border-[#b0947a]/22 bg-[#141210]/70'
            }`}
          >
            <button
              type="button"
              role="checkbox"
              aria-checked={item.checked}
              onClick={() => {
                softVibrate();
                item.toggle();
              }}
              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                item.checked
                  ? 'border-[#C17A4A] bg-[#C17A4A] text-white'
                  : 'border-[#b0947a]/45 bg-transparent text-transparent'
              }`}
            >
              <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
            </button>
            <div className="min-w-0 flex-1 text-left">
              <button
                type="button"
                onClick={() => {
                  softVibrate();
                  item.toggle();
                }}
                className="text-left text-[0.98rem] leading-snug text-[#f3ebe3]/92"
              >
                {item.label}
              </button>
              {item.doc && (
                <button
                  type="button"
                  onClick={() => setDocView(item.doc!)}
                  className="mt-1.5 block text-sm text-[#C17A4A] underline-offset-2 hover:underline"
                >
                  Leer resumen
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-sm text-[#C17A4A]">
        <button type="button" onClick={() => setDocView('adult')} className="underline-offset-2 hover:underline">
          Aviso de contenido adulto
        </button>
        <span className="text-[#b0947a]/40">·</span>
        <button type="button" onClick={() => setDocView('refunds')} className="underline-offset-2 hover:underline">
          Política de reembolsos
        </button>
      </div>

      <div className="mt-auto pt-6">
        <p className="mb-3.5 text-center text-[0.92rem] leading-relaxed text-[#c4a48a]/85">
          Tus datos están protegidos. Solo se usan para mejorar tu experiencia y la afinidad dentro de Scortsway.
        </p>
        <button
          type="button"
          onClick={() => {
            if (!allAccepted) {
              const missing = items.filter((item) => !item.checked).map((item) => item.label.replace(/\.$/, ''));
              setConsentError(`Marca los consentimientos pendientes: ${missing.join(' · ')}.`);
              return;
            }
            setConsentError('');
            softVibrate();
            onAccept();
          }}
          className={`sway-btn flex h-[3.25rem] w-full text-base font-medium tracking-[0.02em] ${
            allAccepted
              ? 'sway-btn-primary'
              : 'sway-btn-ghost opacity-85'
          }`}
        >
          Continuar
        </button>
        {consentError ? (
          <p role="alert" className="mt-2.5 rounded-[0.55rem] border border-[#e08b78]/45 bg-[#2b1714]/85 px-3.5 py-2.5 text-center text-[0.92rem] leading-snug text-[#f5c4b8]">
            {consentError}
          </p>
        ) : !allAccepted ? (
          <p className="mt-2.5 text-center text-[0.9rem] text-[#f3ebe3]/58">
            Debes aceptar todos los puntos obligatorios para continuar.
          </p>
        ) : null}
      </div>

      {docView && <LegalDocModal docId={docView} onClose={() => setDocView(null)} />}
    </div>
  );
}

/** Aviso de facturación previo a cualquier compra de membresía o tokens. */
function BillingNoticeModal({
  open,
  busy = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  const dialog = (
    <div
      className="sway-dialog-overlay fixed inset-0 z-[160] flex items-center justify-center px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="billing-notice-title"
      onClick={() => { if (!busy) onCancel(); }}
    >
      <div
        className="sway-dialog w-full max-w-sm rounded-[1.15rem] px-5 py-5 text-[#f3ebe3]"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="billing-notice-title" className="font-sway text-[1.45rem] leading-tight text-[#f3ebe3]">
          Aviso de facturación
        </h2>
        <div className="mt-3 space-y-2 text-[0.86rem] leading-relaxed text-[#f3ebe3]/78">
          <p>La factura electrónica se genera por la compra de servicios digitales dentro de la app.</p>
          <p>La descripción es genérica y discreta.</p>
          <p className="font-medium text-[#f3ebe3]">¿Deseas continuar?</p>
        </div>
        <div className="mt-5 flex gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="h-11 flex-1 rounded-[0.75rem] border border-[#b0947a]/30 bg-[#16120f]/90 text-[0.86rem] font-medium text-[#f3ebe3]/82 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="h-11 flex-1 rounded-[0.75rem] bg-[#C17A4A] text-[0.86rem] font-medium text-[#16110d] disabled:opacity-50"
          >
            {busy ? 'Procesando…' : 'Continuar'}
          </button>
        </div>
      </div>
    </div>
  );
  return typeof document !== 'undefined' ? createPortal(dialog, document.body) : dialog;
}

const USDT_NETWORK_OPTIONS: Array<{ code: SwayUsdtCurrency; label: string; shortLabel: string }> = [
  { code: 'usdttrc20', label: 'USDT TRC20', shortLabel: 'TRC20' },
  { code: 'usdterc20', label: 'USDT ERC20', shortLabel: 'ERC20' },
  { code: 'usdtbsc', label: 'USDT BEP20', shortLabel: 'BEP20' },
];

function CryptoPaymentBox({
  payment,
  onConfirmed,
  onClose,
}: {
  payment: SwayPendingCryptoPayment;
  onConfirmed: (wallet: SwayWallet) => void;
  onClose: () => void;
}) {
  const [status, setStatus] = useState<'pending' | 'confirmed' | 'failed' | 'expired'>('pending');
  const [copiedField, setCopiedField] = useState<'addr' | 'amt' | ''>('');
  const [secondsLeft, setSecondsLeft] = useState<number>(() => {
    const exp = Date.parse(payment.expiresAt || '');
    return Number.isFinite(exp) ? Math.max(0, Math.floor((exp - Date.now()) / 1000)) : 1200;
  });

  const qr = useMemo(
    () => generateQrSvgPath(payment.qrUri || payment.payAddress),
    [payment.qrUri, payment.payAddress]
  );

  useEffect(() => {
    if (status !== 'pending') return;
    const timer = window.setInterval(() => {
      const exp = Date.parse(payment.expiresAt || '');
      if (Number.isFinite(exp)) {
        const left = Math.max(0, Math.floor((exp - Date.now()) / 1000));
        setSecondsLeft(left);
        if (left === 0) setStatus('expired');
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [payment.expiresAt, status]);

  useEffect(() => {
    if (status !== 'pending') return;
    let active = true;
    const check = async () => {
      try {
        const res = await swayApi.paymentStatus(payment.paymentId);
        if (!active) return;
        if (res.status === 'confirmed') {
          setStatus('confirmed');
          onConfirmed(res.wallet);
        } else if (res.status === 'failed' || res.status === 'expired') {
          setStatus(res.status);
        }
      } catch {
        // Reintento silencioso en el próximo ciclo de polling.
      }
    };
    const interval = window.setInterval(() => void check(), 5000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [payment.paymentId, status, onConfirmed]);

  const copyText = async (value: string, field: 'addr' | 'amt') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(''), 1800);
    } catch {
      /* ignore clipboard error */
    }
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const amountStr = String(payment.payAmount);

  return (
    <div className="mt-4 rounded-[0.95rem] border border-[#C17A4A]/55 bg-[#18120e] p-4 text-[#f3ebe3]">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-[#C17A4A]">
          Pago con USDT · {payment.networkLabel || payment.payCurrency.toUpperCase()}
        </p>
        <button
          type="button"
          onClick={onClose}
          className="rounded-[0.4rem] border border-[#b0947a]/30 px-2 py-0.5 text-[0.68rem] text-[#f3ebe3]/70 hover:text-[#f3ebe3]"
        >
          Cerrar
        </button>
      </div>

      {status === 'confirmed' ? (
        <div className="mt-3 rounded-[0.7rem] border border-[#3ddc84]/45 bg-[#3ddc84]/14 px-3 py-3 text-center">
          <p className="text-[0.88rem] font-semibold text-[#8be8b3]">¡Pago confirmado!</p>
          <p className="mt-1 text-[0.74rem] text-[#f3ebe3]/80">
            Tu saldo fue actualizado automáticamente.
          </p>
        </div>
      ) : status === 'failed' || status === 'expired' ? (
        <div className="mt-3 rounded-[0.7rem] border border-[#e8a0a0]/45 bg-[#e8a0a0]/12 px-3 py-3 text-center">
          <p className="text-[0.84rem] font-semibold text-[#f0b4b4]">
            {status === 'expired' ? 'El tiempo de pago expiró' : 'El pago no se completó'}
          </p>
          <p className="mt-1 text-[0.72rem] text-[#f3ebe3]/72">
            No se acreditaron tokens. Puedes generar una nueva orden cuando quieras.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-3 flex justify-center">
            <div className="rounded-[0.75rem] bg-white p-2.5 shadow-sm">
              <svg
                viewBox={qr.viewBox}
                width={156}
                height={156}
                role="img"
                aria-label="Código QR de pago USDT"
                shapeRendering="crispEdges"
              >
                <rect width="100%" height="100%" fill="#ffffff" />
                <path d={qr.path} fill="#111111" />
              </svg>
            </div>
          </div>

          <div className="mt-3 space-y-2.5">
            <div className="rounded-[0.65rem] border border-[#b0947a]/24 bg-[#120e0c] px-3 py-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[0.66rem] uppercase tracking-[0.1em] text-[#f3ebe3]/58">Monto exacto</span>
                <button
                  type="button"
                  onClick={() => void copyText(amountStr, 'amt')}
                  className="rounded-[0.4rem] bg-[#C17A4A]/20 px-2 py-0.5 text-[0.68rem] font-medium text-[#f0c9a6]"
                >
                  {copiedField === 'amt' ? 'Copiado' : 'Copiar'}
                </button>
              </div>
              <p className="mt-1 font-mono text-[0.95rem] font-semibold text-[#f3ebe3]">
                {amountStr} USDT
              </p>
            </div>

            <div className="rounded-[0.65rem] border border-[#b0947a]/24 bg-[#120e0c] px-3 py-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[0.66rem] uppercase tracking-[0.1em] text-[#f3ebe3]/58">Dirección USDT</span>
                <button
                  type="button"
                  onClick={() => void copyText(payment.payAddress, 'addr')}
                  className="rounded-[0.4rem] bg-[#C17A4A]/20 px-2 py-0.5 text-[0.68rem] font-medium text-[#f0c9a6]"
                >
                  {copiedField === 'addr' ? 'Copiado' : 'Copiar'}
                </button>
              </div>
              <p className="mt-1 break-all font-mono text-[0.74rem] leading-snug text-[#f3ebe3]/90">
                {payment.payAddress}
              </p>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between text-[0.72rem] text-[#f0c9a6]">
            <span>Esperando confirmación en red…</span>
            <span className="font-mono tabular-nums">{mm}:{ss}</span>
          </div>
          <p className="mt-1.5 text-[0.66rem] leading-snug text-[#f3ebe3]/55">
            Envía únicamente USDT por la red seleccionada. Facturación discreta: {payment.billingDescriptor || 'SWAY DIGITAL SERVICES'}.
          </p>
        </>
      )}
    </div>
  );
}

const DEFAULT_USD_COP_RATE = 4000;

function tokenApproxUsd(tokens: number, usdPerToken = USER_USD_PER_TOKEN) {
  return Number((Math.max(0, tokens) * usdPerToken).toFixed(2));
}

function formatCopFromUsd(usd: number, copRate = DEFAULT_USD_COP_RATE) {
  const rate = copRate > 0 ? copRate : DEFAULT_USD_COP_RATE;
  return Math.round(Math.max(0, usd) * rate).toLocaleString('es-CO');
}

function WelcomeTokensNotice({
  open,
  tokens = 20,
  copRate = DEFAULT_USD_COP_RATE,
  onClose,
}: {
  open: boolean;
  tokens?: number;
  copRate?: number;
  onClose: () => void;
}) {
  if (!open || typeof document === 'undefined') return null;
  const usd = 10;
  const cop = formatCopFromUsd(usd, copRate);
  return createPortal(
    <div className="fixed inset-0 z-[160] flex items-center justify-center bg-black/70 px-4" role="dialog" aria-modal="true" aria-labelledby="welcome-tokens-title">
      <div className="sway-dialog w-full max-w-sm rounded-[1.15rem] px-5 py-5 text-[#f3ebe3]">
        <p className="text-[0.66rem] uppercase tracking-[0.14em] text-[#C17A4A]">Bienvenida</p>
        <h2 id="welcome-tokens-title" className="mt-1 font-sway text-[1.45rem] leading-tight">
          Recibiste {tokens} tokens de bienvenida
        </h2>
        <div className="mt-3 space-y-1.5 text-[0.82rem] leading-relaxed text-[#f3ebe3]/82">
          <p>Puedes verlos aquí en tokens y en dólares.</p>
          <p>
            Equivalente aproximado: $10 USD (≈ ${cop} COP).
          </p>
          <p>Los tokens de bienvenida se usan en la app y no se retiran.</p>
          <p>Para retirar dinero debes verificar tu cuenta.</p>
          <p>El mínimo de retiro es de ${MIN_WITHDRAWAL_USD} USD.</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="mt-4 flex h-10 w-full items-center justify-center rounded-[0.7rem] bg-[#C17A4A] text-[0.84rem] font-medium text-[#16110d]"
        >
          Entendido
        </button>
      </div>
    </div>,
    document.body
  );
}

function TokenWalletModal({
  onClose,
  onUpdated,
  showEarnings = false,
}: {
  onClose: () => void;
  onUpdated?: (wallet: SwayWallet) => void;
  showEarnings?: boolean;
}) {
  const [wallet, setWallet] = useState<SwayWallet | null>(null);
  const [busyPack, setBusyPack] = useState<string>('');
  const [pendingBuy, setPendingBuy] = useState<string | { tokens: number } | null>(null);
  const [payCurrency, setPayCurrency] = useState<SwayUsdtCurrency>('usdttrc20');
  const [payMethod, setPayMethod] = useState<'usdt' | 'gateway' | 'breb'>('gateway');
  const [pendingBreb, setPendingBreb] = useState<{ paymentId: number; reference: string; amountCop: number; brebKey: string; tokens: number } | null>(null);
  const [pendingCrypto, setPendingCrypto] = useState<SwayPendingCryptoPayment | null>(null);
  const [payoutBusy, setPayoutBusy] = useState(false);
  const [customQty, setCustomQty] = useState('');
  const [note, setNote] = useState('');
  const [welcomeOpen, setWelcomeOpen] = useState(false);

  useEffect(() => {
    swayApi.wallet()
      .then((w) => {
        setWallet(w);
        if (showEarnings && w.welcomeNotice) setWelcomeOpen(true);
        if (w.paymentGateway?.usdt?.defaultCurrency) {
          setPayCurrency(w.paymentGateway.usdt.defaultCurrency);
        }
      })
      .catch(() => setNote('No se pudo cargar tu saldo.'));
  }, []);

  const buy = async (input: string | { tokens: number }) => {
    if (busyPack) return;
    const key = typeof input === 'string' ? input : 'custom';
    setBusyPack(key);
    setNote('');
    setPendingCrypto(null);
    try {
      const payload = typeof input === 'string' ? { packId: input, payCurrency, method: payMethod } : { tokens: input.tokens, payCurrency, method: payMethod };
      const res = await swayApi.buyTokens(payload);
      if (res.pending && res.provider === 'breb' && res.paymentId) {
        setPendingBreb({
          paymentId: res.paymentId,
          reference: res.paymentRef || `SWAY-${res.paymentId}`,
          amountCop: res.amountCop || 0,
          brebKey: res.brebKey || '',
          tokens: res.pack.tokens,
        });
        setNote(res.message || 'Paga por Bre-B y reporta el pago.');
        return;
      }
      if (res.pending && res.checkoutUrl) {
        window.location.href = res.checkoutUrl;
        return;
      }
      if (res.pending && res.paymentId && res.payAddress) {
        setPendingCrypto({
          paymentId: res.paymentId,
          provider: res.provider || 'nowpayments',
          paymentRef: res.paymentRef || '',
          payAddress: res.payAddress,
          payAmount: res.payAmount ?? res.pack.priceUsd,
          payCurrency: res.payCurrency || payCurrency,
          networkLabel: res.networkLabel || '',
          expiresAt: res.expiresAt || '',
          qrUri: res.qrUri || res.payAddress,
          billingDescriptor: res.billingDescriptor,
          tokensAmount: res.pack.tokens,
          amountUsd: res.pack.priceUsd,
          kind: 'tokens',
        });
        setNote(res.message || 'Pago iniciado. Envía el monto exacto en USDT para acreditar tus tokens.');
        return;
      }
      const next = await swayApi.wallet();
      setWallet(next);
      if (res.wallet) onUpdated?.(res.wallet);
      if (typeof input !== 'string') setCustomQty('');
      setNote(
        res.membershipNote
          ? `+${res.pack.tokens} tokens acreditados ($${res.pack.priceUsd.toFixed(2)} USD). ${res.membershipNote}`
          : `+${res.pack.tokens} tokens acreditados ($${res.pack.priceUsd.toFixed(2)} USD).`
      );
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo completar la compra.');
    } finally {
      setBusyPack('');
    }
  };

  const requestPayout = async () => {
    if (payoutBusy) return;
    if (wallet?.verifiedApp === false) {
      setNote('Debes verificar tu cuenta para poder retirar dinero');
      return;
    }
    if (!wallet?.canRequestPayout) return;
    setPayoutBusy(true);
    setNote('');
    try {
      const res = await swayApi.requestWithdrawal();
      const next = await swayApi.wallet();
      setWallet(next);
      onUpdated?.(res.wallet);
      setNote(res.message || `Solicitud de pago en proceso. El dinero llega a tu cuenta en ${PAYOUT_ETA_LABEL}.`);
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo solicitar el pago.');
    } finally {
      setPayoutBusy(false);
    }
  };

  const packs = wallet?.packs?.length ? wallet.packs : [...TOKEN_PACKS];
  const parsedCustom = Number(customQty.replace(/\D/g, '')) || 0;
  const customValid = Number.isInteger(parsedCustom) && parsedCustom >= TOKEN_CUSTOM_MIN && parsedCustom <= TOKEN_CUSTOM_MAX;
  const customUsd = customValid ? tokenPriceUsd(parsedCustom) : 0;
  const earnedTokens = wallet?.earnedTokens ?? 0;
  const earnedUsd = wallet?.earnedUsd ?? 0;
  const availableTokens = wallet?.availableTokens ?? earnedTokens;
  const availableUsd = wallet?.availableUsd ?? earnedUsd;
  const cutoff = getCurrentCutoffWindow(new Date(), availableTokens);
  const isCutoffToday = wallet?.isCutoffToday ?? cutoff.isCutoffToday;
  const nextCutoffLabel = wallet?.nextCutoffLabel || cutoff.nextCutoff.label;
  const nextCutoffs = wallet?.nextCutoffs?.length ? wallet.nextCutoffs : cutoff.nextCutoffs;
  const canRequestPayout = Boolean(wallet?.canRequestPayout ?? cutoff.canRequestPayout);
  const payoutReason = canRequestPayout
    ? ''
    : !cutoff.meetsMinimum && !isCutoffToday
      ? `Te faltan $${cutoff.missingUsd.toFixed(2)} USD (${cutoff.missingTokens.toLocaleString('es-CO')} tokens) para llegar a $${MIN_WITHDRAWAL_USD} USD. Próximo corte: ${nextCutoffLabel}.`
      : !cutoff.meetsMinimum
        ? `Hoy es fecha de corte, pero te faltan $${cutoff.missingUsd.toFixed(2)} USD (${cutoff.missingTokens.toLocaleString('es-CO')} tokens) para llegar al mínimo de $${MIN_WITHDRAWAL_USD} USD.`
        : `Ya alcanzas el mínimo de $${MIN_WITHDRAWAL_USD} USD. Podrás solicitar tu pago el ${nextCutoffLabel}.`;

  const modal = (
    <div
      className="sway-dialog-overlay fixed inset-0 z-[120] flex items-center justify-center px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="token-wallet-title"
      onClick={onClose}
    >
      <div
        className="sway-dialog max-h-[86dvh] w-full phl:max-h-[92dvh] max-w-sm overflow-y-auto rounded-[1.15rem] px-5 py-5 text-[#f3ebe3]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Coins className="h-5 w-5 text-[#C17A4A]" strokeWidth={1.8} />
            <h2 id="token-wallet-title" className="font-sway text-[1.45rem] leading-none">Tokens y saldo</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="rounded-[0.5rem] border border-[#b0947a]/25 p-1.5 text-[#f3ebe3]/70">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 rounded-[0.85rem] border border-[#C17A4A]/28 bg-[#1c1816] px-4 py-3">
          <p className="text-[0.68rem] uppercase tracking-[0.14em] text-[#C17A4A]/80">Tu saldo</p>
          <p className="mt-1 font-sway text-[1.85rem] leading-none text-[#f3ebe3]">
            {wallet ? `${wallet.balance} tokens` : '…'}
          </p>
          <p className="mt-1 text-[0.72rem] text-[#f3ebe3]/65">
            Referencia: ~${USER_USD_PER_TOKEN.toFixed(2)} USD por token
          </p>
          {wallet && (
            <p className="mt-1 text-[0.74rem] text-[#f3ebe3]/78">
              Equivalente aproximado: ${tokenApproxUsd(wallet.balance, wallet.userUsdPerToken || USER_USD_PER_TOKEN).toFixed(2)} USD
              {' · '}≈ ${formatCopFromUsd(tokenApproxUsd(wallet.balance, wallet.userUsdPerToken || USER_USD_PER_TOKEN), wallet.usdCopRate || DEFAULT_USD_COP_RATE)} COP
            </p>
          )}
          {(wallet?.giftTokens ?? 0) > 0 && (
            <p className="mt-1.5 rounded-[0.55rem] border border-[#C17A4A]/30 bg-[#C17A4A]/10 px-2.5 py-1.5 text-[0.72rem] text-[#f0c9a6]">
              Incluye {wallet?.giftTokens} tokens de regalo (no transferibles · solo uso en la app).
            </p>
          )}
          {wallet?.membershipActive && wallet.membershipUntil ? (
            <p className="mt-1.5 text-[0.76rem] leading-snug text-[#e0b08a]">
              Tu membresía sigue activa hasta el {membershipDate(wallet.membershipUntil)}. Recargar tokens no la renueva ni la vuelve a cobrar.
            </p>
          ) : (
            <p className="mt-1.5 text-[0.76rem] leading-snug text-[#f3ebe3]/62">
              Recarga tokens para Club de fans, propinas, contenido exclusivo e impulso.
            </p>
          )}
        </div>

        <div className="mt-4">
          <p className="text-[0.7rem] uppercase tracking-[0.14em] text-[#C17A4A]/80">Recargar tokens</p>
          <p className="mt-1 text-[0.74rem] leading-snug text-[#f3ebe3]/62">
            $0.10 USD por token. Tarjeta, PSE, Nequi y Daviplata se acreditan al confirmar la pasarela. Bre-B se acredita cuando aprobamos el pago.
          </p>
          <div className="mt-2.5 grid grid-cols-3 gap-1.5">
            {([
              ['gateway', 'Pasarela'],
              ['breb', 'Bre-B'],
              ['usdt', 'USDT'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setPayMethod(id)}
                className={`sway-chip sway-chip-sm ${payMethod === id ? 'sway-chip-on' : ''}`}
              >
                {label}
              </button>
            ))}
          </div>
          {pendingBreb && (
            <div className="mt-3 rounded-[0.75rem] border border-[#C17A4A]/30 bg-[#1c1816] px-3 py-3">
              <p className="text-[0.82rem] text-[#f3ebe3]">Paga ${pendingBreb.amountCop.toLocaleString('es-CO')} COP por Bre-B.</p>
              <p className="mt-1 text-[0.78rem] text-[#e0b08a]">Llave: {pendingBreb.brebKey || 'Pendiente de configurar'}</p>
              <p className="mt-1 text-[0.76rem] text-[#f3ebe3]/65">Referencia: {pendingBreb.reference}</p>
              <button
                type="button"
                className="mt-2 rounded-[0.55rem] bg-[#C17A4A] px-3 py-1.5 text-[0.78rem] font-medium text-[#16110d]"
                onClick={() => {
                  void swayApi.reportBreB(pendingBreb.paymentId, `Pago reportado ${pendingBreb.reference}`).then(() => {
                    setNote('Pago reportado. Los tokens se cargan cuando lo aprobemos.');
                  }).catch((err) => setNote(err instanceof Error ? err.message : 'No se pudo reportar.'));
                }}
              >
                Ya pagué
              </button>
            </div>
          )}
          <div className="mt-2.5 flex items-center gap-1.5">
            {USDT_NETWORK_OPTIONS.map((net) => (
              <button
                key={net.code}
                type="button"
                onClick={() => setPayCurrency(net.code)}
                className={`flex-1 rounded-[0.5rem] border px-2 py-1.5 text-[0.7rem] font-medium transition-colors ${
                  payCurrency === net.code
                    ? 'border-[#C17A4A] bg-[#C17A4A]/22 text-[#f6dcc4]'
                    : 'border-[#b0947a]/22 bg-[#16120f] text-[#f3ebe3]/62 hover:border-[#C17A4A]/45'
                }`}
              >
                {net.label}
              </button>
            ))}
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            {packs.map((pack) => (
              <button
                key={pack.id}
                type="button"
                disabled={Boolean(busyPack)}
                onClick={() => setPendingBuy(pack.id)}
                className="flex flex-col items-start justify-between rounded-[0.8rem] border border-[#C17A4A]/32 bg-[#1c1510] px-3 py-3 text-left transition-colors hover:border-[#C17A4A]/65 disabled:opacity-50"
              >
                <span className="font-sway text-[1.15rem] leading-none text-[#f3ebe3]">{pack.tokens.toLocaleString('es-CO')} tokens</span>
                {'unitPrice' in pack && pack.unitPrice && (
                  <span className="mt-1 text-[0.65rem] text-[#f3ebe3]/76">{pack.unitPrice}/token</span>
                )}
                <span className="mt-2 inline-flex rounded-[0.45rem] bg-[#C17A4A] px-2.5 py-1 text-[0.78rem] font-medium text-[#16110d]">
                  {busyPack === pack.id ? '…' : `$${pack.priceUsd} USD`}
                </span>
              </button>
            ))}
          </div>

          <div className="mt-3 rounded-[0.8rem] border border-[#b0947a]/24 bg-[#16120f]/90 p-3">
            <label htmlFor="custom-token-qty" className="block text-[0.66rem] uppercase tracking-[0.14em] text-[#d8c4a8]/75">
              Cantidad personalizada
            </label>
            <div className="mt-1.5 flex items-center gap-2">
              <input
                id="custom-token-qty"
                inputMode="numeric"
                value={customQty}
                onChange={(e) => setCustomQty(e.target.value.replace(/\D/g, '').slice(0, 5))}
                placeholder="Ej. 245"
                className="sway-field h-10 min-w-0 flex-1 rounded-[0.45rem] px-3 text-sm text-[#f3ebe3] outline-none placeholder:text-[#f3ebe3]/35"
              />
              <button
                type="button"
                disabled={!customValid || Boolean(busyPack)}
                onClick={() => setPendingBuy({ tokens: parsedCustom })}
                className={`h-10 shrink-0 rounded-[0.55rem] px-3.5 text-[0.8rem] font-medium transition-colors disabled:opacity-40 ${RECHARGE_BTN_CLASS}`}
              >
                {busyPack === 'custom' ? '…' : 'Recargar'}
              </button>
            </div>
            <p className="mt-1.5 text-[0.74rem] text-[#f0c9a6]">
              {customValid
                ? `${parsedCustom.toLocaleString('es-CO')} tokens = $${customUsd.toFixed(2)} USD`
                : `Escribe cualquier cantidad (${TOKEN_CUSTOM_MIN} a ${TOKEN_CUSTOM_MAX}) · 1 token = $${USER_USD_PER_TOKEN.toFixed(2)} USD`}
            </p>
            {wallet?.rechargeLimits && (
              <p className="mt-1 text-[0.68rem] text-[#f3ebe3]/74">
                Límites de seguridad: {wallet.rechargeLimits.dailyRemaining.toLocaleString('es-CO')} / {DAILY_RECHARGE_LIMIT_TOKENS.toLocaleString('es-CO')} tokens hoy · {wallet.rechargeLimits.weeklyRemaining.toLocaleString('es-CO')} / {WEEKLY_RECHARGE_LIMIT_TOKENS.toLocaleString('es-CO')} esta semana.
              </p>
            )}
          </div>

          {pendingCrypto && (
            <CryptoPaymentBox
              payment={pendingCrypto}
              onConfirmed={(updatedWallet) => {
                setWallet(updatedWallet);
                onUpdated?.(updatedWallet);
                setNote('¡Recarga confirmada! Tus tokens ya están disponibles.');
              }}
              onClose={() => setPendingCrypto(null)}
            />
          )}

          <div className="mt-3 rounded-[0.75rem] border border-[#b0947a]/18 bg-[#15110f]/80 px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[0.72rem] font-medium text-[#f3ebe3]/75">Pago con tarjeta — Próximamente</span>
              <span className="rounded-[0.35rem] border border-[#b0947a]/25 px-1.5 py-0.5 text-[0.62rem] uppercase tracking-[0.08em] text-[#f3ebe3]/74">
                Fase 2
              </span>
            </div>
            <p className="mt-1 text-[0.67rem] leading-snug text-[#f3ebe3]/76">
              Facturación discreta ({wallet?.paymentGateway?.billingDescriptor || 'SWAY DIGITAL SERVICES'}). Sin referencias explícitas en tu extracto.
            </p>
          </div>
        </div>

        {showEarnings && (
          <div className="mt-4 rounded-[0.85rem] border border-[#b0947a]/18 bg-[#1c1816] px-4 py-3">
            <p className="text-[0.68rem] uppercase tracking-[0.14em] text-[#C17A4A]/80">Mis ingresos</p>
            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <p className="font-sway text-[1.45rem] leading-none text-[#f3ebe3]">
                ${earnedUsd.toFixed(2)} USD
              </p>
              <p className="text-[0.74rem] text-[#f3ebe3]/58">{earnedTokens.toLocaleString('es-CO')} tokens</p>
            </div>
            <p className="mt-1 text-[0.7rem] text-[#f3ebe3]/58">
              Equivalencia: ${CREATOR_USD_PER_TOKEN.toFixed(2)} USD/token · Próximos cortes: {nextCutoffs.map((c) => c.label).join(' y ')}
            </p>
            <div className="mt-2 space-y-0.5 text-[0.7rem] leading-snug text-[#f3ebe3]/68">
              {PAYOUT_CUTOFF_MESSAGE_LINES.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-[0.3rem] bg-white/10">
              <div className="h-full rounded-[0.3rem] bg-[#C17A4A]" style={{ width: `${Math.min(100, Math.round((availableUsd / MIN_WITHDRAWAL_USD) * 100))}%` }} />
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[0.68rem] text-[#f3ebe3]/76">
              <span>Saldo actual: ${availableUsd.toFixed(2)} USD</span>
              <span>Mínimo ${MIN_WITHDRAWAL_USD} USD ({MIN_WITHDRAWAL_TOKENS}t)</span>
            </div>
            <button
              type="button"
              disabled={payoutBusy || (wallet?.verifiedApp !== false && !canRequestPayout)}
              onClick={() => void requestPayout()}
              className="mt-3 flex h-10 w-full items-center justify-center rounded-[0.7rem] bg-[#C17A4A] text-[0.84rem] font-medium text-[#16110d] disabled:bg-[#241c18] disabled:text-[#f3ebe3]/74 disabled:border disabled:border-[#C17A4A]/25"
            >
              {payoutBusy ? 'Procesando…' : 'Solicitar pago'}
            </button>
            {!canRequestPayout && payoutReason && (
              <p className="mt-2 text-[0.7rem] leading-snug text-[#f3ebe3]/58">{payoutReason}</p>
            )}
          </div>
        )}

        {note && (
          <p className={`mt-3 text-center text-[0.8rem] ${note.includes('verificar tu cuenta') ? 'text-[#e8a0a0]' : 'text-[#a8d4b4]'}`}>{note}</p>
        )}
      </div>
    </div>
  );
  return (
    <>
      {typeof document !== 'undefined' ? createPortal(modal, document.body) : modal}
      <WelcomeTokensNotice
        open={welcomeOpen}
        copRate={wallet?.usdCopRate || DEFAULT_USD_COP_RATE}
        onClose={() => {
          setWelcomeOpen(false);
          setWallet((prev) => (prev ? { ...prev, welcomeNotice: false } : prev));
          void swayApi.ackWelcomeNotice().catch(() => {});
        }}
      />
      <BillingNoticeModal
        open={pendingBuy !== null}
        busy={Boolean(busyPack)}
        onCancel={() => setPendingBuy(null)}
        onConfirm={() => {
          const next = pendingBuy;
          setPendingBuy(null);
          if (next !== null) void buy(next);
        }}
      />
    </>
  );
}

/** Botón de impulso en el perfil de la acompañante: rojo con contador en tiempo real cuando está activo. */
function BoostActionButton({ person, onClick }: { person: SwayPerson; onClick: () => void }) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const untilMs = Date.parse(String(person.boostUntil || ''));
  const active = Boolean(person.boostActive) || (Number.isFinite(untilMs) && untilMs > nowMs);
  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [active, person.boostUntil]);
  const liveLabel = active ? boostRemainingLabel(person.boostUntil, nowMs) : '';
  const isLive = Boolean(liveLabel);
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center justify-between gap-2 rounded-[0.75rem] px-3.5 py-2.5 text-left transition-colors ${
        isLive
          ? 'border border-red-500/80 bg-red-600/24 text-red-100 shadow-[0_6px_18px_rgba(220,38,38,0.28)] hover:bg-red-600/32'
          : 'bg-[#C17A4A] text-[#16110d] shadow-[0_6px_18px_rgba(193,122,74,0.28)]'
      }`}
    >
      <span className="inline-flex items-center gap-2 text-[0.88rem] font-semibold">
        <Sparkles className={`h-4 w-4 shrink-0 ${isLive ? 'text-red-400' : ''}`} strokeWidth={2} aria-hidden />
        {isLive ? 'Impulso activo' : 'Impulsar'}
      </span>
      <span className={`text-[0.74rem] font-medium tabular-nums ${isLive ? 'text-red-200' : 'text-[#16110d]/85'}`}>
        {isLive ? liveLabel : `${boostCostForCity(person.city)} tokens · ${BOOST_DURATION_HOURS}h`}
      </span>
    </button>
  );
}

/** Modal «Impulsar» en el perfil de la acompañante (50 tokens / 24 horas). */
function BoostProfileModal({
  person,
  onClose,
  onBoosted,
}: {
  person: SwayPerson;
  onClose: () => void;
  onBoosted: (profile: SwayPerson) => void;
}) {
  const cost = boostCostForCity(person.city);
  const [balance, setBalance] = useState<number>(person.tokenBalance ?? 0);
  const [loadingWallet, setLoadingWallet] = useState(true);
  const [boostBusy, setBoostBusy] = useState(false);
  const [buyBusy, setBuyBusy] = useState('');
  const [customQty, setCustomQty] = useState('');
  const [pendingBuy, setPendingBuy] = useState<string | { tokens: number } | null>(null);
  const [note, setNote] = useState('');
  const [errorNote, setErrorNote] = useState('');

  useEffect(() => {
    swayApi.wallet()
      .then((w) => setBalance(w.balance))
      .catch(() => undefined)
      .finally(() => setLoadingWallet(false));
  }, []);

  const [nowMs, setNowMs] = useState(() => Date.now());
  const boostActiveNow = Boolean(person.boostUntil && Date.parse(person.boostUntil) > nowMs);
  useEffect(() => {
    if (!boostActiveNow) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [boostActiveNow, person.boostUntil]);
  const hasEnough = balance >= cost;
  const missing = Math.max(0, cost - balance);
  const activeLabel = boostActiveNow ? boostRemainingLabel(person.boostUntil, nowMs) : '';
  const quickPacks: Array<{ id: string; tokens: number; priceUsd: number; payload: string | { tokens: number } }> = [
    { id: 'b50', tokens: 50, priceUsd: tokenPriceUsd(50), payload: { tokens: 50 } },
    { id: 'p100', tokens: 100, priceUsd: tokenPriceUsd(100), payload: 'p100' },
    { id: 'p500', tokens: 500, priceUsd: tokenPriceUsd(500), payload: 'p500' },
  ];
  const parsedCustom = Number(customQty.replace(/\D/g, '')) || 0;
  const customValid = Number.isInteger(parsedCustom) && parsedCustom >= TOKEN_CUSTOM_MIN && parsedCustom <= TOKEN_CUSTOM_MAX;
  const customUsd = customValid ? tokenPriceUsd(parsedCustom) : 0;

  const activateBoost = async () => {
    if (boostBusy || !hasEnough) return;
    setBoostBusy(true);
    setErrorNote('');
    setNote('');
    try {
      const res = await swayApi.boostProfile();
      setBalance(res.wallet.balance);
      onBoosted(res.profile);
      setNote(`¡Perfil impulsado por ${BOOST_DURATION_HOURS} horas!`);
    } catch (err) {
      setErrorNote(err instanceof Error ? err.message : 'No se pudo activar el impulso.');
    } finally {
      setBoostBusy(false);
    }
  };

  const executeBuyTokens = async (payload: string | { tokens: number }) => {
    if (buyBusy) return;
    const key = typeof payload === 'string' ? payload : String(payload.tokens);
    setBuyBusy(key);
    setErrorNote('');
    setNote('');
    try {
      const res = await swayApi.buyTokens(payload);
      if (res.pending) {
        setNote(res.message || 'Pago iniciado. Abre tu billetera para completar el pago USDT y acreditar tus tokens.');
      } else if (res.wallet) {
        setBalance(res.wallet.balance);
        setCustomQty('');
        onBoosted({ ...person, tokenBalance: res.wallet.balance });
        setNote(`+${res.pack.tokens} tokens acreditados ($${res.pack.priceUsd.toFixed(2)} USD). Ya puedes impulsar tu perfil.`);
      }
    } catch (err) {
      setErrorNote(err instanceof Error ? err.message : 'No se pudo completar la recarga de tokens.');
    } finally {
      setBuyBusy('');
    }
  };

  const modal = (
    <div
      className="sway-dialog-overlay fixed inset-0 z-[125] flex items-center justify-center px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="boost-profile-title"
      onClick={onClose}
    >
      <div
        className="sway-dialog max-h-[88dvh] w-full max-w-sm overflow-y-auto rounded-[1.15rem] px-5 py-5 text-[#f3ebe3]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#C17A4A]" strokeWidth={1.8} />
            <h2 id="boost-profile-title" className="font-sway text-[1.45rem] leading-none">Impulsar perfil</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="rounded-[0.5rem] border border-[#b0947a]/25 p-1.5 text-[#f3ebe3]/70">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-2 rounded-[0.85rem] border border-[#C17A4A]/28 bg-[#1c1510]/90 px-4 py-3.5 text-[0.84rem] leading-relaxed text-[#f3ebe3]/85">
          <p className="font-medium text-[#f3ebe3]">Impulsa tu perfil por {BOOST_DURATION_HOURS} horas.</p>
          <p>Aparecerás más en el feed, en mensajes y en recomendaciones.</p>
          <p>Aumenta tus posibilidades de ser contactada o de vender contenido.</p>
          <p className="pt-1 font-medium text-[#f0c9a6]">Costo: {cost} tokens.</p>
        </div>

        {activeLabel && (
          <div className="mt-3 rounded-[0.8rem] border border-red-500/65 bg-red-600/20 px-3.5 py-2.5 text-[0.78rem] text-red-100">
            <p className="font-semibold tabular-nums text-red-200">{activeLabel}</p>
            <p className="mt-0.5 text-[0.72rem] text-red-100/80">
              Si impulsas de nuevo, se suman {BOOST_DURATION_HOURS} horas adicionales.
            </p>
          </div>
        )}

        <div className="mt-3 flex items-center justify-between rounded-[0.8rem] border border-[#b0947a]/22 bg-[#16120f]/90 px-3.5 py-2.5">
          <span className="text-[0.78rem] text-[#f3ebe3]/68">Tu saldo actual</span>
          <span className="inline-flex items-center gap-1 font-sway text-[1.15rem] text-[#f3ebe3]">
            <Coins className="h-3.5 w-3.5 text-[#C17A4A]" strokeWidth={1.8} />
            {loadingWallet ? '…' : `${balance} tokens`}
          </span>
        </div>

        {hasEnough ? (
          <button
            type="button"
            disabled={boostBusy || loadingWallet}
            onClick={() => void activateBoost()}
            className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-[0.8rem] bg-[#C17A4A] text-[0.9rem] font-medium text-[#16110d] disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" strokeWidth={1.9} />
            {boostBusy ? 'Activando impulso…' : `Impulsar por ${cost} tokens`}
          </button>
        ) : (
          <div className="mt-4 rounded-[0.9rem] border border-[#C17A4A]/30 bg-[#16120f]/95 p-3.5">
            <p className="text-[0.78rem] font-medium text-[#f0c9a6]">
              Te faltan {missing} tokens para impulsar tu perfil.
            </p>
            <p className="mt-1 text-[0.72rem] text-[#f3ebe3]/62">
              Recarga tokens aquí mismo y activa tu impulso al instante (1 token = ${TOKEN_PRICE_USD.toFixed(2)} USD).
            </p>
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              {quickPacks.map((pack) => (
                <button
                  key={pack.id}
                  type="button"
                  disabled={Boolean(buyBusy)}
                  onClick={() => setPendingBuy(pack.payload)}
                  className="flex flex-col items-center justify-center rounded-[0.7rem] border border-[#C17A4A]/35 bg-[#1c1510] px-2 py-2.5 text-center transition-colors hover:border-[#C17A4A]/70 disabled:opacity-50"
                >
                  <span className="font-sway text-[1rem] leading-none text-[#f3ebe3]">{pack.tokens}t</span>
                  <span className="mt-1 text-[0.7rem] font-medium text-[#C17A4A]">
                    {buyBusy === (typeof pack.payload === 'string' ? pack.payload : String(pack.payload.tokens)) ? '…' : `$${pack.priceUsd} USD`}
                  </span>
                </button>
              ))}
            </div>
            <div className="mt-2.5 flex items-center gap-2">
              <input
                inputMode="numeric"
                value={customQty}
                onChange={(e) => setCustomQty(e.target.value.replace(/\D/g, '').slice(0, 5))}
                placeholder={`Otra cantidad (ej. ${Math.max(50, missing)})`}
                className="sway-field h-10 min-w-0 flex-1 rounded-[0.45rem] px-3 text-xs text-[#f3ebe3] outline-none placeholder:text-[#f3ebe3]/35"
              />
              <button
                type="button"
                disabled={!customValid || Boolean(buyBusy)}
                onClick={() => setPendingBuy({ tokens: parsedCustom })}
                className={`h-10 shrink-0 rounded-[0.55rem] px-3 text-[0.78rem] font-medium transition-colors disabled:opacity-40 ${RECHARGE_BTN_CLASS}`}
              >
                {buyBusy && customValid && buyBusy === String(parsedCustom) ? '…' : 'Recargar tokens'}
              </button>
            </div>
            {customValid && (
              <p className="mt-1.5 text-[0.72rem] text-[#f0c9a6]">
                {parsedCustom} tokens = ${customUsd.toFixed(2)} USD
              </p>
            )}
          </div>
        )}

        {note && <p className="mt-3 text-center text-[0.8rem] text-[#a8d4b4]">{note}</p>}
        {errorNote && <p className="mt-3 text-center text-[0.8rem] text-[#e0b08a]">{errorNote}</p>}
      </div>
    </div>
  );

  return (
    <>
      {typeof document !== 'undefined' ? createPortal(modal, document.body) : modal}
      <BillingNoticeModal
        open={pendingBuy !== null}
        busy={Boolean(buyBusy)}
        onCancel={() => setPendingBuy(null)}
        onConfirm={() => {
          const next = pendingBuy;
          setPendingBuy(null);
          if (next) void executeBuyTokens(next);
        }}
      />
    </>
  );
}

function ExclusiveUnlockModal({
  post,
  onClose,
  onBuyTokens,
  onUnlocked,
}: {
  post: SwayPost;
  onClose: () => void;
  onBuyTokens: () => void;
  onUnlocked: (updated: SwayPost) => void;
}) {
  const [balance, setBalance] = useState<number | null>(null);
  const [hasMembership, setHasMembership] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const listPrice = post.priceTokens || 50;
  const price = memberPrice(listPrice, hasMembership);

  useEffect(() => {
    swayApi
      .wallet()
      .then((w) => {
        setBalance(w.balance);
        setHasMembership(Boolean(w.membershipActive));
      })
      .catch(() => setBalance(0));
  }, []);

  const hasEnough = balance !== null && balance >= price;
  const missingTokens = balance !== null && balance < price ? price - balance : 0;

  const confirm = async () => {
    if (busy) return;
    if (!hasEnough) {
      onBuyTokens();
      return;
    }
    setBusy(true);
    setNote('');
    try {
      const res = await swayApi.unlockPost(post.id);
      onUnlocked(res.post);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo desbloquear.';
      setNote(msg);
      if (/tokens|saldo/i.test(msg)) {
        swayApi.wallet().then((w) => setBalance(w.balance)).catch(() => {});
      }
      setBusy(false);
    }
  };

  const modal = (
    <div
      className="sway-dialog-overlay fixed inset-0 z-[120] flex items-center justify-center px-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exclusive-unlock-title"
      onClick={onClose}
    >
      <div
        className="sway-dialog w-full max-w-sm rounded-[1.15rem] px-5 py-6 text-center text-[#f3ebe3]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-[0.7rem] border border-[#C17A4A]/45 bg-[#C17A4A]/12 text-[#C17A4A]">
          <Lock className="h-5 w-5" strokeWidth={1.8} />
        </div>
        <h2 id="exclusive-unlock-title" className="mt-3 font-sway text-[1.5rem] leading-tight">Contenido exclusivo</h2>
        <p className="mt-2.5 text-[0.86rem] leading-relaxed text-[#f3ebe3]/74">
          Desbloqueo permanente de <span className="text-[#f3ebe3]">{post.author.alias}</span> por{' '}
          <span className="font-medium text-[#C17A4A]">{price} tokens</span>
          {hasMembership && price < listPrice ? (
            <span className="ml-1 text-[0.74rem] text-[#f0c9a6]/80">(15% dto. membresía)</span>
          ) : null}
          .
        </p>

        <div className="mt-4 rounded-[0.75rem] border border-[#b0947a]/20 bg-[#1c1816] px-4 py-2.5 text-[0.82rem] text-[#f3ebe3]/80">
          Tu saldo:{' '}
          <span className="font-medium text-[#f3ebe3]">{balance === null ? '…' : `${balance} tokens`}</span>
        </div>

        {balance !== null && !hasEnough && (
          <p className="mt-3 rounded-[0.65rem] border border-[#C17A4A]/40 bg-[#C17A4A]/12 px-3 py-2 text-[0.78rem] leading-snug text-[#f0c9a6]">
            No tienes suficientes tokens (te faltan {missingTokens}). Recarga tokens para desbloquear este contenido.
          </p>
        )}

        {note && <p className="mt-3 text-[0.78rem] text-[#e8a0a0]">{note}</p>}

        <div className="mt-5 space-y-2">
          {hasEnough ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => void confirm()}
              className="sway-btn sway-btn-primary h-11 w-full text-[0.95rem] disabled:opacity-50"
            >
              {busy ? 'Desbloqueando…' : `Desbloquear · ${price} tokens`}
            </button>
          ) : (
            <button
              type="button"
              onClick={onBuyTokens}
              className={`sway-btn h-11 w-full text-[0.95rem] ${RECHARGE_BTN_CLASS}`}
            >
              Recargar tokens
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="sway-btn sway-btn-ghost h-11 w-full text-[0.86rem]"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
}

function MyFansModal({
  onClose,
  onOpenPerson,
}: {
  onClose: () => void;
  onOpenPerson?: (id: number) => void;
}) {
  const [fans, setFans] = useState<{ id: number; alias: string; photo: string; expiresAt: string }[] | null>(null);
  const [note, setNote] = useState('');

  useEffect(() => {
    swayApi
      .myFans()
      .then((res) => setFans(res.fans || []))
      .catch(() => {
        setFans([]);
        setNote('No se pudo cargar tu club de fans.');
      });
  }, []);

  const modal = (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#0c0c0c]/78 px-4 backdrop-blur-[4px]"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="max-h-[82dvh] w-full phl:max-h-[92dvh] max-w-sm overflow-y-auto rounded-[1.25rem] border border-[#C17A4A]/35 bg-gradient-to-b from-[#1c1816] to-[#12100e] px-5 py-5 text-[#f3ebe3] shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Crown className="h-5 w-5 text-[#C17A4A]" strokeWidth={1.8} />
            <h2 className="font-sway text-[1.45rem] leading-none">Mi club de fans</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="rounded-full border border-[#b0947a]/25 p-1.5 text-[#f3ebe3]/70">
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-1.5 text-[0.76rem] text-[#f3ebe3]/55">Solo tú puedes ver quiénes son tus fans activos.</p>

        {note && <p className="mt-3 text-sm text-[#e8a0a0]">{note}</p>}

        <div className="mt-4 space-y-2">
          {fans === null && <p className="py-4 text-center text-sm text-[#f3ebe3]/76">Cargando…</p>}
          {fans && fans.length === 0 && (
            <p className="rounded-[0.95rem] border border-[#b0947a]/18 bg-[#16120f]/65 px-4 py-5 text-center text-sm text-[#f3ebe3]/55">
              Aún no tienes fans activos.
            </p>
          )}
          {fans &&
            fans.map((fan) => (
              <button
                key={fan.id}
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPerson?.(fan.id);
                }}
                className="flex w-full items-center gap-3 rounded-[0.95rem] border border-[#b0947a]/22 bg-[#16120f]/75 px-3.5 py-2.5 text-left transition-colors hover:border-[#C17A4A]/50"
              >
                <Face person={{ alias: fan.alias, photo: fan.photo }} size="h-10 w-10" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-sway text-[1.08rem] leading-tight text-[#f3ebe3]">{fan.alias}</p>
                  <p className="mt-0.5 text-[0.72rem] text-[#f3ebe3]/55">
                    Vence {new Date(fan.expiresAt).toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-[#f3ebe3]/72" />
              </button>
            ))}
        </div>
      </div>
    </div>
  );
  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
}

function TokenHistoryModal({ onClose }: { onClose: () => void }) {
  const [history, setHistory] = useState<SwayTokenLedgerEntry[] | null>(null);
  const [wallet, setWallet] = useState<SwayWallet | null>(null);
  const [note, setNote] = useState('');

  useEffect(() => {
    Promise.all([swayApi.tokensHistory(), swayApi.wallet().catch(() => null)])
      .then(([res, w]) => {
        setHistory(res.history || []);
        setWallet(w);
      })
      .catch(() => setNote('No se pudo cargar el historial de tokens.'));
  }, []);

  const rows = history || [];
  const modal = (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#0c0c0c]/78 px-4 backdrop-blur-[4px]"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="max-h-[85dvh] w-full phl:max-h-[92dvh] max-w-sm overflow-y-auto rounded-[1.25rem] border border-[#C17A4A]/35 bg-gradient-to-b from-[#1c1816] to-[#12100e] px-5 py-5 text-[#f3ebe3] shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Coins className="h-5 w-5 text-[#C17A4A]" strokeWidth={1.8} />
            <h2 className="font-sway text-[1.4rem] leading-none">Historial de tokens</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="rounded-full border border-[#b0947a]/25 p-1.5 text-[#f3ebe3]/70">
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-1.5 text-xs text-[#f3ebe3]/58">
          Recargas, gastos (propinas, Club de Fans, contenido exclusivo e impulsos), fecha y tu saldo actual.
        </p>

        {wallet && (
          <div className="mt-3 rounded-[0.9rem] border border-[#C17A4A]/30 bg-[#16120f]/85 px-3.5 py-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[0.66rem] uppercase tracking-[0.14em] text-[#C17A4A]/85">Saldo actual</span>
              <span className="font-sway text-[1.3rem] leading-none text-[#f3ebe3]">
                {wallet.balance.toLocaleString('es-CO')} tokens
              </span>
            </div>
            {(wallet.giftTokens ?? 0) > 0 && (
              <p className="mt-1 text-[0.68rem] text-[#f0c9a6]">
                Incluye {wallet.giftTokens} tokens de regalo (no transferibles · solo uso en la app).
              </p>
            )}
          </div>
        )}

        {note && <p className="mt-3 text-xs text-[#e8a0a0]">{note}</p>}

        <div className="mt-4 space-y-2">
          {history === null && !note && <p className="py-5 text-center text-sm text-[#f3ebe3]/76">Cargando…</p>}
          {history !== null && rows.length === 0 && (
            <p className="rounded-[0.95rem] border border-[#b0947a]/18 bg-[#16120f]/65 px-4 py-5 text-center text-sm text-[#f3ebe3]/55">
              Aún no tienes movimientos de tokens.
            </p>
          )}
          {rows.map((tx) => {
            const incoming = tx.direction === 'in';
            const dateStr = new Date(tx.createdAt.includes('T') ? tx.createdAt : `${tx.createdAt.replace(' ', 'T')}Z`).toLocaleDateString('es-CO', {
              day: '2-digit',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            });
            const kindTag =
              tx.kind === 'recharge'
                ? 'Recarga'
                : tx.kind === 'gift_membership'
                  ? 'Regalo · No transferible'
                  : incoming
                    ? 'Ingreso'
                    : 'Gasto';
            return (
              <div
                key={tx.id}
                className="flex items-start justify-between gap-3 rounded-[0.9rem] border border-[#b0947a]/20 bg-[#16120f]/75 px-3.5 py-2.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium leading-snug text-[#f3ebe3]/92">
                    {tx.label}
                    {tx.peerAlias ? ` · ${tx.peerAlias}` : ''}
                  </p>
                  {tx.note && <p className="mt-0.5 text-[0.7rem] leading-snug text-[#f3ebe3]/62">{tx.note}</p>}
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[0.66rem] text-[#f3ebe3]/74">
                    <span>{dateStr}</span>
                    <span className="rounded bg-[#C17A4A]/16 px-1.5 py-0.5 text-[0.62rem] text-[#f0c9a6]">
                      {kindTag}
                    </span>
                  </div>
                </div>
                <span className={`shrink-0 text-sm font-medium tabular-nums ${incoming ? 'text-[#6ee7a8]' : 'text-[#e8a0a0]'}`}>
                  {incoming ? `+${tx.tokens}t` : `-${tx.tokens}t`}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
}

function PayoutSettingsModal({
  onClose,
  onUpdated,
}: {
  onClose: () => void;
  onUpdated?: (wallet: SwayWallet) => void;
}) {
  const [wallet, setWallet] = useState<SwayWallet | null>(null);
  const [history, setHistory] = useState<SwayTokenLedgerEntry[] | null>(null);
  const [method, setMethod] = useState('');
  const [account, setAccount] = useState('');
  const [withdrawQty, setWithdrawQty] = useState('');
  const [saving, setSaving] = useState(false);
  const [payoutBusy, setPayoutBusy] = useState(false);
  const [note, setNote] = useState('');
  const [errorNote, setErrorNote] = useState('');

  useEffect(() => {
    Promise.all([swayApi.wallet(), swayApi.tokensHistory().catch(() => ({ history: [] }))])
      .then(([w, h]) => {
        setWallet(w);
        setHistory(h.history || []);
        setMethod(w.payoutMethod || '');
        setAccount(w.payoutAccount || '');
        if ((w.availableTokens ?? w.earnedTokens ?? 0) > 0) {
          setWithdrawQty(String(w.availableTokens ?? w.earnedTokens));
        }
      })
      .catch(() => setErrorNote('No se pudo cargar la información de Mis ingresos.'));
  }, []);

  const earnedTokens = wallet?.earnedTokens ?? 0;
  const earnedUsd = wallet?.earnedUsd ?? 0;
  const availableTokens = wallet?.availableTokens ?? earnedTokens;
  const availableUsd = wallet?.availableUsd ?? earnedUsd;
  const minPayout = wallet?.minPayoutUsd ?? MIN_WITHDRAWAL_USD;
  const minPayoutTokens = wallet?.minPayoutTokens ?? MIN_WITHDRAWAL_TOKENS;
  const progress = Math.min(100, Math.round((availableTokens / minPayoutTokens) * 100));
  const cutoff = getCurrentCutoffWindow(new Date(), availableTokens);
  const isCutoffToday = wallet?.isCutoffToday ?? cutoff.isCutoffToday;
  const nextCutoffLabel = wallet?.nextCutoffLabel || cutoff.nextCutoff.label;
  const nextCutoffs = wallet?.nextCutoffs?.length ? wallet.nextCutoffs : cutoff.nextCutoffs;
  const canRequestPayout = Boolean(wallet?.canRequestPayout ?? cutoff.canRequestPayout);
  const disabledReason = canRequestPayout
    ? ''
    : !cutoff.meetsMinimum && !isCutoffToday
      ? `Te faltan $${cutoff.missingUsd.toFixed(2)} USD (${cutoff.missingTokens.toLocaleString('es-CO')} tokens) para llegar a $${minPayout} USD. Próximo corte: ${nextCutoffLabel}.`
      : !cutoff.meetsMinimum
        ? `Hoy es fecha de corte, pero te faltan $${cutoff.missingUsd.toFixed(2)} USD (${cutoff.missingTokens.toLocaleString('es-CO')} tokens) para llegar al mínimo de $${minPayout} USD.`
        : `Ya tienes $${availableUsd.toFixed(2)} USD disponibles. Podrás solicitar tu pago el ${nextCutoffLabel}.`;

  const methods = ['Nequi', 'Daviplata', 'Bancolombia', 'PayPal', 'Cuenta bancaria', 'USDT TRC20'];
  const withdrawals = wallet?.withdrawals || [];
  const receivedEarnings = (history || []).filter(
    (tx) => tx.direction === 'in' && (tx.kind === 'tip' || tx.kind === 'fan_club' || tx.kind === 'unlock')
  );
  const parsedQty = Number(withdrawQty.replace(/\D/g, '')) || availableTokens;

  const saveMethod = async () => {
    if (saving) return;
    setSaving(true);
    setNote('');
    setErrorNote('');
    try {
      await swayApi.savePayoutSettings(method, account.trim());
      const next = await swayApi.wallet();
      setWallet(next);
      onUpdated?.(next);
      setNote('Método de pago guardado.');
    } catch (err) {
      setErrorNote(err instanceof Error ? err.message : 'No se pudo guardar el método.');
    } finally {
      setSaving(false);
    }
  };

  const requestPayout = async () => {
    if (payoutBusy) return;
    if (wallet?.verifiedApp === false) {
      setErrorNote('Debes verificar tu cuenta para poder retirar dinero');
      return;
    }
    if (!canRequestPayout) return;
    if (!method || account.trim().length < 4) {
      setErrorNote('Configura primero tu método y cuenta de pago.');
      return;
    }
    setPayoutBusy(true);
    setNote('');
    setErrorNote('');
    try {
      const res = await swayApi.requestWithdrawal({
        tokens: parsedQty,
        method,
        account: account.trim(),
      });
      const [next, h] = await Promise.all([swayApi.wallet(), swayApi.tokensHistory().catch(() => ({ history: history || [] }))]);
      setWallet(next);
      setHistory(h.history || []);
      setWithdrawQty(next.availableTokens ? String(next.availableTokens) : '');
      onUpdated?.(res.wallet);
      setNote(
        res.message ||
          `Solicitud de pago en proceso por ${res.withdrawal.tokens.toLocaleString('es-CO')} tokens ($${res.withdrawal.usdAmount.toFixed(2)} USD). El dinero llega a tu cuenta en ${PAYOUT_ETA_LABEL}.`
      );
    } catch (err) {
      setErrorNote(err instanceof Error ? err.message : 'No se pudo solicitar el pago.');
    } finally {
      setPayoutBusy(false);
    }
  };

  const statusBadge = (status: SwayWithdrawal['status']) => {
    if (status === 'paid') return { label: 'Pagado', cls: 'border-[#3ddc84]/45 bg-[#3ddc84]/14 text-[#8be8b3]' };
    if (status === 'approved') return { label: `Aprobado · ${PAYOUT_ETA_LABEL}`, cls: 'border-[#7ec4ff]/45 bg-[#7ec4ff]/14 text-[#b8deff]' };
    if (status === 'rejected') return { label: 'Rechazado', cls: 'border-[#e8a0a0]/45 bg-[#e8a0a0]/14 text-[#f0b4b4]' };
    return { label: 'Pendiente', cls: 'border-[#C17A4A]/50 bg-[#C17A4A]/18 text-[#f0c9a6]' };
  };

  const modal = (
    <div
      className="sway-dialog-overlay fixed inset-0 z-[120] flex items-center justify-center px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mis-ingresos-title"
      onClick={onClose}
    >
      <div
        className="sway-dialog max-h-[88dvh] w-full phl:max-h-[92dvh] max-w-sm overflow-y-auto rounded-[1.25rem] px-5 py-5 text-[#f3ebe3]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Coins className="h-5 w-5 text-[#C17A4A]" strokeWidth={1.8} />
            <h2 id="mis-ingresos-title" className="font-sway text-[1.45rem] leading-none">Mis ingresos</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="rounded-full border border-[#b0947a]/25 p-1.5 text-[#f3ebe3]/70">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 rounded-[1rem] border border-[#b0947a]/22 bg-[#16120f]/75 px-4 py-3.5">
          <p className="text-[0.68rem] uppercase tracking-[0.14em] text-[#C17A4A]/85">Saldo actual</p>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <p className="font-sway text-[1.6rem] leading-none text-[#f3ebe3]">${earnedUsd.toFixed(2)} USD</p>
            <p className="text-xs text-[#f3ebe3]/68">{earnedTokens.toLocaleString('es-CO')} tokens</p>
          </div>
          <p className="mt-1 text-[0.7rem] text-[#f3ebe3]/55">
            Equivalencia: ${CREATOR_USD_PER_TOKEN.toFixed(2)} USD por token · Los tokens de regalo no son retirables.
          </p>
          <p className="mt-1 text-[0.72rem] text-[#f3ebe3]/78">
            Tokens disponibles: {(wallet?.balance ?? 0).toLocaleString('es-CO')}
            {' · '}${tokenApproxUsd(wallet?.balance ?? 0, wallet?.userUsdPerToken || USER_USD_PER_TOKEN).toFixed(2)} USD
            {' · '}≈ ${formatCopFromUsd(tokenApproxUsd(wallet?.balance ?? 0, wallet?.userUsdPerToken || USER_USD_PER_TOKEN), wallet?.usdCopRate || DEFAULT_USD_COP_RATE)} COP
          </p>

          <div className="mt-3 rounded-[0.75rem] border border-[#C17A4A]/28 bg-[#100d0b]/85 px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[0.65rem] uppercase tracking-[0.12em] text-[#C17A4A]/90">Próximas fechas de corte</p>
              {isCutoffToday && (
                <span className="rounded-full border border-[#3ddc84]/45 bg-[#3ddc84]/14 px-2 py-0.5 text-[0.6rem] font-medium text-[#8be8b3]">
                  Hoy es corte
                </span>
              )}
            </div>
            <p className="mt-1 text-xs font-medium text-[#f3ebe3]">
              {nextCutoffs.map((c) => c.label).join(' y ')}
            </p>
            <p className="mt-0.5 text-[0.68rem] text-[#f3ebe3]/76">
              Día 14 y último día de cada mes
            </p>
          </div>

          <div className="mt-3 space-y-0.5 rounded-[0.75rem] border border-[#b0947a]/16 bg-[#100d0b]/60 px-3 py-2.5 text-[0.74rem] leading-relaxed text-[#f3ebe3]/80">
            {PAYOUT_CUTOFF_MESSAGE_LINES.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>

          <div className="mt-3 h-2 w-full overflow-hidden rounded-[0.3rem] bg-[#2a221c]">
            <div className="h-full rounded-full bg-[#C17A4A] transition-all" style={{ width: `${progress}%` }} />
          </div>
          <p className="mt-1.5 text-[0.7rem] text-[#f3ebe3]/58">
            Mínimo para solicitar pago: ${minPayout} USD ({minPayoutTokens} tokens) · Avance: {progress}%
          </p>
        </div>

        <div className="mt-4 space-y-3">
          <div>
            <p className="text-xs font-medium text-[#e0b08a]">Método para recibir tu pago</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {methods.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setMethod(item);
                    setNote('');
                    setErrorNote('');
                  }}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs transition-colors ${
                    method === item
                      ? 'border-[#C17A4A] bg-[#C17A4A]/25 text-[#f3ebe3]'
                      : 'border-[#b0947a]/25 bg-black/25 text-[#f3ebe3]/70'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#f3ebe3]/75">
              Número de cuenta, teléfono o correo {method ? `(${method})` : ''}
            </label>
            <input
              type="text"
              maxLength={120}
              value={account}
              onChange={(e) => {
                setAccount(e.target.value);
                setNote('');
                setErrorNote('');
              }}
              placeholder="Ej. 3001234567 o correo@ejemplo.com"
              className="mt-1.5 h-10 w-full rounded-xl border border-[#C17A4A]/45 bg-[#100e0c] px-3 text-sm text-[#f3ebe3] outline-none placeholder:text-[#f3ebe3]/35 focus:border-[#C17A4A]"
            />
          </div>

          {canRequestPayout && (
            <div>
              <label className="block text-xs text-[#f3ebe3]/75">
                Tokens a solicitar (mín. {minPayoutTokens} · máx. {availableTokens})
              </label>
              <input
                inputMode="numeric"
                value={withdrawQty}
                onChange={(e) => setWithdrawQty(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder={String(availableTokens)}
                className="mt-1.5 h-10 w-full rounded-xl border border-[#b0947a]/35 bg-[#100e0c] px-3 text-sm text-[#f3ebe3] outline-none focus:border-[#C17A4A]"
              />
              <p className="mt-1 text-[0.7rem] text-[#f0c9a6]">
                Recibirás ${(Math.max(0, parsedQty) * CREATOR_USD_PER_TOKEN).toFixed(2)} USD en {PAYOUT_ETA_LABEL}
              </p>
            </div>
          )}

          {note && <p className="text-xs text-[#a8d4b4]">{note}</p>}
          {errorNote && <p className="text-xs text-[#e8a0a0]">{errorNote}</p>}

          <div className="flex gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => void saveMethod()}
              className="h-10 flex-1 rounded-xl border border-[#C17A4A]/45 bg-[#241c18]/80 text-xs font-medium text-[#f3ebe3] disabled:opacity-50"
            >
              {saving ? 'Guardando…' : 'Guardar método'}
            </button>
            <button
              type="button"
              disabled={payoutBusy || (wallet?.verifiedApp !== false && !canRequestPayout)}
              onClick={() => void requestPayout()}
              className="h-10 flex-1 rounded-xl bg-[#C17A4A] text-xs font-medium text-[#16110d] disabled:opacity-40"
            >
              {payoutBusy ? 'Enviando…' : 'Solicitar pago'}
            </button>
          </div>
          {!canRequestPayout && disabledReason && (
            <p className="rounded-[0.75rem] border border-[#b0947a]/18 bg-[#16120f]/75 px-3 py-2 text-[0.72rem] leading-snug text-[#f3ebe3]/68">
              {disabledReason}
            </p>
          )}
        </div>

        <div className="mt-5 border-t border-[#b0947a]/18 pt-4">
          <p className="text-[0.68rem] uppercase tracking-[0.14em] text-[#C17A4A]/85">Ingresos recibidos</p>
          {history === null ? (
            <p className="mt-2 text-xs text-[#f3ebe3]/76">Cargando movimientos…</p>
          ) : receivedEarnings.length === 0 ? (
            <p className="mt-2 text-xs text-[#f3ebe3]/76">
              Aún no has recibido tokens por propinas, Club de Fans o contenido exclusivo.
            </p>
          ) : (
            <div className="mt-2 space-y-2">
              {receivedEarnings.slice(0, 20).map((tx) => {
                const usd = tx.usdCreator > 0 ? tx.usdCreator : Number((tx.tokens * CREATOR_USD_PER_TOKEN).toFixed(2));
                const dateStr = new Date(tx.createdAt.includes('T') ? tx.createdAt : `${tx.createdAt.replace(' ', 'T')}Z`).toLocaleDateString('es-CO', {
                  day: '2-digit',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                });
                return (
                  <div
                    key={tx.id}
                    className="flex items-start justify-between gap-2.5 rounded-[0.8rem] border border-[#b0947a]/20 bg-[#16120f]/80 px-3 py-2.5 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-[#f3ebe3]">
                        {tx.label}
                        {tx.peerAlias ? ` · ${tx.peerAlias}` : ''}
                      </p>
                      <p className="mt-0.5 text-[0.68rem] text-[#f3ebe3]/76">{dateStr}</p>
                    </div>
                    <div className="shrink-0 text-right tabular-nums">
                      <p className="font-medium text-[#6ee7a8]">+{tx.tokens.toLocaleString('es-CO')}t</p>
                      <p className="text-[0.68rem] text-[#f0c9a6]">${usd.toFixed(2)} USD</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="mt-5 border-t border-[#b0947a]/18 pt-4">
          <p className="text-[0.68rem] uppercase tracking-[0.14em] text-[#C17A4A]/85">Historial de solicitudes y pagos</p>
          {withdrawals.length === 0 ? (
            <p className="mt-2 text-xs text-[#f3ebe3]/76">Aún no has solicitado pagos.</p>
          ) : (
            <div className="mt-2 space-y-2">
              {withdrawals.map((w) => {
                const badge = statusBadge(w.status);
                return (
                  <div
                    key={w.id}
                    className="rounded-[0.8rem] border border-[#b0947a]/20 bg-[#16120f]/80 px-3 py-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-[#f3ebe3]">
                        {w.tokens.toLocaleString('es-CO')}t · ${w.usdAmount.toFixed(2)} USD
                      </span>
                      <span className={`rounded-full border px-2 py-0.5 text-[0.64rem] font-medium ${badge.cls}`}>
                        {badge.label}
                      </span>
                    </div>
                    <p className="mt-1 text-[0.68rem] text-[#f3ebe3]/55">
                      {w.method ? `${w.method} · ${w.account}` : 'Método guardado'} ·{' '}
                      {new Date(w.createdAt.includes('T') ? w.createdAt : `${w.createdAt.replace(' ', 'T')}Z`).toLocaleDateString('es-CO', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </p>
                    {w.note && <p className="mt-1 text-[0.7rem] text-[#f0c9a6]">{w.note}</p>}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
}

function TipTokensModal({
  creator,
  onClose,
  onBuyTokens,
  onSent,
}: {
  creator: SwayPerson;
  onClose: () => void;
  onBuyTokens: () => void;
  onSent: (wallet: SwayWallet, tokens: number) => void;
}) {
  const [balance, setBalance] = useState<number | null>(null);
  const [amount, setAmount] = useState<number>(20);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  useEffect(() => {
    swayApi.wallet().then((w) => setBalance(w.balance)).catch(() => setBalance(0));
  }, []);

  const validAmount = Number.isFinite(amount) && amount >= 5 && amount <= 5000;
  const hasEnough = balance !== null && validAmount && balance >= amount;

  const send = async () => {
    if (busy) return;
    if (!validAmount) {
      setNote('Envía entre 5 y 5000 tokens.');
      return;
    }
    setBusy(true);
    setNote('');
    try {
      const res = await swayApi.tipTokens(creator.id, Math.round(amount), message.trim());
      onSent(res.wallet, res.tokens);
      onClose();
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudieron enviar los tokens.');
      setBusy(false);
    }
  };

  const modal = (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#0c0c0c]/78 px-4 backdrop-blur-[4px]"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="max-h-[86dvh] w-full phl:max-h-[92dvh] max-w-sm overflow-y-auto rounded-[1.25rem] border border-[#C17A4A]/35 bg-gradient-to-b from-[#1c1816] to-[#12100e] px-5 py-5 text-[#f3ebe3] shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Coins className="h-5 w-5 text-[#C17A4A]" strokeWidth={1.8} />
            <h2 className="font-sway text-[1.4rem] leading-none">Enviar propina</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="rounded-full border border-[#b0947a]/25 p-1.5 text-[#f3ebe3]/70">
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-[#f3ebe3]/68">
          Apoya directamente a <span className="text-[#f3ebe3]">{creator.alias}</span> sin necesidad de unirte a su Club de fans.
        </p>

        <div className="mt-3.5 rounded-[0.95rem] border border-[#b0947a]/22 bg-[#16120f]/75 px-3.5 py-2.5 text-xs text-[#f3ebe3]/80">
          Tu saldo disponible:{' '}
          <span className="font-medium text-[#f3ebe3]">{balance === null ? '…' : `${balance} tokens`}</span>
        </div>

        <div className="mt-3.5">
          <p className="text-xs font-medium text-[#e0b08a]">Cantidad</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {[20, 50, 100, 200].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setAmount(preset);
                  setNote('');
                }}
                className={`rounded-lg border px-3 py-1.5 text-xs transition-colors ${
                  amount === preset
                    ? 'border-[#C17A4A] bg-[#C17A4A]/25 text-[#f3ebe3]'
                    : 'border-[#b0947a]/25 bg-black/25 text-[#f3ebe3]/70'
                }`}
              >
                {preset}t
              </button>
            ))}
          </div>
          <div className="mt-2.5 flex items-center gap-2">
            <input
              type="number"
              inputMode="numeric"
              min={5}
              max={5000}
              value={amount || ''}
              onChange={(e) => {
                const raw = e.target.value.replace(/[^\d]/g, '');
                setAmount(raw ? Math.min(5000, Number(raw)) : 0);
                setNote('');
              }}
              placeholder="Ej. 30"
              aria-label="Cantidad personalizada de tokens"
              className="h-10 w-28 rounded-xl border border-[#C17A4A]/55 bg-[#100e0c] px-3 text-center text-base font-medium text-[#f3ebe3] outline-none focus:border-[#C17A4A]"
            />
            <span className="text-xs text-[#f3ebe3]/62">tokens (mín. 5)</span>
          </div>
        </div>

        <div className="mt-3.5">
          <label className="block text-xs text-[#f3ebe3]/70">Mensaje opcional</label>
          <input
            type="text"
            maxLength={140}
            value={message}
            onChange={(e) => setMessage(e.target.value.slice(0, 140))}
            placeholder="Escribe una nota corta…"
            className="mt-1.5 h-10 w-full rounded-xl border border-[#b0947a]/30 bg-[#100e0c] px-3 text-sm text-[#f3ebe3] outline-none placeholder:text-[#f3ebe3]/35 focus:border-[#C17A4A]"
          />
        </div>

        {note && <p className="mt-2.5 text-xs text-[#e8a0a0]">{note}</p>}

        <div className="mt-4 space-y-2">
          {balance !== null && validAmount && !hasEnough ? (
            <button
              type="button"
              onClick={onBuyTokens}
              className={`flex h-11 w-full items-center justify-center rounded-xl text-sm font-medium transition-colors ${RECHARGE_BTN_CLASS}`}
            >
              Recargar tokens
            </button>
          ) : (
            <button
              type="button"
              disabled={busy || !hasEnough}
              onClick={() => void send()}
              className="flex h-11 w-full items-center justify-center rounded-xl bg-[#C17A4A] text-sm font-medium text-white shadow-[0_8px_22px_rgba(193,122,74,0.35)] disabled:opacity-45"
            >
              {busy ? 'Enviando…' : `Enviar ${validAmount ? amount : 0} tokens`}
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="flex h-10 w-full items-center justify-center rounded-xl border border-[#b0947a]/28 text-xs text-[#f3ebe3]/75"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
}

function FanSubscribeModal({
  creator,
  member,
  onClose,
  onBuyTokens,
  onSubscribed,
}: {
  creator: SwayPerson;
  member?: boolean;
  onClose: () => void;
  onBuyTokens: () => void;
  onSubscribed: (profile: SwayPerson, wallet: SwayWallet) => void;
}) {
  const [balance, setBalance] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const price = memberPrice(creator.fanClubPrice || 150, Boolean(member));

  useEffect(() => {
    swayApi.wallet().then((w) => setBalance(w.balance)).catch(() => setBalance(0));
  }, []);

  const hasEnough = balance !== null && balance >= price;

  const confirm = async () => {
    if (busy || !hasEnough) return;
    setBusy(true);
    setNote('');
    try {
      const res = await swayApi.subscribeFan(creator.id);
      onSubscribed(res.profile, res.wallet);
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo completar la suscripción.');
      setBusy(false);
    }
  };

  const modal = (
    <div
      className="sway-dialog-overlay fixed inset-0 z-[120] flex items-center justify-center px-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fan-subscribe-title"
      onClick={onClose}
    >
      <div
        className="sway-dialog w-full max-w-sm rounded-[1.15rem] px-5 py-6 text-center text-[#f3ebe3]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-[0.7rem] border border-[#C17A4A]/45 bg-[#C17A4A]/12 text-[#C17A4A]">
          <Crown className="h-5 w-5" strokeWidth={1.8} />
        </div>
        <h2 id="fan-subscribe-title" className="mt-3 font-sway text-[1.5rem] leading-tight">
          {creator.isFan ? `Renovar Club de fans` : `Club de fans`}
        </h2>
        <p className="mt-1 text-[0.78rem] text-[#f3ebe3]/76">{creator.alias}</p>
        <p className="mt-2.5 text-[0.86rem] leading-relaxed text-[#f3ebe3]/74">
          Acceso a su contenido <span className="text-[#f3ebe3]">Solo Fans</span> durante 30 días por <span className="font-medium text-[#C17A4A]">{price} tokens</span>.
        </p>

        <div className="mt-4 rounded-[0.75rem] border border-[#b0947a]/20 bg-[#1c1816] px-4 py-2.5 text-[0.82rem] text-[#f3ebe3]/80">
          Tu saldo:{' '}
          <span className="font-medium text-[#f3ebe3]">{balance === null ? '…' : `${balance} tokens`}</span>
        </div>

        {note && <p className="mt-3 text-[0.78rem] text-[#e8a0a0]">{note}</p>}

        <div className="mt-5 space-y-2">
          {hasEnough ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => void confirm()}
              className="flex h-11 w-full items-center justify-center rounded-[0.75rem] bg-[#C17A4A] text-[0.95rem] font-medium text-[#16110d] disabled:opacity-50"
            >
              {busy ? 'Confirmando…' : `Confirmar · ${price} tokens`}
            </button>
          ) : (
            <button
              type="button"
              onClick={onBuyTokens}
              className={`flex h-11 w-full items-center justify-center rounded-[0.75rem] text-[0.95rem] font-medium transition-colors ${RECHARGE_BTN_CLASS}`}
            >
              Recargar tokens
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="flex h-11 w-full items-center justify-center rounded-[0.75rem] border border-[#b0947a]/25 text-[0.86rem] text-[#f3ebe3]/75"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
}

function ProfilePhotoPromptModal({
  onLater,
  onSaved,
}: {
  onLater: () => void;
  onSaved: (profile: SwayPerson) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  const onFile = (file: File | null) => {
    if (!file || busy) return;
    setBusy(true);
    setNote('');
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const photo = String(reader.result || '');
        if (!photo) throw new Error('No se pudo leer la imagen.');
        const result = await swayApi.savePhoto(photo);
        onSaved(result.profile);
      } catch (err) {
        setNote(err instanceof Error ? err.message : 'No se pudo subir la foto.');
        setBusy(false);
      }
    };
    reader.onerror = () => {
      setNote('No se pudo leer la imagen.');
      setBusy(false);
    };
    reader.readAsDataURL(file);
  };

  const modal = (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#0c0c0c]/75 px-5 backdrop-blur-[4px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="photo-prompt-title"
      onClick={() => {
        if (!busy) onLater();
      }}
    >
      <div
        className="w-full max-w-sm rounded-[1.25rem] border border-[#C17A4A]/35 bg-gradient-to-b from-[#1c1816] to-[#12100e] px-5 py-6 text-center text-[#f3ebe3] shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="photo-prompt-title" className="font-sway text-[1.55rem] leading-tight text-[#f3ebe3]">
          Agrega tu foto de perfil
        </h2>
        <p className="mt-3 text-[0.88rem] leading-relaxed text-[#f3ebe3]/76">
          Una foto de perfil ayuda a que otros te reconozcan y genera más confianza en la sala. Solo la verán quienes visiten tu perfil.
        </p>

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(event) => {
            onFile(event.target.files?.[0] || null);
            event.target.value = '';
          }}
        />

        {note && <p className="mt-3 text-[0.78rem] text-[#e8a0a0]">{note}</p>}

        <div className="mt-5 space-y-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className="sway-btn sway-btn-primary flex h-11 w-full text-[0.95rem] tracking-[0.02em] disabled:opacity-55"
          >
            {busy ? 'Subiendo foto…' : 'Subir foto'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onLater}
            className="sway-btn sway-btn-ghost flex h-10 w-full text-[0.88rem] disabled:opacity-45"
          >
            Más tarde
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
}

function VerifyExplainModal({
  onVerifyNow,
  onClose,
}: {
  onVerifyNow: () => void;
  onClose: () => void;
}) {
  const modal = (
    <div
      className="sway-dialog-overlay fixed inset-0 z-[120] flex items-center justify-center px-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="verify-explain-title"
      onClick={onClose}
    >
      <div
        className="sway-dialog w-full max-w-sm rounded-[1.25rem] px-5 py-6 text-[#f3ebe3]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[0.55rem] border border-[#C17A4A]/45 bg-[#241c18] text-[#C17A4A]">
              <BadgeCheck className="h-5 w-5" strokeWidth={1.8} />
            </span>
            <h2 id="verify-explain-title" className="font-sway text-[1.45rem] leading-tight text-[#f3ebe3]">
              Verifica tu perfil
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-full border border-[#b0947a]/25 p-1.5 text-[#f3ebe3]/70"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3.5 text-[0.88rem] leading-relaxed text-[#f3ebe3]/78">
          Sube una selfie y una foto de tu cédula. Solo las ve el equipo de Scortsway. No aparecen en tu perfil ni las ven otros usuarios.
        </p>

        <ul className="mt-4 space-y-2.5 rounded-[0.95rem] border border-[#b0947a]/20 bg-[#16120f]/70 px-3.5 py-3 text-[0.84rem] text-[#f3ebe3]/85">
          <li className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#C17A4A]" strokeWidth={1.8} />
            <span>Los perfiles verificados generan más confianza.</span>
          </li>
          <li className="flex items-start gap-2.5">
            <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#C17A4A]" strokeWidth={1.8} />
            <span>Si te aprueban, el distintivo Verificada se muestra en tu perfil y en Explorar.</span>
          </li>
          <li className="flex items-start gap-2.5">
            <Users className="mt-0.5 h-4 w-4 shrink-0 text-[#C17A4A]" strokeWidth={1.8} />
            <span>Ayuda a reducir perfiles falsos en la sala.</span>
          </li>
        </ul>

        <div className="mt-5 space-y-2">
          <button
            type="button"
            onClick={onVerifyNow}
            className="sway-btn sway-btn-primary h-11 w-full text-[0.95rem]"
          >
            Verificar ahora
          </button>
          <button
            type="button"
            onClick={onClose}
            className="sway-btn sway-btn-ghost h-10 w-full text-[0.88rem]"
          >
            Más tarde
          </button>
        </div>

        <p className="mt-3.5 text-center text-[0.72rem] leading-snug text-[#f3ebe3]/76">
          La selfie y la cédula nunca se muestran en tu perfil ni las ven otros usuarios.
        </p>
      </div>
    </div>
  );
  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
}

const VERIFY_ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const VERIFY_MAX_MB = 3;

function formatVerifyDate(raw?: string): string {
  const value = String(raw || '').trim();
  if (!value) return '';
  const iso = value.includes('T') ? value : value.replace(' ', 'T') + 'Z';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return value.slice(0, 16);
  try {
    return date.toLocaleString('es-CO', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return value.slice(0, 16);
  }
}

function VerifyRequestSheet({
  person,
  onClose,
  onDone,
}: {
  person: SwayPerson;
  onClose: () => void;
  onDone: (profile: SwayPerson) => void;
}) {
  const selfieRef = useRef<HTMLInputElement>(null);
  const docRef = useRef<HTMLInputElement>(null);
  const [selfie, setSelfie] = useState('');
  const [documentPhoto, setDocumentPhoto] = useState('');
  const [selfieError, setSelfieError] = useState('');
  const [docError, setDocError] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [okState, setOkState] = useState(false);

  const pick = (
    file: File | null,
    setPreview: (value: string) => void,
    setSlotError: (value: string) => void,
    label: string,
  ) => {
    if (!file) return;
    setSlotError('');
    setNote('');
    if (!VERIFY_ALLOWED_TYPES.includes(file.type.toLowerCase())) {
      setSlotError(`${label}: formato no válido. Usa JPEG, PNG o WebP.`);
      return;
    }
    if (file.size > VERIFY_MAX_MB * 1024 * 1024) {
      setSlotError(`${label}: el archivo supera ${VERIFY_MAX_MB} MB. Sube una imagen más liviana.`);
      return;
    }
    if (file.size < 400) {
      setSlotError(`${label}: la imagen es demasiado pequeña o está vacía.`);
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => setSlotError(`${label}: no se pudo leer el archivo.`);
    reader.onload = () => setPreview(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const submit = async () => {
    if (busy) return;
    let hasErr = false;
    if (!selfie) {
      setSelfieError('Sube tu selfie antes de enviar.');
      hasErr = true;
    }
    if (!documentPhoto) {
      setDocError('Sube la foto de tu cédula antes de enviar.');
      hasErr = true;
    }
    if (hasErr) {
      setNote('Faltan documentos: adjunta tu selfie y la foto de tu cédula.');
      return;
    }
    setBusy(true);
    setNote('');
    setOkState(false);
    try {
      const result = await swayApi.requestVerify({ selfie, document: documentPhoto });
      onDone(result.profile);
      setOkState(result.status === 'pending' || result.status === 'approved');
      setNote(
        result.status === 'pending'
          ? 'Solicitud enviada. Queda en estado Pendiente hasta que Scortsway la revise.'
          : result.status === 'approved'
            ? 'Listo. Tu perfil queda Verificada.'
            : 'No pasó la revisión. Prueba otra selfie y otra foto de la cédula.'
      );
      if (result.status === 'pending') setTimeout(onClose, 1200);
    } catch (err) {
      setOkState(false);
      setNote(err instanceof Error ? err.message : 'No se pudo enviar la solicitud.');
    } finally {
      setBusy(false);
    }
  };

  const slot = (
    stepNum: number,
    label: string,
    tip: string,
    preview: string,
    empty: string,
    slotErr: string,
    onPick: () => void,
    onClear: () => void,
  ) => (
    <div className="mt-4 rounded-[0.85rem] border border-[#b0947a]/20 bg-[#16120f]/80 p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[0.68rem] font-medium tracking-[0.14em] text-[#C17A4A]">PASO {stepNum} · {label}</p>
        {preview && (
          <button
            type="button"
            onClick={onClear}
            className="text-[0.7rem] text-[#f3ebe3]/55 underline-offset-2 hover:text-[#f2a898] hover:underline"
          >
            Quitar
          </button>
        )}
      </div>
      <p className="mt-1 text-[0.74rem] leading-snug text-[#f3ebe3]/62">{tip}</p>
      <div className="mt-2.5 flex min-h-[9rem] items-center justify-center overflow-hidden rounded-[0.75rem] border border-[#b0947a]/22 bg-[#0e0c0a]">
        {preview ? (
          <img src={preview} alt={`Vista previa ${label.toLowerCase()}`} className="max-h-56 w-full object-contain" />
        ) : (
          <p className="px-6 text-center text-xs text-[#f3ebe3]/72">{empty}</p>
        )}
      </div>
      <button type="button" onClick={onPick} className="sway-outline mt-2.5 flex h-10 w-full items-center justify-center rounded-[0.65rem] text-sm">
        {preview ? `Cambiar ${label.toLowerCase()}` : `Subir ${label.toLowerCase()}`}
      </button>
      {slotErr && <p role="alert" className="mt-1.5 text-[0.74rem] text-[#f2a898]">{slotErr}</p>}
    </div>
  );

  return (
    <div className="sway-panel-sheet fixed inset-0 z-50 mx-auto flex max-w-md flex-col bg-black/94 md:bg-[#100e0c]" role="dialog" aria-modal="true" aria-label="Solicitar verificación">
      <div className="flex items-center justify-between border-b border-[#b0947a]/15 px-4 pb-3 pt-4">
        <div>
          <p className="text-[0.68rem] tracking-[0.14em] text-[#C17A4A]/80">VERIFICACIÓN DE IDENTIDAD</p>
          <p className="mt-1 font-sway text-[1.35rem] leading-none text-[#f3ebe3]">
            {person.verificationStatus === 'rejected' ? 'Volver a solicitar verificación' : 'Solicitar verificación'}
          </p>
        </div>
        <button type="button" onClick={onClose} aria-label="Cerrar" className="rounded-full border border-[#b0947a]/28 p-2">
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 pt-3">
        {person.verificationStatus === 'rejected' && person.verificationReviewNote && (
          <div className="mb-3 rounded-[0.75rem] border border-[#e08b78]/45 bg-[#2b1714]/85 px-3.5 py-2.5">
            <p className="text-[0.66rem] uppercase tracking-[0.12em] text-[#f2a898]">Motivo del rechazo anterior</p>
            <p className="mt-1 text-[0.8rem] leading-snug text-[#f5d5ce]">{person.verificationReviewNote}</p>
          </div>
        )}

        <div className="rounded-[0.8rem] border border-[#C17A4A]/28 bg-[#C17A4A]/[0.07] px-3.5 py-3 text-[0.78rem] leading-relaxed text-[#f3ebe3]/78">
          <p className="font-medium text-[#f6dcc4]">Instrucciones para una revisión rápida ({person.alias})</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[0.74rem] text-[#f3ebe3]/70">
            <li>Usa buena iluminación natural o frontal, sin filtros ni gafas oscuras.</li>
            <li>Asegúrate de que tu cédula sea completamente legible y sin reflejos.</li>
            <li>Formatos permitidos: JPEG, PNG o WebP (máx. {VERIFY_MAX_MB} MB por foto).</li>
          </ul>
          <p className="mt-2 flex items-center gap-1.5 text-[0.72rem] text-[#C17A4A]">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
            <span>Privacidad: tus documentos solo se usan para verificación interna y nunca se publican.</span>
          </p>
        </div>

        {slot(
          1,
          'SELFIE',
          'Tómate una selfie actual de frente donde se vea claramente tu rostro.',
          selfie,
          'Vista previa de tu selfie (JPEG, PNG o WebP)',
          selfieError,
          () => selfieRef.current?.click(),
          () => { setSelfie(''); setSelfieError(''); },
        )}
        {slot(
          2,
          'CÉDULA',
          'Foto nítida de tu documento de identidad con nombre y foto legibles.',
          documentPhoto,
          'Vista previa de tu cédula (JPEG, PNG o WebP)',
          docError,
          () => docRef.current?.click(),
          () => { setDocumentPhoto(''); setDocError(''); },
        )}
        <input
          ref={selfieRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(event) => {
            pick(event.target.files?.[0] || null, setSelfie, setSelfieError, 'Selfie');
            event.target.value = '';
          }}
        />
        <input
          ref={docRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(event) => {
            pick(event.target.files?.[0] || null, setDocumentPhoto, setDocError, 'Cédula');
            event.target.value = '';
          }}
        />
        <button
          type="button"
          disabled={busy}
          onClick={() => void submit()}
          className="sway-clay mt-5 flex h-12 w-full items-center justify-center rounded-[0.75rem] text-[0.95rem] font-medium tracking-[0.03em] disabled:opacity-45"
        >
          {busy ? 'Enviando documentos…' : 'Enviar a revisión'}
        </button>
        {note && (
          <p role={okState ? 'status' : 'alert'} className={`mt-3 text-center text-[0.8rem] ${okState ? 'text-[#9fe3b8]' : 'text-[#f2a898]'}`}>
            {note}
          </p>
        )}
      </div>
    </div>
  );
}

function verificationStateLabel(person: Pick<SwayPerson, 'verifiedApp' | 'verificationStatus'>) {
  if (person.verifiedApp || person.verificationStatus === 'approved') return 'Verificada';
  if (person.verificationStatus === 'pending') return 'Pendiente';
  if (person.verificationStatus === 'rejected') return 'Rechazada';
  return 'Sin verificar';
}

const VERIFY_REJECT_PRESETS = [
  'Selfie borrosa o con poca luz',
  'Cédula ilegible o cortada',
  'No coincide la selfie con la cédula',
  'Documento no válido o con reflejo',
] as const;

function withdrawalStatusMeta(status: SwayWithdrawal['status']) {
  if (status === 'paid') return { label: 'Pagado', cls: 'border-[#3ddc84]/45 bg-[#3ddc84]/14 text-[#8be8b3]' };
  if (status === 'rejected') return { label: 'Rechazado', cls: 'border-[#e8a0a0]/45 bg-[#e8a0a0]/14 text-[#f0b4b4]' };
  return { label: 'En proceso', cls: 'border-[#C17A4A]/50 bg-[#C17A4A]/18 text-[#f0c9a6]' };
}

/** Panel de economía de tokens y gestión de retiros para el super usuario. */
function AdminTokensPanel() {
  const [open, setOpen] = useState(false);
  const [report, setReport] = useState<SwayAdminTokensReport | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [statusMsg, setStatusMsg] = useState('');

  const load = () => {
    swayApi
      .adminTokensReport()
      .then(setReport)
      .catch(() => setStatusMsg('No se pudo cargar el reporte de economía.'));
  };

  useEffect(() => {
    load();
  }, []);

  const review = async (id: number, status: 'paid' | 'rejected') => {
    if (busyId !== null) return;
    setBusyId(id);
    setStatusMsg('');
    try {
      await swayApi.adminReviewWithdrawal(id, status, notes[id] || '');
      setStatusMsg(status === 'paid' ? `Retiro #${id} marcado como pagado.` : `Retiro #${id} rechazado y tokens devueltos.`);
      load();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'No se pudo actualizar el retiro.');
    } finally {
      setBusyId(null);
    }
  };

  const pendingCount = (report?.withdrawals || []).filter((w) => w.status === 'pending').length;

  return (
    <div className="mb-3 rounded-[0.95rem] border border-[#C17A4A]/35 bg-[#16120f]/95 px-3.5 py-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-2 text-left"
      >
        <span className="inline-flex items-center gap-2 text-[0.74rem] font-semibold uppercase tracking-[0.12em] text-[#C17A4A]">
          <Coins className="h-3.5 w-3.5" strokeWidth={1.8} />
          Economía de tokens y retiros
        </span>
        <span className="text-[0.72rem] text-[#f0c9a6]">
          {pendingCount > 0 ? `${pendingCount} pendientes · ` : ''}
          {open ? 'Ocultar' : 'Abrir'}
        </span>
      </button>

      {open && (
        <div className="mt-3 space-y-3 border-t border-[#b0947a]/18 pt-3">
          {report ? (
            <>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <div className="rounded-[0.7rem] border border-[#b0947a]/20 bg-[#1c1510]/85 px-2.5 py-2">
                  <p className="text-[0.6rem] uppercase tracking-[0.08em] text-[#f3ebe3]/76">Saldo usuarios</p>
                  <p className="mt-0.5 font-sway text-[1.05rem] text-[#f3ebe3]">{report.summary.totalSpendableTokens.toLocaleString('es-CO')}t</p>
                </div>
                <div className="rounded-[0.7rem] border border-[#b0947a]/20 bg-[#1c1510]/85 px-2.5 py-2">
                  <p className="text-[0.6rem] uppercase tracking-[0.08em] text-[#f3ebe3]/76">Regalo (no transf.)</p>
                  <p className="mt-0.5 font-sway text-[1.05rem] text-[#f0c9a6]">{report.summary.totalGiftTokens.toLocaleString('es-CO')}t</p>
                </div>
                <div className="rounded-[0.7rem] border border-[#b0947a]/20 bg-[#1c1510]/85 px-2.5 py-2">
                  <p className="text-[0.6rem] uppercase tracking-[0.08em] text-[#f3ebe3]/76">Ganado acompañantes</p>
                  <p className="mt-0.5 font-sway text-[1.05rem] text-[#f3ebe3]">
                    {report.summary.totalCompanionEarnedTokens.toLocaleString('es-CO')}t (${report.summary.totalCreatorOwedUsd.toFixed(2)})
                  </p>
                </div>
                <div className="rounded-[0.7rem] border border-[#b0947a]/20 bg-[#1c1510]/85 px-2.5 py-2">
                  <p className="text-[0.6rem] uppercase tracking-[0.08em] text-[#f3ebe3]/76">En retención</p>
                  <p className="mt-0.5 font-sway text-[1.05rem] text-[#e0b08a]">{report.summary.totalInHoldTokens.toLocaleString('es-CO')}t</p>
                </div>
                <div className="rounded-[0.7rem] border border-[#b0947a]/20 bg-[#1c1510]/85 px-2.5 py-2">
                  <p className="text-[0.6rem] uppercase tracking-[0.08em] text-[#f3ebe3]/76">Recargado total</p>
                  <p className="mt-0.5 font-sway text-[1.05rem] text-[#8ef0bc]">${report.summary.totalRechargedUsd.toFixed(2)} USD</p>
                </div>
                <div className="rounded-[0.7rem] border border-[#C17A4A]/35 bg-[#C17A4A]/12 px-2.5 py-2">
                  <p className="text-[0.6rem] uppercase tracking-[0.08em] text-[#f0c9a6]">Margen plataforma</p>
                  <p className="mt-0.5 font-sway text-[1.05rem] text-[#f0c9a6]">${report.summary.platformMarginUsd.toFixed(2)} USD</p>
                </div>
                {report.payments && (
                  <div className="col-span-2 rounded-[0.7rem] border border-[#8ef0bc]/25 bg-[#1c1510]/85 px-2.5 py-2 sm:col-span-3">
                    <p className="text-[0.6rem] uppercase tracking-[0.08em] text-[#f3ebe3]/76">Pagos recibidos (confirmados)</p>
                    <p className="mt-0.5 text-xs font-medium text-[#8ef0bc]">
                      {report.payments.confirmedCount} confirmados · ${report.payments.totalUsd.toFixed(2)} USD · ${report.payments.totalCop.toLocaleString('es-CO')} COP
                      {report.payments.failedCount > 0 ? ` · ${report.payments.failedCount} rechazados` : ''}
                    </p>
                  </div>
                )}
              </div>

              {statusMsg && <p className="text-xs text-[#a8d4b4]">{statusMsg}</p>}

              <div className="space-y-2">
                <p className="text-[0.66rem] uppercase tracking-[0.12em] text-[#f3ebe3]/60">Solicitudes de retiro</p>
                {report.withdrawals.length === 0 ? (
                  <p className="text-xs text-[#f3ebe3]/76">Sin solicitudes de retiro registradas.</p>
                ) : (
                  report.withdrawals.map((w) => {
                    const st = withdrawalStatusMeta(w.status);
                    return (
                      <div key={w.id} className="rounded-[0.8rem] border border-[#b0947a]/22 bg-[#14100d] p-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-[#f3ebe3]">
                            #{w.id} · {w.creatorAlias || `ID ${w.creatorId}`} · {w.tokens}t (${Number(w.usdAmount).toFixed(2)} USD)
                          </span>
                          <span className={`rounded-full border px-2 py-0.5 text-[0.62rem] font-medium ${st.cls}`}>
                            {st.label}
                          </span>
                        </div>
                        <p className="mt-1 text-[0.68rem] text-[#f3ebe3]/55">
                          {[w.method, w.account, w.creatorCity].filter(Boolean).join(' · ') || 'Sin método registrado'}
                        </p>
                        {w.note && <p className="mt-1 text-[0.68rem] text-[#e0b08a]">{w.note}</p>}
                        {w.status === 'pending' && (
                          <div className="mt-2.5 space-y-2">
                            <input
                              type="text"
                              value={notes[w.id] || ''}
                              onChange={(e) => setNotes((prev) => ({ ...prev, [w.id]: e.target.value }))}
                              placeholder="Nota opcional (comprobante o motivo)"
                              className="h-8 w-full rounded-lg border border-[#b0947a]/25 bg-[#1a1512] px-2.5 text-xs text-[#f3ebe3] outline-none placeholder:text-[#f3ebe3]/35"
                            />
                            <div className="flex gap-2">
                              <button
                                type="button"
                                disabled={busyId === w.id}
                                onClick={() => void review(w.id, 'paid')}
                                className="h-8 flex-1 rounded-lg bg-[#2f855a] text-xs font-medium text-white disabled:opacity-50"
                              >
                                {busyId === w.id ? '…' : 'Marcar pagado'}
                              </button>
                              <button
                                type="button"
                                disabled={busyId === w.id}
                                onClick={() => void review(w.id, 'rejected')}
                                className="h-8 flex-1 rounded-lg border border-[#e8a0a0]/40 bg-[#e8a0a0]/12 text-xs font-medium text-[#f0b4b4] disabled:opacity-50"
                              >
                                {busyId === w.id ? '…' : 'Rechazar y devolver'}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </>
          ) : (
            <p className="text-xs text-[#f3ebe3]/55">Cargando reporte…</p>
          )}
        </div>
      )}
    </div>
  );
}

function VerifyReviewQueue() {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<'pending' | 'approved' | 'rejected'>('pending');
  const [counts, setCounts] = useState({ pending: 0, approved: 0, rejected: 0 });
  const [items, setItems] = useState<{
    id: number;
    userId: number;
    status: string;
    note: string;
    alias: string;
    city?: string;
    modelType?: SwayModelType;
    profilePhoto: string;
    selfie?: string;
    documentPhoto?: string;
    photo: string;
    at: string;
    reviewedAt?: string;
  }[]>([]);
  const [notesById, setNotesById] = useState<Record<number, string>>({});
  const [zoomImg, setZoomImg] = useState<{ src: string; title: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [busyId, setBusyId] = useState(0);

  const load = (targetStatus: 'pending' | 'approved' | 'rejected' = filter) => {
    setLoading(true);
    setFeedback('');
    swayApi.verifyQueue(targetStatus)
      .then((data) => {
        setItems(data.requests);
        if (data.counts) setCounts(data.counts);
      })
      .catch((err) => setFeedback(err instanceof Error ? err.message : 'No se pudo cargar la cola.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    // Cargar conteo inicial de pendientes para mostrar badge en super.
    swayApi.verifyQueue('pending')
      .then((data) => {
        if (data.counts) setCounts(data.counts);
        if (open && filter === 'pending') setItems(data.requests);
      })
      .catch(() => { /* ignore */ });
  }, []);

  useEffect(() => {
    if (open) load(filter);
  }, [open, filter]);

  const decide = async (id: number, decision: 'approved' | 'rejected') => {
    if (busyId) return;
    const customNote = String(notesById[id] || '').trim();
    if (decision === 'rejected' && !customNote) {
      setFeedback('Escribe o elige un motivo de rechazo para informar a la acompañante.');
      return;
    }
    setBusyId(id);
    setFeedback('');
    try {
      await swayApi.reviewVerify(id, decision, customNote || undefined);
      setNotesById((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      setFeedback(decision === 'approved' ? 'Solicitud aprobada y distintivo activado.' : 'Solicitud rechazada con motivo guardado.');
      load(filter);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'No se pudo guardar la decisión.');
    } finally {
      setBusyId(0);
    }
  };

  const tabs: { id: 'pending' | 'approved' | 'rejected'; label: string; count: number }[] = [
    { id: 'pending', label: 'Pendientes', count: counts.pending },
    { id: 'approved', label: 'Verificadas', count: counts.approved },
    { id: 'rejected', label: 'Rechazadas', count: counts.rejected },
  ];

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className={`flex h-11 w-full items-center justify-between rounded-[0.8rem] border px-3.5 text-left transition-colors ${
          open ? 'border-[#C17A4A] bg-[#C17A4A]/20' : 'border-[#C17A4A]/35 bg-[#C17A4A]/[0.06]'
        }`}
      >
        <span className="flex items-center gap-2">
          <span>
            <span className="block text-[0.86rem] font-medium text-[#f6dcc4]">Revisión · Verificación</span>
            <span className="block text-[0.66rem] text-[#f3ebe3]/76">Selfie y cédula · {counts.pending} pendientes</span>
          </span>
        </span>
        <span className="flex items-center gap-2">
          {counts.pending > 0 && (
            <span className="rounded-[0.35rem] bg-[#C17A4A] px-2 py-0.5 text-[0.68rem] font-semibold text-[#16110d]">
              {counts.pending}
            </span>
          )}
          <span aria-hidden>{open ? '▴' : '▾'}</span>
        </span>
      </button>
      {open && (
        <div className="mt-2.5 space-y-3 rounded-[0.85rem] border border-[#b0947a]/22 bg-[#120f0d]/95 p-3">
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filtro de verificaciones">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={filter === tab.id}
                onClick={() => setFilter(tab.id)}
                className={`sway-chip sway-chip-sm ${filter === tab.id ? 'sway-chip-on' : ''}`}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>

          {feedback && (
            <p role="status" className="rounded-[0.55rem] border border-[#C17A4A]/35 bg-[#C17A4A]/10 px-2.5 py-1.5 text-[0.74rem] text-[#f0c9a6]">
              {feedback}
            </p>
          )}

          {loading ? (
            <p className="py-2 text-[0.76rem] text-[#f3ebe3]/76">Cargando solicitudes…</p>
          ) : items.length === 0 ? (
            <p className="py-2 text-[0.76rem] text-[#f3ebe3]/76">
              {filter === 'pending'
                ? 'No hay solicitudes pendientes.'
                : filter === 'approved'
                  ? 'No hay solicitudes aprobadas aún.'
                  : 'No hay solicitudes rechazadas.'}
            </p>
          ) : (
            items.map((item) => {
              const selfieSrc = item.selfie || item.photo;
              const docSrc = item.documentPhoto || '';
              const draftNote = notesById[item.id] ?? '';
              return (
                <div key={item.id} className="rounded-[0.8rem] border border-[#C17A4A]/28 bg-[#16120f] px-3 py-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-sway text-[1.08rem] leading-tight text-[#f3ebe3]">{item.alias}</p>
                      <p className="mt-0.5 text-[0.72rem] text-[#f3ebe3]/60">
                        {[
                          item.modelType ? MODEL_TYPE_LABELS[item.modelType] : '',
                          item.city || '',
                        ].filter(Boolean).join(' · ') || 'Acompañante'}
                      </p>
                      <p className="mt-0.5 text-[0.66rem] text-[#f3ebe3]/74">
                        Enviada: {formatVerifyDate(item.at)}
                        {item.reviewedAt ? ` · Revisada: ${formatVerifyDate(item.reviewedAt)}` : ''}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-[0.35rem] border px-2 py-0.5 text-[0.64rem] uppercase tracking-[0.08em] ${
                        item.status === 'approved'
                          ? 'border-[#7ec99b]/45 bg-[#7ec99b]/12 text-[#9fe3b8]'
                          : item.status === 'rejected'
                            ? 'border-[#e08b78]/45 bg-[#e08b78]/12 text-[#f2a898]'
                            : 'border-[#C17A4A]/50 bg-[#C17A4A]/15 text-[#f6dcc4]'
                      }`}
                    >
                      {item.status === 'approved' ? 'Verificada' : item.status === 'rejected' ? 'Rechazada' : 'Pendiente'}
                    </span>
                  </div>

                  <div className="mt-2.5 grid grid-cols-2 gap-2">
                    <div>
                      <p className="mb-1 text-[0.62rem] uppercase tracking-[0.12em] text-[#d8c4a8]/65">Selfie</p>
                      {selfieSrc ? (
                        <button
                          type="button"
                          onClick={() => setZoomImg({ src: selfieSrc, title: `${item.alias} · Selfie` })}
                          className="group relative block w-full overflow-hidden rounded-[0.45rem] border border-[#b0947a]/22 bg-[#0e0c0a]"
                        >
                          <img src={selfieSrc} alt={`Selfie de ${item.alias}`} className="aspect-square w-full object-cover" />
                          <span className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 rounded bg-black/75 px-1.5 py-0.5 text-[0.62rem] text-[#f3ebe3]">
                            <Maximize2 className="h-3 w-3" /> Ampliar
                          </span>
                        </button>
                      ) : (
                        <div className="flex aspect-square items-center justify-center rounded-[0.45rem] border border-[#b0947a]/18 bg-[#0e0c0a] text-[0.7rem] text-[#f3ebe3]/35">Sin selfie</div>
                      )}
                    </div>
                    <div>
                      <p className="mb-1 text-[0.62rem] uppercase tracking-[0.12em] text-[#d8c4a8]/65">Cédula</p>
                      {docSrc ? (
                        <button
                          type="button"
                          onClick={() => setZoomImg({ src: docSrc, title: `${item.alias} · Cédula` })}
                          className="group relative block w-full overflow-hidden rounded-[0.45rem] border border-[#b0947a]/22 bg-[#0e0c0a]"
                        >
                          <img src={docSrc} alt={`Cédula de ${item.alias}`} className="aspect-square w-full object-cover" />
                          <span className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 rounded bg-black/75 px-1.5 py-0.5 text-[0.62rem] text-[#f3ebe3]">
                            <Maximize2 className="h-3 w-3" /> Ampliar
                          </span>
                        </button>
                      ) : (
                        <div className="flex aspect-square items-center justify-center rounded-[0.45rem] border border-[#b0947a]/18 bg-[#0e0c0a] text-[0.7rem] text-[#f3ebe3]/35">Sin cédula</div>
                      )}
                    </div>
                  </div>

                  {item.note && item.status !== 'pending' && (
                    <p className="mt-2 rounded-[0.45rem] border border-[#b0947a]/18 bg-[#0e0c0a]/80 px-2.5 py-1.5 text-[0.72rem] text-[#f3ebe3]/72">
                      Nota guardada: {item.note}
                    </p>
                  )}

                  {item.status === 'pending' && (
                    <div className="mt-3 space-y-2">
                      <div className="flex flex-wrap gap-1">
                        {VERIFY_REJECT_PRESETS.map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setNotesById((prev) => ({ ...prev, [item.id]: preset }))}
                            className={`rounded-[0.35rem] border px-2 py-0.5 text-[0.64rem] transition-colors ${
                              draftNote === preset
                                ? 'border-[#C17A4A] bg-[#C17A4A]/20 text-[#f6dcc4]'
                                : 'border-[#b0947a]/22 text-[#f3ebe3]/60 hover:border-[#C17A4A]/45'
                            }`}
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                      <input
                        type="text"
                        maxLength={260}
                        value={draftNote}
                        onChange={(event) => setNotesById((prev) => ({ ...prev, [item.id]: event.target.value }))}
                        placeholder="Nota para la acompañante (obligatoria al rechazar)"
                        className="sway-field h-9 w-full rounded-[0.45rem] px-2.5 text-xs"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => void decide(item.id, 'approved')}
                          className="h-10 rounded-[0.65rem] bg-[#C17A4A] text-sm font-medium text-[#16110d] disabled:opacity-50"
                        >
                          {busyId === item.id ? 'Guardando…' : 'Aprobar'}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => void decide(item.id, 'rejected')}
                          className="h-10 rounded-[0.65rem] border border-[#e8a0a0]/45 text-sm text-[#f2a898] hover:bg-[#e8a0a0]/10 disabled:opacity-50"
                        >
                          Rechazar
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
      {zoomImg && createPortal(
        <div
          className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-black/92 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={zoomImg.title}
          onClick={() => setZoomImg(null)}
        >
          <div className="mb-3 flex w-full max-w-2xl items-center justify-between text-[#f3ebe3]" onClick={(event) => event.stopPropagation()}>
            <p className="font-sway text-base">{zoomImg.title}</p>
            <button type="button" onClick={() => setZoomImg(null)} aria-label="Cerrar vista ampliada" className="rounded-full border border-[#b0947a]/35 p-2">
              <X className="h-4 w-4" />
            </button>
          </div>
          <img
            src={zoomImg.src}
            alt={zoomImg.title}
            onClick={(event) => event.stopPropagation()}
            className="max-h-[82vh] max-w-full rounded-[0.65rem] border border-[#b0947a]/25 object-contain"
          />
        </div>,
        document.body,
      )}
    </div>
  );
}

function WhatsappReviewQueue() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<{ id: number; alias: string; city: string; photo: string; whatsapp: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [busyId, setBusyId] = useState(0);

  const load = () => {
    setLoading(true);
    setFeedback('');
    swayApi.whatsappQueue()
      .then((data) => setItems(data.pending || []))
      .catch((err) => setFeedback(err instanceof Error ? err.message : 'No se pudo cargar la cola de WhatsApp.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    swayApi.whatsappQueue()
      .then((data) => setItems(data.pending || []))
      .catch(() => { /* ignore */ });
  }, []);

  useEffect(() => {
    if (open) load();
  }, [open]);

  const decide = async (id: number, decision: 'approve' | 'reject') => {
    if (busyId) return;
    setBusyId(id);
    setFeedback('');
    try {
      await swayApi.reviewWhatsapp(id, decision);
      setFeedback(decision === 'approve' ? 'WhatsApp verificado.' : 'Número rechazado y quitado del perfil.');
      load();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'No se pudo guardar la decisión.');
    } finally {
      setBusyId(0);
    }
  };

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className={`flex h-11 w-full items-center justify-between rounded-[0.8rem] border px-3.5 text-left transition-colors ${
          open ? 'border-[#C17A4A] bg-[#C17A4A]/20' : 'border-[#C17A4A]/35 bg-[#C17A4A]/[0.06]'
        }`}
      >
        <span>
          <span className="block text-[0.86rem] font-medium text-[#f6dcc4]">Revisión · WhatsApp</span>
          <span className="block text-[0.66rem] text-[#f3ebe3]/76">Números pendientes · {items.length}</span>
        </span>
        <span className="flex items-center gap-2">
          {items.length > 0 && (
            <span className="rounded-[0.35rem] bg-[#C17A4A] px-2 py-0.5 text-[0.68rem] font-semibold text-[#16110d]">
              {items.length}
            </span>
          )}
          <span aria-hidden>{open ? '▴' : '▾'}</span>
        </span>
      </button>
      {open && (
        <div className="mt-2.5 space-y-3 rounded-[0.85rem] border border-[#b0947a]/22 bg-[#120f0d]/95 p-3">
          {feedback && (
            <p role="status" className="rounded-[0.55rem] border border-[#C17A4A]/35 bg-[#C17A4A]/10 px-2.5 py-1.5 text-[0.74rem] text-[#f0c9a6]">
              {feedback}
            </p>
          )}
          {loading ? (
            <p className="py-2 text-[0.76rem] text-[#f3ebe3]/76">Cargando números…</p>
          ) : items.length === 0 ? (
            <p className="py-2 text-[0.76rem] text-[#f3ebe3]/76">No hay números pendientes.</p>
          ) : (
            items.map((item) => (
              <div key={item.id} className="rounded-[0.7rem] border border-[#b0947a]/18 bg-[#0e0c0a]/80 px-3 py-2.5">
                <p className="text-[0.86rem] text-[#f3ebe3]">{item.alias}</p>
                <p className="mt-0.5 text-[0.7rem] text-[#f3ebe3]/68">{item.city || 'Sin ciudad'} · +{item.whatsapp}</p>
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={() => void decide(item.id, 'approve')}
                    className="h-8 flex-1 rounded-lg bg-[#C17A4A] text-xs font-medium text-[#16110d] disabled:opacity-50"
                  >
                    {busyId === item.id ? '…' : 'Aprobar'}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={() => void decide(item.id, 'reject')}
                    className="h-8 flex-1 rounded-lg border border-[#e8a0a0]/40 bg-[#e8a0a0]/12 text-xs font-medium text-[#f0b4b4] disabled:opacity-50"
                  >
                    Rechazar
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function KnowPersonSheet({
  person,
  onClose,
  onDone,
}: {
  person: SwayPerson;
  onClose: () => void;
  onDone: (profile: SwayPerson) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [note, setNote] = useState('');
  const confirm = async () => {
    if (!agreed || busy) return;
    setBusy(true);
    setNote('');
    try {
      const result = await swayApi.knowPerson(person.id, true);
      onDone(result.profile);
      onClose();
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo confirmar.');
    } finally {
      setBusy(false);
    }
  };
  const modal = (
    <div className="sway-dialog-overlay fixed inset-0 z-[120] flex items-center justify-center px-4" role="dialog" aria-modal="true">
      <div className="sway-dialog max-h-[85dvh] w-full phl:max-h-[92dvh] max-w-sm overflow-y-auto rounded-[1.2rem] px-5 py-5">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <p className="sway-kicker">COMUNIDAD</p>
            <p className="mt-1 font-sway text-[1.35rem] leading-none text-[#f3ebe3]">Conozco a {person.alias}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="rounded-full border border-[#b0947a]/28 p-2">
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="rounded-[0.75rem] border border-[#C17A4A]/35 bg-[#1c1816]/55 px-3.5 py-3 text-sm leading-relaxed text-[#f3ebe3]/82">
          {COMMUNITY_CLAUSE}
        </p>
        <p className="mt-3 text-[0.72rem] leading-relaxed text-[#f3ebe3]/76">
          Esto no es el ✅ oficial. Es una afirmación tuya (solo Caballeros) visible como «Verificada por la comunidad».
        </p>
        <label className="mt-4 flex items-start gap-2.5 text-sm text-[#f3ebe3]/78">
          <input
            type="checkbox"
            className="mt-1 accent-[#C17A4A]"
            checked={agreed}
            onChange={(event) => setAgreed(event.target.checked)}
          />
          <span>He leído la cláusula y confirmo que es cierta.</span>
        </label>
        <button
          type="button"
          disabled={!agreed || busy}
          onClick={() => void confirm()}
          className="sway-clay mt-4 flex h-11 w-full items-center justify-center rounded-2xl disabled:opacity-45"
        >
          {busy ? 'Guardando…' : 'Confirmar'}
        </button>
        {note && <p className="mt-2 text-center text-[0.78rem] text-[#e0b08a]">{note}</p>}
      </div>
    </div>
  );
  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
}

function ageRange(person: Pick<SwayPerson, 'ageMin' | 'ageMax'>) {
  if (person.ageMin === person.ageMax) return `${person.ageMin} años`;
  return `${person.ageMin}–${person.ageMax} años`;
}

const AVAILABILITY_LABELS: Record<'ahora' | 'consultar', string> = {
  ahora: 'Sí, ahora',
  consultar: 'A consultar',
};

/** Ficha pública de la modelo: servicios, tarifa, disponibilidad y contadores. */
function ModelPublicPanel({
  person,
  onEdit,
  onEditAttributes,
  onEditRate,
  onEditHours,
}: {
  person: SwayPerson;
  onEdit?: () => void;
  onEditAttributes?: () => void;
  onEditRate?: () => void;
  onEditHours?: () => void;
}) {
  const availability = person.availability || 'consultar';
  const main = (person.services || []).slice(0, MAX_SERVICE_TAGS);
  const soloTalk = personSoloTalk(person);
  const extra = soloTalk ? [] : person.servicesExtra || [];
  const places = person.places || [];
  const audiences = person.servesAudiences || [];
  const languages = person.languages || [];
  const languagesLabel = languagesTagLabel(languages);
  const gender = attributeGender(person.modelType);
  const attributes = ATTRIBUTE_KEYS.filter((key) => person.attributes?.[key]);
  return (
    <div className="relative z-10 mt-4 space-y-3">
      <div className="grid grid-cols-3 gap-2">
        {onEditRate ? (
          <button type="button" onClick={onEditRate} className="rounded-[0.7rem] border border-[#C17A4A]/40 bg-[#16120f]/90 px-2.5 py-2 text-left">
            <p className="text-[0.58rem] tracking-[0.14em] text-[#f3ebe3]/58">TARIFA</p>
            <p className={`mt-1 font-sway text-[0.92rem] leading-tight ${person.rateOnRequest || !person.rateMin ? 'text-[#f3ebe3]/70' : 'text-[#f0c9a6]'}`}>
              {person.rateOnRequest || !person.rateMin ? 'Tarifa sin configurar' : rateLabel(person)}
            </p>
            <p className="mt-1 text-[0.68rem] text-[#C17A4A]">Editar tarifa</p>
          </button>
        ) : (
          <div className="rounded-[0.7rem] border border-[#b0947a]/18 bg-[#16120f]/90 px-2.5 py-2">
            <p className="text-[0.58rem] tracking-[0.14em] text-[#f3ebe3]/58">TARIFA</p>
            <p className={`mt-1 font-sway text-[1rem] leading-tight ${person.rateOnRequest ? 'text-[#f3ebe3]/70' : 'text-[#f0c9a6]'}`}>{rateLabel(person)}</p>
          </div>
        )}
        <div className="rounded-[0.7rem] border border-[#b0947a]/18 bg-[#16120f]/90 px-2.5 py-2">
          <p className="text-[0.58rem] tracking-[0.14em] text-[#f3ebe3]/58">DISPONIBLE</p>
          <p className={`mt-1 inline-flex items-center gap-1.5 font-sway text-[1rem] leading-tight ${availability === 'consultar' ? 'text-[#f3ebe3]/70' : 'text-[#9fe3b8]'}`}>
            {availability !== 'consultar' && <span className="h-1.5 w-1.5 rounded-full bg-[#3ddc84]" aria-hidden />}
            {AVAILABILITY_LABELS[availability]}
          </p>
        </div>
        <div className="rounded-[0.7rem] border border-[#b0947a]/18 bg-[#16120f]/90 px-2.5 py-2">
          <p className="text-[0.58rem] tracking-[0.14em] text-[#f3ebe3]/58">SEGUIDORES · FANS</p>
          <p className="mt-1 font-sway text-[1rem] leading-tight text-[#f3ebe3] tabular-nums">
            {person.followerCount ?? 0} · {person.fanCount ?? 0}
          </p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {onEditHours ? (
          <button type="button" onClick={onEditHours} className="min-w-0 rounded-[0.7rem] border border-[#C17A4A]/40 bg-[#16120f]/90 px-2.5 py-2 text-left">
            <p className="text-[0.58rem] tracking-[0.14em] text-[#f3ebe3]/58">HORARIO</p>
            <p className={`mt-0.5 text-[0.84rem] leading-snug ${person.schedule && person.schedule.mode !== 'consultar' ? 'text-[#f3ebe3]' : 'text-[#f3ebe3]/70'}`}>
              {person.schedule && person.schedule.mode !== 'consultar' ? scheduleLabel(person.schedule) : 'Horarios sin configurar'}
            </p>
            <p className="mt-1 text-[0.68rem] text-[#C17A4A]">Editar horarios</p>
          </button>
        ) : (
          <div className="min-w-0 rounded-[0.7rem] border border-[#b0947a]/18 bg-[#16120f]/90 px-2.5 py-2">
            <p className="text-[0.58rem] tracking-[0.14em] text-[#f3ebe3]/58">HORARIO</p>
            <p className={`mt-0.5 text-[0.84rem] leading-snug ${person.schedule && person.schedule.mode !== 'consultar' ? 'text-[#f3ebe3]' : 'text-[#f3ebe3]/70'}`}>{scheduleLabel(person.schedule)}</p>
          </div>
        )}
        <div className="min-w-0 rounded-[0.7rem] border border-[#b0947a]/18 bg-[#16120f]/90 px-2.5 py-2">
          <p className="text-[0.58rem] tracking-[0.14em] text-[#f3ebe3]/58">LUGAR DE SERVICIO</p>
          {places.length > 0 ? (
            <div className="mt-0.5 space-y-0.5">
              {places.map((place) => (
                <p key={place} className="flex items-center gap-1 text-[0.84rem] leading-snug text-[#f3ebe3]">
                  <MapPin className="h-3 w-3 shrink-0 text-[#C17A4A]" strokeWidth={1.7} aria-hidden />
                  {SERVICE_PLACE_LABELS[place]}
                </p>
              ))}
            </div>
          ) : (
            <p className="mt-0.5 text-[0.84rem] leading-snug text-[#f3ebe3]/70">{soloTalk ? 'Solo conversar' : 'A consultar'}</p>
          )}
        </div>
      </div>
      {audiences.length > 0 && (
        <div className="rounded-[0.7rem] border border-[#b0947a]/18 bg-[#16120f]/90 px-3 py-2.5">
          <p className="text-[0.58rem] tracking-[0.14em] text-[#f3ebe3]/58">PRESTA SERVICIO A</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {audiences.map((aud) => (
              <span
                key={aud}
                className="inline-flex items-center rounded-[0.35rem] border border-[#C17A4A]/45 bg-[#C17A4A]/14 px-2.5 py-0.5 text-[0.78rem] font-medium text-[#f0c9a6]"
              >
                {SERVICE_AUDIENCE_LABELS[aud]}
              </span>
            ))}
          </div>
        </div>
      )}
      {languagesLabel && (
        <div className="rounded-[0.7rem] border border-[#b0947a]/18 bg-[#16120f]/90 px-3 py-2.5">
          <p className="text-[0.58rem] tracking-[0.14em] text-[#f3ebe3]/58">IDIOMAS</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-[0.35rem] border border-[#C17A4A]/45 bg-[#C17A4A]/14 px-2.5 py-0.5 text-[0.78rem] font-medium text-[#f0c9a6]">
              <Globe className="h-3.5 w-3.5 text-[#C17A4A]" strokeWidth={1.8} aria-hidden />
              {languagesLabel}
            </span>
          </div>
        </div>
      )}
      {(soloTalk || main.length > 0) && (
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <p className="text-[0.58rem] tracking-[0.14em] text-[#f3ebe3]/58">{soloTalk ? 'SERVICIO' : 'SERVICIOS PRINCIPALES'}</p>
            {onEdit && (
              <button type="button" onClick={onEdit} className="shrink-0 text-[0.74rem] text-[#C17A4A]">
                Editar ficha
              </button>
            )}
          </div>
          {soloTalk ? (
            <SoloTalkBox />
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {main.map((service) => (
                <span
                  key={service}
                  className="inline-flex items-center gap-1 rounded-[0.35rem] border border-[#C17A4A]/55 bg-[#C17A4A]/18 px-2.5 py-1 text-[0.8rem] font-medium text-[#f0c9a6]"
                >
                  {service}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
      {!soloTalk && main.length === 0 && onEdit && (
        <button type="button" onClick={onEdit} className="w-full rounded-[0.7rem] border border-dashed border-[#C17A4A]/45 px-3 py-2.5 text-[0.8rem] text-[#f0c9a6]">
          Elige tus 4 servicios principales
        </button>
      )}
      {extra.length > 0 && (
        <div>
          <p className="mb-1.5 text-[0.58rem] tracking-[0.14em] text-[#f3ebe3]/58">TAMBIÉN OFRECE</p>
          <div className="flex flex-wrap gap-1.5" aria-label="Servicios secundarios">
            {extra.map((service) => (
              <span key={service} className="rounded-[0.35rem] border border-[#b0947a]/22 px-2 py-0.5 text-[0.72rem] text-[#f3ebe3]/62">
                {service}
              </span>
            ))}
          </div>
        </div>
      )}
      {attributes.length > 0 && (
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <p className="text-[0.58rem] tracking-[0.14em] text-[#f3ebe3]/58">APARIENCIA</p>
            {onEditAttributes && (
              <button type="button" onClick={onEditAttributes} className="shrink-0 text-[0.74rem] text-[#C17A4A]">
                Editar atributos
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5" aria-label="Atributos físicos">
            {attributes.map((key) => (
              <span key={key} className="inline-flex items-baseline gap-1 rounded-[0.35rem] border border-dashed border-[#f3ebe3]/20 px-2 py-0.5 text-[0.74rem] text-[#f3ebe3]/78">
                {key !== 'tatuajes' && key !== 'piercings' && <span className="text-[0.62rem] text-[#f3ebe3]/55">{ATTRIBUTE_LABELS[key]}</span>}
                {attributeOptionLabel(key, person.attributes?.[key] || '', gender).split(' · ')[0]}
              </span>
            ))}
          </div>
        </div>
      )}
      {attributes.length === 0 && onEditAttributes && (
        <button type="button" onClick={onEditAttributes} className="w-full rounded-[0.7rem] border border-dashed border-[#b0947a]/35 px-3 py-2.5 text-[0.8rem] text-[#f3ebe3]/70">
          Agrega tus atributos (opcional): cuerpo, ojos, cabello…
        </button>
      )}
    </div>
  );
}

function WhatsAppLogo({ className = 'h-[1.1rem] w-[1.1rem]' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
    </svg>
  );
}

/** Botón destacado + modal de la oferta «Novia por un día». */
function NoviaOfferButton({
  person,
  viewer,
  mine,
  chatOpen,
  onChat,
}: {
  person: SwayPerson;
  viewer: SwayPerson | null;
  mine: boolean;
  chatOpen: boolean;
  onChat: () => void;
}) {
  const [open, setOpen] = useState(false);
  const modal = open ? (
    <NoviaOfferModal
      person={person}
      viewer={viewer}
      mine={mine}
      chatOpen={chatOpen}
      onChat={() => {
        setOpen(false);
        onChat();
      }}
      onClose={() => setOpen(false)}
    />
  ) : null;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="relative z-10 mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-[0.8rem] border border-[#C17A4A] bg-[#C17A4A]/25 text-[0.95rem] font-medium text-[#f6dcc4] shadow-[0_10px_24px_rgba(193,122,74,0.22)] transition-colors hover:bg-[#C17A4A]/35"
      >
        <Heart className="h-4 w-4" strokeWidth={1.8} />
        {NOVIA_POR_UN_DIA_LABEL}
      </button>
      {typeof document !== 'undefined' && modal ? createPortal(modal, document.body) : modal}
    </>
  );
}

function NoviaOfferModal({
  person,
  viewer,
  mine,
  chatOpen,
  onChat,
  onClose,
}: {
  person: SwayPerson;
  viewer: SwayPerson | null;
  mine: boolean;
  chatOpen: boolean;
  onChat: () => void;
  onClose: () => void;
}) {
  return (
    <div className="sway-dialog-overlay fixed inset-0 z-[120] flex items-center justify-center px-4" role="dialog" aria-modal="true" aria-labelledby="novia-offer-title">
      <div className="sway-dialog max-h-[85dvh] w-full max-w-sm overflow-y-auto rounded-[1.15rem] px-5 py-5">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-[0.64rem] tracking-[0.16em] text-[#C17A4A]">OFERTA</p>
            <p id="novia-offer-title" className="mt-1 font-sway text-[1.45rem] leading-tight text-[#f3ebe3]">{NOVIA_POR_UN_DIA_LABEL}</p>
            <p className="mt-1 text-[0.76rem] text-[#f3ebe3]/76">{person.alias}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="rounded-[0.5rem] border border-[#b0947a]/25 p-2 text-[#f3ebe3]/70">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="rounded-[0.8rem] border border-[#C17A4A]/30 bg-[#C17A4A]/10 px-3.5 py-3">
          <p className="text-[0.62rem] tracking-[0.14em] text-[#C17A4A]/80">PRECIO</p>
          <p className="mt-1 font-sway text-[1.4rem] leading-none text-[#f0c9a6]">{noviaPriceLabel(person.noviaPrice)}</p>
        </div>
        <div className="mt-3.5">
          <p className="text-[0.62rem] tracking-[0.14em] text-[#f3ebe3]/58">QUÉ INCLUYE</p>
          <p className="mt-1.5 whitespace-pre-line text-[0.9rem] leading-relaxed text-[#f3ebe3]/82">{person.noviaDescription || 'Sin descripción.'}</p>
        </div>
        {mine ? (
          <p className="mt-4 text-center text-[0.74rem] text-[#f3ebe3]/58">Así lo ven quienes abren tu perfil.</p>
        ) : (
          <div className="mt-3">
            <ContactActions person={person} viewer={viewer} chatOpen={chatOpen} onChat={onChat} />
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Contacto: registrado/Caballero → mensaje interno + seguir; fantasma → «Pedir información».
 * WhatsApp activo solo si la creadora lo verificó y su visibilidad incluye al visitante; si no, botón gris.
 */
/** Seguir / Siguiendo en la cabecera del perfil de una creadora: visible apenas se abre el perfil. */
function FollowButton({
  person,
  ghost,
  onFollowChange,
}: {
  person: SwayPerson;
  ghost?: boolean;
  onFollowChange: (following: boolean, followerCount: number) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const following = Boolean(person.followedByMe);
  const count = person.followerCount ?? 0;
  const toggle = async () => {
    if (ghost) {
      askGuestAccount();
      return;
    }
    if (busy) return;
    setBusy(true);
    setNote('');
    try {
      if (following) await swayApi.unfollow(person.id);
      else await swayApi.follow(person.id);
      onFollowChange(!following, Math.max(0, count + (following ? -1 : 1)));
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo completar.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="relative z-10 mt-4">
      <button
        type="button"
        disabled={busy}
        aria-pressed={following}
        onClick={() => void toggle()}
        className={`flex h-11 w-full items-center justify-center gap-2 rounded-[0.8rem] border text-[0.92rem] font-medium transition-colors disabled:opacity-60 ${
          following
            ? 'border-[#C17A4A]/60 bg-[#C17A4A]/12 text-[#f0c9a6]'
            : 'border-[#C17A4A] bg-[#C17A4A]/20 text-[#f6dcc4] hover:bg-[#C17A4A]/30'
        }`}
      >
        {following ? <UserCheck className="h-4 w-4" strokeWidth={1.8} /> : <UserPlus className="h-4 w-4" strokeWidth={1.8} />}
        {following ? 'Siguiendo' : `Seguir a ${person.alias}`}
        <span className="text-[0.74rem] font-normal tabular-nums text-[#f3ebe3]/74">· {count} {count === 1 ? 'seguidor' : 'seguidores'}</span>
      </button>
      {note && <p className="mt-1.5 text-center text-[0.72rem] text-[#e0b08a]">{note}</p>}
    </div>
  );
}

function ContactActions({
  person,
  viewer,
  chatOpen,
  onChat,
}: {
  person: SwayPerson;
  viewer: SwayPerson | null;
  chatOpen: boolean;
  onChat: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const whatsapp = (person.whatsapp || '').replace(/[^\d]/g, '');
  const message = () => {
    if (chatOpen) onChat();
    else setNote('El chat no está disponible con este perfil.');
  };
  const ghost = viewer?.userLevel === 'fantasma';
  const [infoReply, setInfoReply] = useState('');
  const askInfo = async () => {
    if (busy) return;
    setBusy(true);
    setNote('');
    try {
      const result = await swayApi.infoRequest(person.id);
      setInfoReply(result.reply);
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo pedir información.');
    } finally {
      setBusy(false);
    }
  };
  // El servidor solo manda el número si está verificado y la visibilidad elegida incluye a este visitante.
  const whatsappOff = !person.hasWhatsapp || person.whatsappVisibility === 'desactivado';
  const whatsappReason = whatsapp
    ? ''
    : whatsappOff
      ? ''
      : ghost
        ? 'WhatsApp está disponible solo si tienes cuenta'
        : 'WhatsApp no disponible para tu cuenta.';
  const whatsappHref = `https://wa.me/${whatsapp}${ghost ? `?text=${encodeURIComponent(WHATSAPP_GUEST_PREFILL)}` : ''}`;
  const whatsappButton = whatsapp ? (
    <a
      href={whatsappHref}
      target="_blank"
      rel="noopener noreferrer"
      className="flex h-11 w-full items-center justify-center gap-2 rounded-[0.8rem] bg-[#25D366] text-[0.9rem] font-semibold text-white shadow-[0_8px_20px_rgba(37,211,102,0.25)] transition-colors hover:bg-[#20bd5a]"
    >
      <WhatsAppLogo />
      WhatsApp
    </a>
  ) : (
    <button
      type="button"
      disabled
      aria-disabled="true"
      title={whatsappReason}
      className="flex h-11 w-full cursor-not-allowed items-center justify-center gap-2 rounded-[0.8rem] border border-[#f3ebe3]/10 bg-[#f3ebe3]/[0.05] text-[0.9rem] text-[#f3ebe3]/35"
    >
      <WhatsAppLogo className="h-[1.1rem] w-[1.1rem] opacity-70" />
      WhatsApp
    </button>
  );
  const infoButton = (primary: boolean) => (
    <button
      type="button"
      disabled={busy}
      onClick={() => void askInfo()}
      className={
        primary || whatsappOff
          ? `flex h-12 w-full items-center justify-center gap-2 rounded-[0.8rem] bg-[#C17A4A] text-[0.95rem] font-medium text-[#16110d] shadow-[0_10px_24px_rgba(193,122,74,0.3)] disabled:opacity-60 ${whatsappOff ? 'ring-2 ring-[#C17A4A]/35 ring-offset-2 ring-offset-[#0c0c0c]' : ''}`
          : 'flex h-11 w-full items-center justify-center gap-2 rounded-[0.8rem] border border-[#C17A4A]/45 text-[0.86rem] text-[#f0c9a6] disabled:opacity-60'
      }
    >
      {primary && <MessageCircle className="h-4 w-4" strokeWidth={1.8} />}
      {busy ? 'Enviando…' : infoReply ? 'Información pedida' : 'Pedir información'}
    </button>
  );
  return (
    <div className="relative z-10 mt-4 space-y-2">
      {ghost ? (
        <>
          {infoButton(true)}
          {person.whatsappVisibility !== 'desactivado' && whatsappButton}
        </>
      ) : (
        <>
          <button
            type="button"
            onClick={message}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-[0.8rem] bg-[#C17A4A] text-[0.95rem] font-medium text-[#16110d] shadow-[0_10px_24px_rgba(193,122,74,0.3)]"
          >
            <MessageCircle className="h-4 w-4" strokeWidth={1.8} />
            Enviar mensaje
          </button>
          <div className={person.whatsappVisibility === 'desactivado' ? '' : 'grid grid-cols-2 gap-2'}>
            {person.whatsappVisibility !== 'desactivado' && whatsappButton}
            {infoButton(person.whatsappVisibility === 'desactivado')}
          </div>
        </>
      )}
      {whatsappReason && <p className="text-center text-[0.68rem] text-[#f3ebe3]/38">{whatsappReason}</p>}
      {infoReply && (
        <div className="rounded-[0.8rem] border border-[#C17A4A]/35 bg-[#C17A4A]/8 px-3.5 py-2.5">
          <p className="text-[0.6rem] tracking-[0.14em] text-[#C17A4A]/85">{person.alias.toUpperCase()} RESPONDE</p>
          <p className="mt-1 text-[0.86rem] leading-relaxed text-[#f3ebe3]/90">{infoReply}</p>
        </div>
      )}
      {ghost && <p className="text-center text-[0.7rem] leading-snug text-[#f3ebe3]/62">{GUEST_SIGNUP_MESSAGE}</p>}
      {note && <p className="text-center text-[0.72rem] text-[#e0b08a]">{note}</p>}
    </div>
  );
}

/** Estadísticas privadas: solo la modelo en su propio perfil. */
function ModelStatsPanel({ person, defaultOpen = false }: { person: SwayPerson; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const [stats, setStats] = useState<SwayStats | null>(null);
  const [tab, setTab] = useState<'posts' | 'seguidores' | 'fans'>('posts');
  const [expanded, setExpanded] = useState<number | null>(null);
  const [note, setNote] = useState('');
  useEffect(() => {
    if (!open || stats) return;
    swayApi.stats().then(setStats).catch((err) => setNote(err instanceof Error ? err.message : 'No se pudo cargar.'));
  }, [open, stats]);
  const totals = stats?.totals;
  const cell = (label: string, value: React.ReactNode) => (
    <div className="rounded-[0.6rem] border border-[#b0947a]/15 bg-[#120f0d] px-2.5 py-2">
      <p className="font-sway text-[1.2rem] leading-none text-[#f3ebe3] tabular-nums">{value}</p>
      <p className="mt-1 text-[0.6rem] tracking-[0.1em] text-[#f3ebe3]/74">{label}</p>
    </div>
  );
  return (
    <div className="relative z-10 mt-4 rounded-[0.95rem] border border-[#C17A4A]/30 bg-[#16120f]/90 px-4 py-3.5">
      <button type="button" onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between gap-3 text-left">
        <span>
          <span className="inline-flex items-center gap-1.5 text-[0.68rem] tracking-[0.14em] text-[#C17A4A]">
            <BarChart3 className="h-3.5 w-3.5" strokeWidth={1.7} />
            ESTADÍSTICAS PRIVADAS
          </span>
          <span className="mt-1 block text-[0.74rem] text-[#f3ebe3]/76">Solo tú las ves.</span>
        </span>
        <span className={`sway-chip shrink-0 ${open ? 'sway-chip-on' : ''}`}>{open ? 'Cerrar' : 'Ver'}</span>
      </button>
      {open && !stats && <p className="mt-3 text-sm text-[#f3ebe3]/76">{note || 'Cargando…'}</p>}
      {open && stats && totals && (
        <div className="mt-3.5 space-y-3">
          <div className="grid grid-cols-3 gap-2">
            {cell('SEGUIDORES', totals.followers)}
            {cell('FANS', totals.fans)}
            {cell('POSTS', totals.posts)}
            {cell('LIKES', totals.likes)}
            {cell('COMENTARIOS', totals.comments)}
            {cell('MENSAJES', `${totals.messages}`)}
          </div>
          <p className="text-[0.72rem] text-[#f3ebe3]/55">
            {totals.messagePeople} personas te escribieron · {totals.unreadMessages} sin leer
          </p>
          <div className="rounded-[0.7rem] border border-[#C17A4A]/30 bg-[#C17A4A]/8 px-3 py-2.5">
            <p className="text-[0.62rem] tracking-[0.14em] text-[#C17A4A]">INGRESOS</p>
            <p className="mt-1 font-sway text-[1.3rem] leading-none text-[#f3ebe3]">
              {stats.income.earnedTokens} tokens <span className="text-[0.85rem] text-[#f3ebe3]/55">· ${stats.income.earnedUsd.toFixed(2)}</span>
            </p>
            {stats.income.byKind.length > 0 && (
              <p className="mt-1 text-[0.68rem] text-[#f3ebe3]/76">
                {stats.income.byKind.map((row) => `${STATS_INCOME_LABELS[row.kind] || row.kind}: ${row.tokens}t`).join(' · ')}
              </p>
            )}
          </div>
          <div className="flex gap-2">
            {([['posts', 'Publicaciones'], ['seguidores', 'Seguidores'], ['fans', 'Fans']] as const).map(([id, label]) => (
              <button key={id} type="button" onClick={() => setTab(id)} className={`sway-chip flex-1 ${tab === id ? 'sway-chip-on' : ''}`}>{label}</button>
            ))}
          </div>
          {tab === 'posts' && (
            <div className="space-y-2">
              {stats.posts.length === 0 && <p className="text-sm text-[#f3ebe3]/74">Aún no publicaste.</p>}
              {stats.posts.map((post) => (
                <div key={post.id} className="rounded-[0.6rem] border border-[#b0947a]/15 bg-[#120f0d] px-3 py-2.5">
                  <button type="button" onClick={() => setExpanded((value) => (value === post.id ? null : post.id))} className="flex w-full items-center gap-2.5 text-left">
                    {post.mediaUrl && !/\.(mp4|webm|mov)$/i.test(post.mediaUrl) && !post.mediaUrl.startsWith('data:video') ? (
                      <img src={post.mediaUrl} alt="" className="h-10 w-10 shrink-0 rounded-[0.35rem] object-cover" />
                    ) : null}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[0.8rem] text-[#f3ebe3]/80">{post.body || 'Foto / vídeo'}</span>
                      <span className="mt-0.5 block text-[0.66rem] text-[#f3ebe3]/74">
                        {VISIBILITY_SHORT[post.visibility] || post.visibility} · {post.likes} likes · {post.comments} comentarios
                        {post.unlocks > 0 ? ` · ${post.unlocks} desbloqueos (${post.unlockTokens}t)` : ''}
                      </span>
                    </span>
                  </button>
                  {expanded === post.id && (
                    <div className="mt-2 space-y-1 border-t border-[#b0947a]/12 pt-2 text-[0.72rem]">
                      <p className="text-[#f3ebe3]/55">Likes: {post.likers.length ? post.likers.join(', ') : 'nadie todavía'}</p>
                      {post.commentList.map((comment) => (
                        <p key={comment.id} className={comment.mine ? 'pl-3 text-[#e0b08a]/85' : 'text-[#f3ebe3]/70'}>
                          <span className="text-[#f3ebe3]">{comment.mine ? 'Tú' : comment.alias}:</span> {comment.body}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
          {tab !== 'posts' && (
            <div className="space-y-1.5">
              {(tab === 'seguidores' ? stats.followers : stats.fans).length === 0 && (
                <p className="text-sm text-[#f3ebe3]/74">{tab === 'seguidores' ? 'Todavía nadie te sigue.' : 'Aún no tienes fans activos.'}</p>
              )}
              {(tab === 'seguidores' ? stats.followers : stats.fans).map((row) => (
                <div key={row.id} className="flex items-center gap-2.5 rounded-[0.55rem] bg-[#120f0d] px-2.5 py-2">
                  <Face person={row} size="h-8 w-8" />
                  <span className="truncate text-[0.82rem] text-[#f3ebe3]/85">{row.alias}</span>
                  {'expiresAt' in row && (
                    <span className="ml-auto shrink-0 text-[0.66rem] text-[#f3ebe3]/72">
                      hasta {new Date(row.expiresAt).toLocaleDateString('es-CO', { day: '2-digit', month: 'short' })}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
          <p className="text-[0.66rem] text-[#f3ebe3]/35">{person.alias}, esto no lo ve nadie más.</p>
        </div>
      )}
    </div>
  );
}

const STATS_INCOME_LABELS: Record<string, string> = {
  post_earn: 'Exclusivos',
  fan_earn: 'Club de fans',
  tip_earn: 'Propinas',
};

const VISIBILITY_SHORT: Record<string, string> = {
  public: 'Público',
  private: 'Privado',
  fans: 'Solo Fans',
  exclusive: 'Exclusivo',
};

/** Perfil de usuario/cliente: solo nick, nivel y foto opcional. */
function purchaseDate(value: string) {
  const date = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(value) ? value : `${value.replace(' ', 'T')}Z`);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** «Mis compras»: fotos, vídeos y publicaciones desbloqueadas, permanentes, en cuadrícula o agrupados por acompañante. */
function MyPurchases({
  purchases,
  fanClubs,
  onOpen,
}: {
  purchases: SwayPurchase[] | null;
  fanClubs?: SwayFanClubEntry[] | null;
  onOpen?: (id: number) => void;
}) {
  const [creator, setCreator] = useState<number | null>(null);
  const [kind, setKind] = useState<'all' | 'image' | 'video'>('all');
  const [byModel, setByModel] = useState(false);
  const [viewing, setViewing] = useState<{ purchase: SwayPurchase; index: number } | null>(null);
  const [viewingText, setViewingText] = useState<SwayPurchase | null>(null);

  const creators = useMemo(() => {
    const map = new Map<number, { id: number; alias: string; photo: string; active: boolean; count: number }>();
    for (const purchase of purchases || []) {
      const entry = map.get(purchase.creator.id) || {
        id: purchase.creator.id,
        alias: purchase.creator.alias,
        photo: purchase.creator.photo,
        active: purchase.creator.active,
        count: 0,
      };
      entry.count += 1;
      map.set(purchase.creator.id, entry);
    }
    return [...map.values()];
  }, [purchases]);

  useEffect(() => {
    if (creator !== null && !creators.some((c) => c.id === creator)) {
      setCreator(null);
    }
  }, [creator, creators]);

  type PurchaseTile = {
    purchase: SwayPurchase;
    item: { url: string; kind: 'image' | 'video' } | null;
    index: number;
  };

  const tiles = useMemo<PurchaseTile[]>(() => {
    const out: PurchaseTile[] = [];
    for (const purchase of purchases || []) {
      if (creator !== null && purchase.creator.id !== creator) continue;
      if (purchase.media && purchase.media.length > 0) {
        purchase.media.forEach((item, index) => {
          if (kind === 'all' || item.kind === kind) {
            out.push({ purchase, item, index });
          }
        });
      } else if (kind === 'all') {
        out.push({ purchase, item: null, index: 0 });
      }
    }
    return out;
  }, [purchases, creator, kind]);

  const groups = useMemo(() => {
    const map = new Map<number, PurchaseTile[]>();
    for (const tile of tiles) {
      map.set(tile.purchase.creator.id, [...(map.get(tile.purchase.creator.id) || []), tile]);
    }
    return [...map.values()];
  }, [tiles]);

  const fanClubsSection = fanClubs !== undefined && (
    <div className="rounded-[0.85rem] border border-[#b0947a]/18 bg-[#16120f]/90 px-3.5 py-3">
      <p className="text-[0.64rem] uppercase tracking-[0.14em] text-[#C17A4A]">Fans de</p>
      {fanClubs === null ? (
        <p className="mt-1.5 text-[0.76rem] text-[#f3ebe3]/74">Cargando…</p>
      ) : fanClubs.length === 0 ? (
        <p className="mt-1.5 text-[0.8rem] text-[#f3ebe3]/62">Aún no eres fan de ninguna acompañante.</p>
      ) : (
        <div className="mt-2 space-y-1.5">
          {fanClubs.map((fc) => (
            <button
              key={fc.id}
              type="button"
              onClick={() => onOpen?.(fc.id)}
              className="flex w-full items-center gap-2.5 rounded-[0.65rem] border border-[#C17A4A]/25 bg-[#1c1510]/80 px-2.5 py-2 text-left transition-colors hover:border-[#C17A4A]/55"
            >
              <Face person={fc} size="h-8 w-8" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-sway text-[0.98rem] leading-tight text-[#f3ebe3]">{fc.alias}</span>
                <span className="block text-[0.66rem] text-[#e0b08a]">Club de fans activo</span>
              </span>
              <span className="shrink-0 text-[0.7rem] text-[#C17A4A]">Ver perfil</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );

  if (purchases === null) {
    return (
      <div className="space-y-2.5">
        {fanClubsSection}
        <p className="py-4 text-center text-[0.78rem] text-[#f3ebe3]/74">Cargando…</p>
      </div>
    );
  }
  if (purchases.length === 0) {
    return (
      <div className="space-y-2.5">
        {fanClubsSection}
        <div className="rounded-[0.85rem] border border-[#b0947a]/18 bg-[#16120f]/90 px-4 py-4 text-center">
          <p className="text-[0.82rem] text-[#f3ebe3]/70">Todavía no has comprado contenido.</p>
          <p className="mt-1 text-[0.72rem] text-[#f3ebe3]/74">Lo que desbloquees en los posts exclusivos queda guardado aquí para siempre.</p>
        </div>
      </div>
    );
  }
  const grid = (list: PurchaseTile[]) => (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 md:gap-2.5">
      {list.map(({ purchase, item, index }) => (
        <button
          key={`${purchase.id}-${index}`}
          type="button"
          onClick={() => (item ? setViewing({ purchase, index }) : setViewingText(purchase))}
          className="group flex flex-col overflow-hidden rounded-[0.65rem] border border-[#b0947a]/20 bg-[#120f0c] text-left transition-colors hover:border-[#C17A4A]/55"
          aria-label={`Ver compra de ${purchase.creator.alias}`}
        >
          <div className="relative aspect-square w-full overflow-hidden bg-[#1a1512]">
            {item ? (
              item.kind === 'video' ? (
                <video src={item.url} muted playsInline preload="metadata" className="h-full w-full object-cover" />
              ) : (
                <img src={item.url} alt="" loading="lazy" className="h-full w-full object-cover" />
              )
            ) : (
              <div className="flex h-full w-full flex-col justify-between p-2.5 text-left">
                <span className="inline-flex w-fit items-center gap-1 rounded-[0.3rem] border border-[#C17A4A]/40 bg-[#C17A4A]/15 px-1.5 py-0.5 text-[0.58rem] uppercase tracking-[0.08em] text-[#f0c9a6]">
                  Exclusivo
                </span>
                <p className="line-clamp-4 text-[0.72rem] leading-snug text-[#f3ebe3]/82">
                  {purchase.body || 'Contenido exclusivo desbloqueado'}
                </p>
              </div>
            )}
            {item?.kind === 'video' && (
              <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/65">
                <Play className="h-2.5 w-2.5 text-white" fill="currentColor" strokeWidth={1.2} />
              </span>
            )}
          </div>
          <div className="px-2 py-1.5">
            <p className="truncate font-sway text-[0.86rem] leading-tight text-[#f3ebe3]">{purchase.creator.alias}</p>
            <p className="mt-0.5 truncate text-[0.64rem] text-[#f3ebe3]/55">{purchaseDate(purchase.purchasedAt)}</p>
          </div>
        </button>
      ))}
    </div>
  );
  return (
    <div className="space-y-2.5">
      {fanClubsSection}
      <div className="flex flex-wrap gap-1.5">
        {([['all', 'Todo'], ['image', 'Fotos'], ['video', 'Vídeos']] as const).map(([id, label]) => (
          <button key={id} type="button" onClick={() => setKind(id)} className={`sway-chip ${kind === id ? 'sway-chip-on' : ''}`}>
            {label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            setByModel((value) => !value);
            setKind('all');
          }}
          className={`sway-chip ml-auto ${byModel ? 'sway-chip-on' : ''}`}
        >
          Por acompañante
        </button>
      </div>
      {(creators.length > 1 || (byModel && creators.length > 0)) && (
        <div className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
          <button type="button" onClick={() => setCreator(null)} className={`sway-chip shrink-0 ${creator === null ? 'sway-chip-on' : ''}`}>
            Todas
          </button>
          {creators.map((entry) => (
            <button key={entry.id} type="button" onClick={() => setCreator(entry.id)} className={`sway-chip shrink-0 ${creator === entry.id ? 'sway-chip-on' : ''}`}>
              {entry.alias} · {entry.count}
            </button>
          ))}
        </div>
      )}
      {tiles.length === 0 ? (
        <p className="py-3 text-center text-[0.76rem] text-[#f3ebe3]/74">Nada con estos filtros.</p>
      ) : byModel ? (
        groups.map((list) => {
          const owner = list[0].purchase.creator;
          return (
            <div key={owner.id} className="space-y-2 rounded-[0.8rem] border border-[#b0947a]/16 bg-[#16120f]/75 p-2.5">
              <button
                type="button"
                disabled={!owner.active}
                onClick={() => onOpen?.(owner.id)}
                className="flex w-full items-center gap-2.5 text-left disabled:opacity-60"
              >
                <Face person={owner} size="h-8 w-8" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-sway text-[1rem] leading-tight text-[#f3ebe3]">{owner.alias}</span>
                  <span className="block text-[0.66rem] text-[#f3ebe3]/76">
                    {list.length} {list.length === 1 ? 'compra' : 'compras'}
                  </span>
                </span>
                {owner.active && <span className="shrink-0 text-[0.72rem] text-[#C17A4A]">Ver perfil</span>}
              </button>
              {grid(list)}
            </div>
          );
        })
      ) : (
        grid(tiles)
      )}
      {viewing && (
        <MediaFullscreenViewer
          items={viewing.purchase.media}
          startIndex={viewing.index}
          label={viewing.purchase.creator.alias}
          onClose={() => setViewing(null)}
          footer={
            <div className="flex items-center justify-between gap-3 text-[0.78rem] text-white/80">
              <span>
                Comprado el {purchaseDate(viewing.purchase.purchasedAt)} · {viewing.purchase.tokens}t
              </span>
              {viewing.purchase.creator.active && onOpen && (
                <button
                  type="button"
                  onClick={() => {
                    const id = viewing.purchase.creator.id;
                    setViewing(null);
                    onOpen(id);
                  }}
                  className="shrink-0 text-[#f0c9a6]"
                >
                  Ver perfil de {viewing.purchase.creator.alias}
                </button>
              )}
            </div>
          }
        />
      )}
      {viewingText && (
        <div
          className="sway-dialog-overlay fixed inset-0 z-[120] flex items-center justify-center px-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setViewingText(null)}
        >
          <div className="sway-dialog w-full max-w-sm rounded-[1.1rem] px-5 py-5 text-[#f3ebe3]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-3">
              <p className="font-sway text-[1.25rem] text-[#f3ebe3]">{viewingText.creator.alias}</p>
              <button type="button" onClick={() => setViewingText(null)} aria-label="Cerrar" className="rounded-[0.5rem] border border-[#b0947a]/25 p-1.5 text-[#f3ebe3]/70">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-3 whitespace-pre-wrap text-[0.88rem] leading-relaxed text-[#f3ebe3]/88">
              {viewingText.body || 'Contenido exclusivo desbloqueado.'}
            </p>
            <p className="mt-4 text-[0.74rem] text-[#f3ebe3]/55">
              Comprado el {purchaseDate(viewingText.purchasedAt)} · {viewingText.tokens}t
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

/** Badge del usuario: más brillo cuanto más alto el nivel (Oro, Platino, Diamante). */
function MemberBadgeChip({ badge, className = '', compact = false }: { badge: SwayMemberBadge; className?: string; compact?: boolean }) {
  const label = MEMBER_BADGE_LABELS[badge];
  return (
    <span className={`sway-badge sway-badge-${badge} ${compact ? 'sway-badge-compact' : ''} ${className}`}>
      {isMemberTier(badge) && <Crown className={compact ? 'h-2.5 w-2.5' : 'h-3 w-3'} strokeWidth={1.8} />}
      {compact ? label : label.toUpperCase()}
    </span>
  );
}

function membershipDate(iso: string) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' });
}

function membershipPlanLabel(plan?: string) {
  return plan === 'monthly' ? '1 mes' : '6 meses';
}

function GhostRegisterCard() {
  const benefits = ['Comentar', 'Seguir y guardar', 'Contactar acompañantes', 'Ver y desbloquear contenido exclusivo', 'Acceder a más funciones'];
  return (
    <div className="sway-offer overflow-hidden rounded-[1.05rem] shadow-[0_16px_36px_rgba(193,122,74,0.16)]">
      <div className="border-b border-[#C17A4A]/22 px-4 py-4">
        <p className="text-[0.64rem] tracking-[0.16em] text-[#C17A4A]">TU CUENTA</p>
        <p className="mt-1 font-sway text-[1.55rem] leading-tight text-[#f3ebe3]">Crea tu cuenta</p>
        <p className="mt-1.5 text-[0.8rem] leading-relaxed text-[#f3ebe3]/72">
          El registro es rápido. Con una cuenta puedes participar en Scortsway y guardar lo que te gusta.
        </p>
      </div>
      <div className="px-4 py-4">
        <ul className="space-y-1.5">
          {benefits.map((item) => (
            <li key={item} className="flex items-center gap-2 text-[0.82rem] text-[#f3ebe3]/82">
              <Check className="h-3.5 w-3.5 shrink-0 text-[#C17A4A]" strokeWidth={2} />
              {item}
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => askGuestAccount()}
          className="sway-btn sway-btn-primary mt-3.5 h-11 w-full text-sm"
        >
          Crear cuenta
        </button>
      </div>
    </div>
  );
}

function FirstMembershipGiftNotice({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open || typeof document === 'undefined') return null;
  return createPortal(
    <div className="fixed inset-0 z-[160] flex items-center justify-center bg-black/70 px-4" role="dialog" aria-modal="true" aria-labelledby="first-gift-title">
      <div className="sway-dialog w-full max-w-sm rounded-[1.15rem] px-5 py-5 text-[#f3ebe3]">
        <h2 id="first-gift-title" className="font-sway text-[1.45rem] leading-tight">¡Ganaste 5 tokens!</h2>
        <div className="mt-3 space-y-1.5 text-[0.84rem] leading-relaxed text-[#f3ebe3]/82">
          <p>Por tu primera compra recibes 5 tokens de regalo.</p>
          <p>Úsalos para enviar una propina, comprar contenido o unirte a un club de fans.</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="mt-4 flex h-10 w-full items-center justify-center rounded-[0.7rem] bg-[#C17A4A] text-[0.84rem] font-medium text-[#16110d]"
        >
          Entendido
        </button>
      </div>
    </div>,
    document.body
  );
}

/** Estado de la membresía Caballero: inactiva («Elige tu membresía») o activa con renovación acumulativa y compra de tokens. */
function MembershipCard({
  person,
  onSelf,
  onBuyTokens,
}: {
  person: SwayPerson;
  onSelf: (profile: SwayPerson) => void;
  onBuyTokens?: () => void;
}) {
  const [busyPlan, setBusyPlan] = useState<MembershipPlan | ''>('');
  const [pendingPlan, setPendingPlan] = useState<MembershipPlan | null>(null);
  const [renewOpen, setRenewOpen] = useState(false);
  const [renewPlan, setRenewPlan] = useState<MembershipPlan>(() =>
    person.membershipPlan === 'monthly' ? 'monthly' : 'semester'
  );
  const [note, setNote] = useState('');
  const active = Boolean(person.membershipActive);
  const next = active ? nextMemberTier(person.tokenBalance ?? 0) : null;
  const monthly = membershipPlanMeta('monthly');
  const semester = membershipPlanMeta('semester');
  const activeUntilLabel = membershipDate(person.membershipUntil || '');

  const projectedUntilLabel = (() => {
    const baseMs = Math.max(Date.now(), Date.parse(person.membershipUntil || '') || Date.now());
    const addDays = renewPlan === 'monthly' ? monthly.days : semester.days;
    return membershipDate(new Date(baseMs + addDays * 86_400_000).toISOString());
  })();

  const [pendingCrypto, setPendingCrypto] = useState<SwayPendingCryptoPayment | null>(null);
  const [giftNotice, setGiftNotice] = useState(false);

  useEffect(() => {
    if (person.profileKind === 'acompanante') return;
    swayApi.membership()
      .then((state) => {
        if (state.firstMembershipGiftNotice) setGiftNotice(true);
      })
      .catch(() => {});
  }, [person.id, person.profileKind, person.membershipActive, person.tokenBalance]);

  const closeGiftNotice = () => {
    setGiftNotice(false);
    void swayApi.ackFirstMembershipGift().catch(() => {});
  };

  const buy = async (plan: MembershipPlan) => {
    if (busyPlan) return;
    setBusyPlan(plan);
    setNote('');
    setPendingCrypto(null);
    try {
      const result = await swayApi.buyMembership(plan);
      if (result.pending && result.paymentId && result.payAddress) {
        setPendingCrypto({
          paymentId: result.paymentId,
          provider: result.provider || 'nowpayments',
          paymentRef: result.paymentRef || '',
          payAddress: result.payAddress,
          payAmount: result.payAmount ?? 0,
          payCurrency: result.payCurrency || 'usdttrc20',
          networkLabel: result.networkLabel || '',
          expiresAt: result.expiresAt || '',
          qrUri: result.qrUri || result.payAddress,
          billingDescriptor: result.billingDescriptor,
          kind: 'membership',
        });
        setNote(result.message || 'Pago iniciado. Envía el monto exacto en USDT para activar tu membresía.');
        return;
      }
      const me = await swayApi.me();
      onSelf(me.profile);
      setRenewOpen(false);
      if (result.firstMembershipGift || result.firstMembershipGiftNotice) setGiftNotice(true);
      else setNote(result.message || `Membresía activa hasta el ${membershipDate(result.until || me.profile.membershipUntil || '')}.`);
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo activar.');
    } finally {
      setBusyPlan('');
    }
  };

  if (active) {
    return (
      <div className="overflow-hidden rounded-[1.05rem] border border-[#C17A4A]/55 bg-[#1c1510]/95">
        <div className="px-4 py-4">
          <p className="inline-flex items-center gap-1.5 text-[0.68rem] font-medium tracking-[0.14em] text-[#C17A4A]">
            <Crown className="h-3.5 w-3.5" strokeWidth={1.9} aria-hidden />
            MEMBRESÍA CABALLERO ACTIVA
          </p>
          <p className="mt-1.5 font-sway text-[1.32rem] leading-snug text-[#f3ebe3]">
            Plan de {membershipPlanLabel(person.membershipPlan)} · Activa hasta el {activeUntilLabel}.
          </p>
          {next && (
            <p className="mt-1.5 text-[0.72rem] text-[#e6c4a8]/80">
              Te faltan {next.missing} tokens en tu cuenta para {MEMBER_BADGE_LABELS[next.tier]}.
            </p>
          )}
          <div className="mt-3.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setRenewPlan(person.membershipPlan === 'monthly' ? 'monthly' : 'semester');
                setRenewOpen((value) => !value);
              }}
              className={`sway-btn h-11 text-[0.84rem] ${
                renewOpen
                  ? 'border border-[#C17A4A] bg-[#C17A4A]/20 text-[#f6dcc4]'
                  : 'border border-[#C17A4A]/45 bg-[#16120f]/85 text-[#f0c9a6]'
              }`}
            >
              Renovar membresía
            </button>
            {onBuyTokens && (
              <button
                type="button"
                onClick={onBuyTokens}
                className={`sway-btn h-11 text-[0.84rem] ${RECHARGE_BTN_CLASS}`}
              >
                Recargar tokens
              </button>
            )}
          </div>

          {renewOpen && (
            <div className="mt-3.5 space-y-3 rounded-[0.85rem] border border-[#C17A4A]/35 bg-[#14100d]/90 p-3.5">
              <p className="text-[0.8rem] leading-relaxed text-[#f3ebe3]/82">
                Tienes activa tu plan. Si renuevas, el tiempo se suma a tu vencimiento actual. Tendrías activa hasta el{' '}
                <span className="font-medium text-[#f0c9a6]">{projectedUntilLabel}</span>.
              </p>
              <div className="grid gap-2">
                {([monthly, semester] as const).map((plan) => (
                  <button
                    key={plan.plan}
                    type="button"
                    onClick={() => setRenewPlan(plan.plan)}
                    className={`flex w-full items-center justify-between rounded-[0.7rem] border px-3 py-2.5 text-left transition-colors ${
                      renewPlan === plan.plan
                        ? 'border-[#C17A4A] bg-[#C17A4A]/18'
                        : 'border-[#b0947a]/22 bg-[#16120f]/80'
                    }`}
                  >
                    <span>
                      <span className="block font-sway text-[1.02rem] leading-none text-[#f3ebe3]">
                        {plan.label} – ${plan.priceCop.toLocaleString('es-CO')}
                      </span>
                      <span className="mt-1 block text-[0.68rem] text-[#f3ebe3]/58">
                        {plan.days} días
                      </span>
                    </span>
                    <span className={`h-4 w-4 rounded-full border-2 ${renewPlan === plan.plan ? 'border-[#C17A4A] bg-[#C17A4A]' : 'border-[#b0947a]/45'}`} aria-hidden />
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={Boolean(busyPlan)}
                onClick={() => setPendingPlan(renewPlan)}
                className="sway-btn sway-btn-primary h-10 w-full text-[0.86rem] disabled:opacity-50"
              >
                {busyPlan ? 'Renovando…' : `Confirmar renovación (${renewPlan === 'monthly' ? '1 mes' : '6 meses'})`}
              </button>
            </div>
          )}

          {pendingCrypto && (
            <CryptoPaymentBox
              payment={pendingCrypto}
              onConfirmed={() => {
                void swayApi.me().then((me) => onSelf(me.profile));
                setRenewOpen(false);
                void swayApi.membership().then((state) => {
                  if (state.firstMembershipGiftNotice) setGiftNotice(true);
                  else setNote('¡Membresía confirmada y renovada!');
                }).catch(() => setNote('¡Membresía confirmada y renovada!'));
              }}
              onClose={() => setPendingCrypto(null)}
            />
          )}

          {note && <p className="mt-2.5 text-center text-[0.74rem] text-[#e0b08a]">{note}</p>}
        </div>
        <FirstMembershipGiftNotice open={giftNotice} onClose={closeGiftNotice} />
        <BillingNoticeModal
          open={pendingPlan !== null}
          busy={Boolean(busyPlan)}
          onCancel={() => setPendingPlan(null)}
          onConfirm={() => {
            const next = pendingPlan;
            setPendingPlan(null);
            if (next) void buy(next);
          }}
        />
      </div>
    );
  }

  const benefits = [
    'Comprar videos, imágenes y contenido exclusivo',
    'Enviar propinas',
    'Tener insignia y color distintivo',
    'Ver publicaciones solo para miembros',
  ];

  return (
    <div className="sway-offer overflow-hidden rounded-[1.05rem] border border-[#C17A4A]/28">
      <div className="px-4 py-4">
        <p className="text-[0.66rem] tracking-[0.14em] text-[#C17A4A]">MEMBRESÍA CABALLERO</p>
        <p className="mt-1 font-sway text-[1.45rem] leading-tight text-[#f3ebe3]">Elige tu membresía</p>
        <p className="mt-2 text-[0.8rem] font-medium text-[#f3ebe3]/82">Con la membresía puedes:</p>
        <ul className="mt-1.5 space-y-1 text-[0.78rem] leading-snug text-[#f3ebe3]/75">
          {benefits.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <span className="mt-0.5 text-[#C17A4A]" aria-hidden>•</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
        <div className="mt-3.5 grid gap-2">
          {([monthly, semester] as const).map((plan) => (
            <button
              key={plan.plan}
              type="button"
              disabled={Boolean(busyPlan)}
              onClick={() => setPendingPlan(plan.plan)}
              className={`flex w-full items-center justify-between rounded-[0.75rem] border px-3.5 py-3 text-left disabled:opacity-50 ${
                plan.plan === 'semester'
                  ? 'border-[#C17A4A]/55 bg-[#C17A4A]/14'
                  : 'border-[#C17A4A]/28 bg-[#16120f]/80'
              }`}
            >
              <span>
                <span className="block font-sway text-[1.12rem] leading-none text-[#f3ebe3]">
                  {plan.label} – ${plan.priceCop.toLocaleString('es-CO')}
                </span>
                <span className="mt-1 block text-[0.7rem] text-[#f3ebe3]/58">
                  {plan.days} días
                  {plan.plan === 'monthly' ? ' · 5 tokens de regalo en tu primera compra' : ''}
                </span>
              </span>
              <span className="rounded-[0.5rem] bg-[#C17A4A] px-2.5 py-1.5 text-[0.78rem] font-medium text-[#16110d]">
                {busyPlan === plan.plan ? '…' : 'Elegir'}
              </span>
            </button>
          ))}
        </div>
        <div className="mt-3 space-y-1 text-[0.74rem] leading-relaxed text-[#f3ebe3]/60">
          <p>El {MEMBERSHIP_DISCOUNT_PCT}% de descuento se aplica cuando desbloqueas contenido con tus tokens.</p>
          <p>Puedes recargar tokens cuando quieras.</p>
        </div>
        {pendingCrypto && (
          <CryptoPaymentBox
            payment={pendingCrypto}
            onConfirmed={() => {
              void swayApi.me().then((me) => onSelf(me.profile));
              void swayApi.membership().then((state) => {
                if (state.firstMembershipGiftNotice) setGiftNotice(true);
                else setNote('¡Membresía Caballero confirmada y activada!');
              }).catch(() => setNote('¡Membresía Caballero confirmada y activada!'));
            }}
            onClose={() => setPendingCrypto(null)}
          />
        )}
        {note && <p className="mt-2 text-center text-[0.74rem] text-[#e0b08a]">{note}</p>}
      </div>
      <FirstMembershipGiftNotice open={giftNotice} onClose={closeGiftNotice} />
      <BillingNoticeModal
        open={pendingPlan !== null}
        busy={Boolean(busyPlan)}
        onCancel={() => setPendingPlan(null)}
        onConfirm={() => {
          const next = pendingPlan;
          setPendingPlan(null);
          if (next) void buy(next);
        }}
      />
    </div>
  );
}

function ClientProfile({
  person,
  mine,
  mode,
  viewer,
  onBack,
  onSelf,
  onSettings,
  onWantPrefs,
  onNotify,
  noticeUnread = 0,
  onChat,
  chatOpen,
  onOpen,
  saved = [],
  onSavedChange,
  onOverlayChange,
}: {
  person: SwayPerson;
  mine: boolean;
  mode: Mode;
  viewer: SwayPerson | null;
  onBack?: () => void;
  onSelf: (person: SwayPerson) => void;
  onSettings?: () => void;
  onWantPrefs?: () => void;
  onNotify?: () => void;
  noticeUnread?: number;
  onChat: () => void;
  chatOpen: boolean;
  onOpen?: (id: number) => void;
  saved?: SwayPost[];
  onSavedChange?: (post: SwayPost) => void;
  onOverlayChange?: (open: boolean) => void;
}) {
  const [walletOpen, setWalletOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [ghostWant, setGhostWant] = useState<SwayModelType[]>(() =>
    person.wantTypes?.length ? person.wantTypes : [...MODEL_TYPES]
  );
  const [ghostWantBusy, setGhostWantBusy] = useState(false);
  const [ghostWantNote, setGhostWantNote] = useState('');
  const [section, setSection] = useState<'siguiendo' | 'guardados' | 'compras'>('siguiendo');
  const [following, setFollowing] = useState<SwayFollowedPerson[] | null>(null);
  const [purchases, setPurchases] = useState<SwayPurchase[] | null>(null);
  const [fanClubs, setFanClubs] = useState<SwayFanClubEntry[] | null>(null);
  const ghostWantAbortRef = useRef<AbortController | null>(null);
  useEffect(() => () => ghostWantAbortRef.current?.abort(), []);
  useEffect(() => {
    setGhostWant(person.wantTypes?.length ? person.wantTypes : [...MODEL_TYPES]);
  }, [person.wantTypes?.join(',')]);
  const updateGhostWant = async (next: SwayModelType[]) => {
    setGhostWant(next);
    if (next.length === 0) {
      setGhostWantNote('Elige al menos una opción.');
      return;
    }
    ghostWantAbortRef.current?.abort();
    const controller = new AbortController();
    ghostWantAbortRef.current = controller;
    setGhostWantBusy(true);
    setGhostWantNote('');
    onSelf({ ...person, wantTypes: next });
    try {
      const res = await swayApi.savePreferences(next, controller.signal);
      if (controller.signal.aborted) return;
      onSelf(res.profile);
      setGhostWantNote('Preferencias actualizadas en Explorar.');
    } catch (err) {
      if (controller.signal.aborted) return;
      setGhostWantNote(err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      if (!controller.signal.aborted) setGhostWantBusy(false);
    }
  };
  useEffect(() => {
    if (!mine) return;
    swayApi.following().then((data) => setFollowing(data.people)).catch(() => setFollowing([]));
    swayApi.purchases().then((data) => {
      setPurchases(data.purchases);
      setFanClubs(data.fanClubs || []);
    }).catch(() => {
      setPurchases([]);
      setFanClubs([]);
    });
  }, [mine, person.id, person.tokenBalance, section]);
  const level = parseUserLevel(person.userLevel);
  const run = async (action: 'block' | 'report' | 'level') => {
    if (busy) return;
    if (viewer?.userLevel === 'fantasma' && action !== 'level') {
      askGuestAccount();
      return;
    }
    setBusy(true);
    setNote('');
    try {
      if (action === 'block') {
        await swayApi.blockUser(person.id);
        onBack?.();
        return;
      }
      if (action === 'report') {
        await swayApi.reportUser(person.id);
        setNote('Denuncia enviada.');
        return;
      }
      const result = await swayApi.saveProfile(person.id, { membership: person.membershipActive ? 'revoke' : 'grant' });
      onSelf(result.profile);
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo completar.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="relative mx-auto w-full max-w-[40rem] px-5 pb-sway-nav pt-5 md:px-8 md:pt-8 phl:px-6 phl:pt-2">
      <div className="relative z-20 mb-4 flex min-h-[2.5rem] items-center justify-between gap-2">
        <div>
          {onBack && (
            <button type="button" onClick={onBack} className="text-sm text-[#C17A4A]">Volver</button>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {mine && (level === 'fantasma' ? (
            <span
              aria-label="0 tokens"
              className="inline-flex h-9 items-center gap-1 rounded-[0.6rem] border border-[#C17A4A]/40 bg-[#1c1816]/80 px-2.5 text-xs font-medium tabular-nums text-[#f3ebe3]"
            >
              <Coins className="h-3.5 w-3.5 text-[#C17A4A]" strokeWidth={1.8} />
              0t
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setWalletOpen(true)}
              aria-label="Tokens"
              className="inline-flex h-9 items-center gap-1 rounded-[0.6rem] border border-[#C17A4A]/40 bg-[#1c1816]/80 px-2.5 text-xs font-medium tabular-nums text-[#f3ebe3]"
            >
              <Coins className="h-3.5 w-3.5 text-[#C17A4A]" strokeWidth={1.8} />
              {person.tokenBalance ?? 0}t
            </button>
          ))}
          {mine && onSettings && (
            <button type="button" onClick={onSettings} aria-label="Configuración" className="flex h-10 w-10 items-center justify-center rounded-[0.6rem] border border-[#b0947a]/25 text-[#f3ebe3]/80">
              <Settings className="h-[1.05rem] w-[1.05rem]" strokeWidth={1.6} />
            </button>
          )}
          {onNotify && <NotifyBell unread={noticeUnread} onClick={onNotify} />}
        </div>
      </div>
      <div className="flex flex-col items-center text-center">
        {mine ? (
          <>
            <OwnProfilePhoto person={person} onSaved={onSelf} />
            <h1 className={`mt-3 font-sway text-[2rem] leading-tight ${nickToneClass(person.nickTone) || 'text-[#f3ebe3]'}`}>{person.alias}</h1>
            <MemberBadgeChip badge={person.memberBadge ?? (level === 'fantasma' ? 'fantasma' : 'registrado')} className="mt-2" />
          </>
        ) : (
          <div className="w-full rounded-[0.95rem] border border-[#b0947a]/20 bg-[#16120f]/92 px-5 py-6 text-center">
            <h1 className={`font-sway text-[2rem] leading-tight ${nickToneClass(person.nickTone) || 'text-[#f3ebe3]'}`}>{person.alias}</h1>
            {person.city && (
              <p className="mt-2 inline-flex items-center justify-center gap-1.5 text-[0.86rem] text-[#f3ebe3]/75">
                <MapPin className="h-3.5 w-3.5 text-[#C17A4A]" strokeWidth={1.8} aria-hidden />
                {person.city}
              </p>
            )}
            {memberSinceLabel(person.memberSince) && (
              <p className="mt-1.5 text-[0.78rem] text-[#f3ebe3]/60">
                {memberSinceLabel(person.memberSince)}
              </p>
            )}
            {person.membershipActive && (
              <div className="mt-3 flex justify-center">
                <span className="inline-flex items-center gap-1.5 rounded-[0.45rem] border border-[#C17A4A]/55 bg-[#C17A4A]/16 px-3 py-1 text-[0.76rem] font-medium text-[#f0c9a6]">
                  <Crown className="h-3.5 w-3.5 text-[#C17A4A]" strokeWidth={1.8} aria-hidden />
                  Usuario con membresía
                </span>
              </div>
            )}
          </div>
        )}
      </div>
      {mine ? (
        <div className="mt-6 space-y-2.5">
          <div className="rounded-[0.85rem] border border-[#b0947a]/18 bg-[#16120f]/90 px-4 py-3.5">
            <p className="text-[0.66rem] tracking-[0.14em] text-[#C17A4A]">TU PERFIL ES PRIVADO</p>
            <p className="mt-1.5 text-[0.8rem] leading-relaxed text-[#f3ebe3]/68">
              Las acompañantes solo ven tu nick, tu nivel y tu foto (si la subes). No hay bio, galería ni datos públicos.
            </p>
          </div>
          {level === 'fantasma' ? (
            <>
              <GhostRegisterCard />
              <div className="rounded-[0.85rem] border border-[#C17A4A]/28 bg-[#16120f]/90 px-4 py-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[0.66rem] uppercase tracking-[0.14em] text-[#C17A4A]">QUÉ QUIERO VER</p>
                  <span className="text-[0.68rem] text-[#f0c9a6]">{wantTypesSummary(ghostWant)}</span>
                </div>
                <p className="mt-1.5 text-[0.78rem] leading-relaxed text-[#f3ebe3]/68">
                  Elige lo que quieres ver en Explorar. Puedes cambiarlo cuando quieras.
                </p>
                <div className="mt-3">
                  <WantTypesPicker value={ghostWant} onChange={(next) => void updateGhostWant(next)} />
                </div>
                {ghostWantBusy && <p className="mt-2 text-[0.72rem] text-[#f3ebe3]/55">Guardando…</p>}
                {!ghostWantBusy && ghostWantNote && <p className="mt-2 text-[0.74rem] text-[#e0b08a]">{ghostWantNote}</p>}
              </div>
            </>
          ) : (
            <>
              <div className="rounded-[0.85rem] border border-[#b0947a]/18 bg-[#16120f]/90 px-4 py-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[0.66rem] tracking-[0.14em] text-[#C17A4A]">TUS TOKENS</p>
                    <p className="mt-1 font-sway text-[1.45rem] leading-none text-[#f3ebe3]">{person.tokenBalance ?? 0}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setHistoryOpen(true)}
                    className="rounded-[0.55rem] border border-[#C17A4A]/40 bg-[#C17A4A]/12 px-2.5 py-1.5 text-[0.72rem] font-medium text-[#f0c9a6]"
                  >
                    Historial de tokens
                  </button>
                </div>
                {(person.giftTokens ?? 0) > 0 && (
                  <p className="mt-1.5 text-[0.72rem] text-[#f0c9a6]">
                    Incluye {person.giftTokens} tokens de regalo (no transferibles · solo uso en la app).
                  </p>
                )}
                <p className="mt-1.5 text-[0.78rem] leading-relaxed text-[#f3ebe3]/68">
                  Recarga tokens para Club de fans, propinas y desbloquear contenido.
                </p>
              </div>
              <MembershipCard person={person} onSelf={onSelf} onBuyTokens={() => setWalletOpen(true)} />
              {!person.membershipActive && (
                <button type="button" onClick={() => setWalletOpen(true)} className={`sway-btn h-11 w-full text-sm ${RECHARGE_BTN_CLASS}`}>
                  {`Tokens: ${person.tokenBalance ?? 0} · Recargar tokens`}
                </button>
              )}
              <div className="rounded-[0.85rem] border border-[#b0947a]/18 bg-[#16120f]/90 px-4 py-3.5">
                <p className="text-[0.66rem] uppercase tracking-[0.14em] text-[#C17A4A]">Fans de</p>
                {fanClubs === null ? (
                  <p className="mt-1.5 text-[0.78rem] text-[#f3ebe3]/74">Cargando…</p>
                ) : fanClubs.length === 0 ? (
                  <p className="mt-1.5 text-[0.8rem] text-[#f3ebe3]/65">Aún no eres fan de ninguna acompañante.</p>
                ) : (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {fanClubs.map((fc) => (
                      <button
                        key={fc.id}
                        type="button"
                        onClick={() => onOpen?.(fc.id)}
                        className="inline-flex items-center gap-1.5 rounded-[0.45rem] border border-[#C17A4A]/45 bg-[#C17A4A]/14 px-2.5 py-1 text-[0.8rem] text-[#f0c9a6] transition-colors hover:border-[#C17A4A]"
                      >
                        <Face person={fc} size="h-5 w-5" />
                        <span>{fc.alias}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
          <div className="grid grid-cols-2 gap-2">
            {onWantPrefs && level !== 'fantasma' && (
              <button
                type="button"
                onClick={() => onWantPrefs()}
                className="flex h-auto min-h-11 flex-col items-start justify-center rounded-[0.8rem] border border-[#b0947a]/25 bg-[#16120f]/90 px-3 py-2 text-left"
              >
                <span className="text-[0.82rem] text-[#f3ebe3]/85">Qué quiero ver</span>
                <span className="mt-0.5 w-full truncate text-[0.68rem] text-[#C17A4A]">{wantTypesSummary(person.wantTypes)}</span>
              </button>
            )}
            {onSettings && (
              <button
                type="button"
                onClick={onSettings}
                className={`flex min-h-11 items-center justify-center gap-1.5 rounded-[0.8rem] border border-[#b0947a]/25 bg-[#16120f]/90 text-[0.82rem] text-[#f3ebe3]/85 ${onWantPrefs && level !== 'fantasma' ? '' : 'col-span-2'}`}
              >
                <Settings className="h-3.5 w-3.5" strokeWidth={1.6} />
                Ajustes
              </button>
            )}
          </div>
          <LanguageToggle variant="row" />
          <div className="flex gap-2 pt-2">
            {([
              ['siguiendo', `Siguiendo${following ? ` · ${following.length}` : ''}`],
              ['guardados', `Guardados · ${saved.length}`],
              ['compras', `Mis compras${purchases ? ` · ${purchases.length}` : ''}`],
            ] as const).map(([id, label]) => (
              <button key={id} type="button" onClick={() => setSection(id)} className={`sway-chip flex-1 px-1.5 ${section === id ? 'sway-chip-on' : ''}`}>
                {label}
              </button>
            ))}
          </div>
          {section === 'compras' && <MyPurchases purchases={purchases} fanClubs={fanClubs} onOpen={onOpen} />}
          {section === 'siguiendo' && (
            following === null ? (
              <p className="py-4 text-center text-[0.78rem] text-[#f3ebe3]/58">Cargando…</p>
            ) : following.length === 0 ? (
              <div className="rounded-[0.85rem] border border-[#b0947a]/18 bg-[#16120f]/90 px-4 py-4 text-center">
                <p className="text-[0.82rem] text-[#f3ebe3]/70">Todavía no sigues a nadie.</p>
                <p className="mt-1 text-[0.72rem] text-[#f3ebe3]/58">Toca «Seguir» en un post o en el perfil de una acompañante.</p>
              </div>
            ) : (
              <div className="overflow-hidden rounded-[0.85rem] border border-[#b0947a]/18 bg-[#16120f]/90">
                {following.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onOpen?.(item.id)}
                    className="flex w-full items-center gap-3 border-b border-[#b0947a]/12 px-3 py-2.5 text-left last:border-0"
                  >
                    <Face person={item} size="h-11 w-11" ringClass={item.featured ? 'sway-ring ring-2 ring-[#C17A4A]' : 'sway-ring'} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-sway text-[1.02rem] text-[#f3ebe3]">{item.alias}</span>
                      <span className="mt-0.5 block truncate text-[0.7rem] text-[#f3ebe3]/76">
                        {[item.modelType ? MODEL_TYPE_LABELS[item.modelType] : '', item.city].filter(Boolean).join(' · ')}
                      </span>
                    </span>
                    {item.featured ? (
                      <span className="shrink-0 text-[0.55rem] tracking-[0.1em] text-[#C17A4A]">DESTACADA</span>
                    ) : item.online ? (
                      <span className="inline-flex shrink-0 items-center gap-1 text-[0.55rem] tracking-[0.1em] text-[#9fe3b8]/90">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#3ddc84]" aria-hidden />
                        ACTIVA
                      </span>
                    ) : null}
                    <ChevronRight className="h-4 w-4 shrink-0 text-[#b0947a]/55" />
                  </button>
                ))}
              </div>
            )
          )}
          {section === 'guardados' && (
            saved.length === 0 ? (
              <div className="rounded-[0.85rem] border border-[#b0947a]/18 bg-[#16120f]/90 px-4 py-4 text-center">
                <p className="text-[0.82rem] text-[#f3ebe3]/70">No tienes posts guardados.</p>
                <p className="mt-1 text-[0.72rem] text-[#f3ebe3]/58">Toca «Guardar» en un post para tenerlo aquí.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {saved.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    onChange={(next) => onSavedChange?.(next)}
                    onOpen={() => onOpen?.(post.author.id)}
                    onOverlayChange={onOverlayChange}
                  />
                ))}
              </div>
            )
          )}
        </div>
      ) : (
        <div className="mt-6 space-y-2">
          {viewer?.profileKind === 'acompanante' && chatOpen && (
            <button type="button" onClick={onChat} className="flex h-12 w-full items-center justify-center gap-2 rounded-[0.8rem] bg-[#C17A4A] text-[0.95rem] font-medium text-[#16110d]">
              <MessageCircle className="h-4 w-4" strokeWidth={1.8} />
              Enviar mensaje
            </button>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" disabled={busy} onClick={() => void run('block')} className="h-11 rounded-[0.8rem] border border-[#b0947a]/25 text-sm text-[#f3ebe3]/80 disabled:opacity-50">Bloquear</button>
            <button type="button" disabled={busy} onClick={() => void run('report')} className="h-11 rounded-[0.8rem] border border-[#b0947a]/25 text-sm text-[#f3ebe3]/80 disabled:opacity-50">Denunciar</button>
          </div>
          {mode === 'super' && (
            <button type="button" disabled={busy} onClick={() => void run('level')} className="h-11 w-full rounded-[0.8rem] border border-[#C17A4A]/50 text-sm text-[#f0c9a6] disabled:opacity-50">
              Admin: {person.membershipActive ? 'quitar membresía Caballero' : 'dar membresía Caballero'}
            </button>
          )}
        </div>
      )}
      {note && <p className="mt-3 text-center text-[0.74rem] text-[#e0b08a]">{note}</p>}
      {walletOpen && (
        <TokenWalletModal
          onClose={() => setWalletOpen(false)}
          onUpdated={(w) => onSelf({ ...person, tokenBalance: w.balance, giftTokens: w.giftTokens })}
        />
      )}
      {historyOpen && <TokenHistoryModal onClose={() => setHistoryOpen(false)} />}
    </div>
  );
}

function ProfileView({
  id,
  mode,
  mine,
  viewer,
  onBack,
  onChat,
  onSelf,
  onViewer,
  onOpen,
  onCompose,
  onOverlayChange,
  onNotify,
  noticeUnread = 0,
  onSettings,
  onWantPrefs,
  onLogout,
  previewAsUser = false,
  initialData = null,
}: {
  id: number;
  mode: Mode;
  mine?: boolean;
  previewAsUser?: boolean;
  initialData?: { profile: SwayPerson; posts: SwayPost[]; liked: SwayPost[]; saved: SwayPost[]; chatOpen: boolean } | null;
  viewer: SwayPerson | null;
  onBack?: () => void;
  onChat: () => void;
  onSelf?: (person: SwayPerson) => void;
  onViewer?: (person: SwayPerson) => void;
  onOpen?: (id: number) => void;
  onCompose?: () => void;
  onOverlayChange?: (open: boolean) => void;
  onNotify?: () => void;
  noticeUnread?: number;
  onSettings?: () => void;
  onWantPrefs?: () => void;
  onLogout?: () => void;
}) {
  const [data, setData] = useState<{ profile: SwayPerson; posts: SwayPost[]; liked: SwayPost[]; saved: SwayPost[]; chatOpen: boolean } | null>(initialData);
  const [panel, setPanel] = useState<'posts' | 'galeria' | 'fans' | 'exclusivo' | 'eventos' | 'gusta' | 'guardados' | 'conexiones' | 'invitaciones'>('posts');
  const [editing, setEditing] = useState(false);
  const [blocked, setBlocked] = useState('');
  const [connectBusy, setConnectBusy] = useState(false);
  const [galleryAdd, setGalleryAdd] = useState(false);
  const [lightbox, setLightbox] = useState<GalleryTile | null>(null);
  const [mediaViewerOpen, setMediaViewerOpen] = useState(false);
  const [faceOpen, setFaceOpen] = useState(false);
  const [verifyInfoOpen, setVerifyInfoOpen] = useState(false);
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [knowOpen, setKnowOpen] = useState(false);
  const [knowBusy, setKnowBusy] = useState(false);
  const [actionNote, setActionNote] = useState('');
  const [focusPostId, setFocusPostId] = useState<number | null>(null);
  const [scrollSection, setScrollSection] = useState<'conexiones' | 'invitaciones' | null>(null);
  const [myEvents, setMyEvents] = useState<SwayEvent[]>([]);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [eventNote, setEventNote] = useState<{ id: number; text: string } | null>(null);
  const [eventBusyId, setEventBusyId] = useState<number | null>(null);
  const [editEvent, setEditEvent] = useState<SwayEvent | null>(null);
  const [createEventOpen, setCreateEventOpen] = useState(false);
  const [safetyOpen, setSafetyOpen] = useState(false);
  const [safetyNote, setSafetyNote] = useState('');
  const [safetyBusy, setSafetyBusy] = useState(false);
  const [profileMuted, setProfileMuted] = useState(false);
  const [walletOpen, setWalletOpen] = useState(false);
  const [welcomeTokensOpen, setWelcomeTokensOpen] = useState(false);
  const [welcomeCopRate, setWelcomeCopRate] = useState(DEFAULT_USD_COP_RATE);
  const [payoutBlockNote, setPayoutBlockNote] = useState('');
  const [creatorBanner, setCreatorBanner] = useState(false);
  const [boostOpen, setBoostOpen] = useState(false);
  const [fanModalOpen, setFanModalOpen] = useState(false);
  const [myFansOpen, setMyFansOpen] = useState(false);
  const [fanPriceEditing, setFanPriceEditing] = useState(false);
  const [exclusivePost, setExclusivePost] = useState<SwayPost | null>(null);
  const [fanPriceDraft, setFanPriceDraft] = useState('150');
  const [fanBioDraft, setFanBioDraft] = useState('');
  const [fanPriceBusy, setFanPriceBusy] = useState(false);
  const [fanToggleBusy, setFanToggleBusy] = useState(false);
  const [contentSaleBusy, setContentSaleBusy] = useState(false);
  const [tipsBusy, setTipsBusy] = useState(false);
  const [fanToggleNote, setFanToggleNote] = useState('');
  const [gearMenuOpen, setGearMenuOpen] = useState(false);
  const [creatorSheet, setCreatorSheet] = useState<'' | 'stats' | 'listing' | 'rate' | 'hours' | 'novia' | 'rasca' | 'lugar' | 'attrs' | 'whatsapp' | 'video'>('');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [payoutOpen, setPayoutOpen] = useState(false);
  const [tipOpen, setTipOpen] = useState(false);
  const [tipNotice, setTipNotice] = useState('');
  const [fanPriceNote, setFanPriceNote] = useState('');
  const conexionesRef = useRef<HTMLDivElement>(null);
  const invitacionesRef = useRef<HTMLDivElement>(null);
  const [userPreviewOpen, setUserPreviewOpen] = useState(false);
  const load = () => swayApi.profile(id, previewAsUser).then((next) => {
    setData(next);
    if (next.profile?.fanClubPrice) setFanPriceDraft(String(next.profile.fanClubPrice));
    if (next.viewer && !previewAsUser) onViewer?.(next.viewer);
  });
  useEffect(() => {
    setBlocked('');
    setPanel('posts');
    setEditing(false);
    setConnectBusy(false);
    setGalleryAdd(false);
    setLightbox(null);
    setMediaViewerOpen(false);
    setFaceOpen(false);
    setVerifyInfoOpen(false);
    setVerifyOpen(false);
    setKnowOpen(false);
    setKnowBusy(false);
    setActionNote('');
    setFocusPostId(null);
    setScrollSection(null);
    setMyEvents([]);
    setEventNote(null);
    setEditEvent(null);
    setCreateEventOpen(false);
    setSafetyOpen(false);
    setSafetyNote('');
    setSafetyBusy(false);
    setProfileMuted(false);
    setWalletOpen(false);
    setFanModalOpen(false);
    setMyFansOpen(false);
    setFanPriceEditing(false);
    setExclusivePost(null);
    onOverlayChange?.(false);
    load().catch((err) => {
      if (!initialData) {
        setData(null);
        setBlocked(err instanceof Error ? err.message : 'Completa tu perfil para seguir explorando.');
      }
    });
  }, [id, previewAsUser]);
  useEffect(() => {
    if (!mine || previewAsUser) return;
    try {
      if (sessionStorage.getItem('sway_rasca_onboard') === '1') {
        sessionStorage.removeItem('sway_rasca_onboard');
        setCreatorSheet('rasca');
      }
    } catch {
      /* ignore */
    }
  }, [mine, previewAsUser, id]);
  useEffect(() => {
    onOverlayChange?.(
      galleryAdd || lightbox != null || mediaViewerOpen || faceOpen || verifyInfoOpen || verifyOpen || knowOpen || editEvent != null || createEventOpen || safetyOpen || walletOpen || fanModalOpen || myFansOpen || exclusivePost != null || userPreviewOpen
    );
    return () => onOverlayChange?.(false);
  }, [galleryAdd, lightbox, mediaViewerOpen, faceOpen, verifyInfoOpen, verifyOpen, knowOpen, editEvent, createEventOpen, safetyOpen, walletOpen, fanModalOpen, myFansOpen, exclusivePost, userPreviewOpen, onOverlayChange]);
  useEffect(() => {
    if (panel !== 'posts' || focusPostId == null) return;
    const node = document.getElementById(`sway-post-${focusPostId}`);
    node?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [panel, focusPostId, data?.posts.length]);
  useEffect(() => {
    if (!scrollSection || panel !== scrollSection) return;
    const node = scrollSection === 'conexiones' ? conexionesRef.current : invitacionesRef.current;
    node?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setScrollSection(null);
  }, [panel, scrollSection]);
  const loadEvents = () => {
    setEventsLoading(true);
    swayApi
      .profileEvents(id)
      .then((next) => setMyEvents(next.events || []))
      .catch(() => setMyEvents([]))
      .finally(() => setEventsLoading(false));
  };
  useEffect(() => {
    if (panel !== 'eventos') return;
    loadEvents();
  }, [panel, id]);
  useEffect(() => {
    if (!mine || !data?.profile || data.profile.profileKind !== 'acompanante') return;
    const key = `sway_creator_welcome_${data.profile.id}`;
    if (localStorage.getItem(key) === '1') return;
    setCreatorBanner(true);
  }, [mine, data?.profile]);
  useEffect(() => {
    if (!mine || data?.profile?.profileKind !== 'acompanante') return;
    let cancelled = false;
    swayApi.wallet()
      .then((w) => {
        if (cancelled) return;
        if (w.usdCopRate) setWelcomeCopRate(w.usdCopRate);
        if (w.welcomeNotice) setWelcomeTokensOpen(true);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [mine, data?.profile?.id, data?.profile?.profileKind]);
  if (blocked) {
    return (
      <div className="mx-auto w-full max-w-[54rem] px-6 pb-sway-nav pt-10 md:px-10 phl:pt-4">
        {onBack && <button type="button" onClick={onBack} className="mb-6 text-sm text-[#C17A4A]">Volver</button>}
        <div className="sway-card rounded-[1.2rem] px-5 py-7 text-center">
          <p className="font-sway text-[1.7rem] text-[#f3ebe3]">Completa tu perfil</p>
          <p className="mt-3 text-sm leading-relaxed text-[#f3ebe3]/65">{blocked}</p>
        </div>
      </div>
    );
  }
  if (!data) return <p className="p-6 text-sm text-[#f3ebe3]/76">Cargando.</p>;
  const person = data.profile;
  const kind = typeLabel(person);
  const age = ageRange(person);
  const liked = data.liked || [];
  const savedPosts = data.saved || [];
  const connectionsPeople = mine ? (person.connectionsPeople || []) : [];
  const pendingInvitesPeople = mine ? (person.pendingInvitesPeople || []) : [];
  const status = person.connectionStatus || (person.connected ? 'connected' : 'none');
  const isModel = person.profileKind === 'acompanante';
  const saveSelf = (next: SwayPerson) => {
    setData({ ...data, profile: next });
    onSelf?.(next);
  };
  const limited = Boolean(!mine && !isModel && (person.limited || status !== 'connected'));
  const galleryTiles = galleryTilesFrom(person, data.posts);
  const shownGalleryTiles = panel === 'fans'
    ? galleryTiles.filter((tile) => tile.fans && !tile.exclusive)
    : panel === 'exclusivo'
      ? galleryTiles.filter((tile) => tile.exclusive)
      : galleryTiles;
  const ghostViewer = viewer?.userLevel === 'fantasma';
  const topBars = [...(person.bars || [])].sort((a, b) => b.value - a.value).slice(0, 2);
  const tabs = isModel
    ? (mine
      ? ([['posts', 'Posts'], ['galeria', 'Galería'], ['fans', 'Solo fans'], ['exclusivo', 'Exclusivo'], ['gusta', 'Me gusta'], ['guardados', 'Guardados'], ['conexiones', 'Conexiones']] as const)
      : ([['posts', 'Posts'], ['galeria', 'Galería'], ['fans', 'Solo fans'], ['exclusivo', 'Exclusivo']] as const))
    : (mine
      ? ([['posts', 'Posts'], ['galeria', 'Galería'], ['gusta', 'Me gusta'], ['guardados', 'Guardados'], ['conexiones', 'Conexiones']] as const)
      : ([['posts', 'Posts'], ['galeria', 'Galería']] as const));
  const connectLabel = status === 'connected' ? 'Conectados' : status === 'pending_out' ? 'Pendiente' : 'Conectar';
  const connectClass =
    status === 'connected'
      ? 'border-[#6a9e7a]/75 bg-[#1a2a1e]/55 text-[#a8d4b4]'
      : status === 'pending_out'
        ? 'border-[#C17A4A]/45 bg-[#2a221c]/50 text-[#e0b08a]'
        : 'sway-outline bg-transparent text-[#f3ebe3]';
  const onConnectTap = async () => {
    if (connectBusy || status === 'pending_in') return;
    setConnectBusy(true);
    setActionNote('');
    try {
      if (status === 'none') {
        const next = await swayApi.connect(person.id);
        if (!next.profile) throw new Error('No se pudo enviar la solicitud.');
        setData({
          ...data,
          profile: next.profile,
          posts: next.profile.connected ? data.posts : [],
          chatOpen: next.profile.connected ? true : data.chatOpen,
        });
        setActionNote(next.profile.connected ? 'Conectados.' : 'Solicitud enviada · Pendiente');
        await load();
      } else if (status === 'pending_out') {
        const next = await swayApi.disconnect(person.id);
        if (next.profile) {
          setData({ ...data, profile: next.profile, posts: [] });
          setActionNote('Solicitud cancelada.');
        }
        await load();
      } else if (status === 'connected') {
        const next = await swayApi.disconnect(person.id);
        if (next.profile) {
          setData({ ...data, profile: next.profile, posts: [], chatOpen: data.chatOpen });
          setActionNote('Conexión quitada.');
        }
        await load();
      }
    } catch (err) {
      setActionNote(err instanceof Error ? err.message : 'No se pudo conectar.');
    } finally {
      setConnectBusy(false);
    }
  };
  const onInviteRespond = async (action: 'accept' | 'reject') => {
    if (connectBusy) return;
    setConnectBusy(true);
    setActionNote('');
    try {
      const next = action === 'accept'
        ? await swayApi.acceptConnect(person.id)
        : await swayApi.rejectConnect(person.id);
      if (next.profile) {
        setData({
          ...data,
          profile: next.profile,
          posts: next.profile.connected ? data.posts : [],
          chatOpen: next.profile.connected ? true : data.chatOpen,
        });
        setActionNote(action === 'accept' ? 'Conectados. Ya puedes escribir.' : 'Solicitud rechazada.');
        if (next.profile.connected) await load();
      } else if (action === 'reject') {
        await load();
      }
    } catch (err) {
      setActionNote(err instanceof Error ? err.message : 'No se pudo responder.');
    } finally {
      setConnectBusy(false);
    }
  };
  const onMessageTap = () => {
    setActionNote('');
    if (data.chatOpen || status === 'connected') {
      onChat();
      return;
    }
    setActionNote('El chat se abre con ✅ Verificado (tuyo o suyo) o cuando estén conectados.');
  };
  const runSafety = async (action: 'mute' | 'block' | 'report') => {
    if (safetyBusy || mine) return;
    if (viewer?.userLevel === 'fantasma') {
      setSafetyOpen(false);
      askGuestAccount();
      return;
    }
    setSafetyBusy(true);
    setSafetyNote('');
    try {
      if (action === 'mute') {
        const next = !profileMuted;
        await swayApi.muteChat(person.id, next);
        setProfileMuted(next);
        setSafetyNote(next ? 'Silenciado.' : 'Silencio quitado.');
        return;
      }
      if (action === 'report') {
        await swayApi.reportUser(person.id);
        setSafetyNote('Denuncia enviada.');
        return;
      }
      await swayApi.blockUser(person.id);
      setSafetyOpen(false);
      setActionNote('Usuario bloqueado.');
      onBack?.();
    } catch (err) {
      setSafetyNote(err instanceof Error ? err.message : 'No se pudo completar.');
    } finally {
      setSafetyBusy(false);
    }
  };
  const applyPostChange = (next: SwayPost) => {
    const list = data.posts.map((item) => (item.id === next.id ? next : { ...item, pinned: next.pinned && item.id !== next.id ? false : item.pinned }));
    list.sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
    let saved = savedPosts.map((item) => (item.id === next.id ? next : item));
    if (!next.saved) saved = saved.filter((item) => item.id !== next.id);
    else if (!savedPosts.some((item) => item.id === next.id)) saved = [next, ...saved];
    setData({ ...data, posts: list, saved });
  };
  const applySavedChange = (next: SwayPost) => {
    const posts = data.posts.map((item) => (item.id === next.id ? next : item));
    let saved = savedPosts.map((item) => (item.id === next.id ? next : item));
    if (!next.saved) saved = saved.filter((item) => item.id !== next.id);
    else if (!savedPosts.some((item) => item.id === next.id)) saved = [next, ...saved];
    setData({ ...data, posts, saved });
  };
  const tone = typeKey(person);
  const hidePaid = person.profileKind === 'cliente';
  if (person.profileKind === 'cliente') {
    return (
      <ClientProfile
        person={person}
        mine={Boolean(mine)}
        mode={mode}
        viewer={viewer}
        onBack={onBack}
        onSelf={(next) => {
          setData({ ...data, profile: next });
          onSelf?.(next);
        }}
        onSettings={onSettings}
        onWantPrefs={onWantPrefs}
        onNotify={onNotify}
        noticeUnread={noticeUnread}
        onChat={onChat}
        chatOpen={data.chatOpen}
        onOpen={onOpen}
        saved={savedPosts}
        onSavedChange={applySavedChange}
        onOverlayChange={onOverlayChange}
      />
    );
  }
  return (
    <div className="relative mx-auto w-full max-w-[54rem] px-5 pb-sway-nav pt-5 md:px-10 md:pt-8 phl:px-6 phl:pt-2">
      {creatorBanner && mine && person.profileKind === 'acompanante' && (
        <WelcomeBanner
          kind={creatorBannerKind(person.modelType, person.profileType)}
          onClose={() => {
            localStorage.setItem(`sway_creator_welcome_${person.id}`, '1');
            setCreatorBanner(false);
          }}
        />
      )}
      <div className={`pointer-events-none absolute inset-0 sway-type-${tone}`} />
      <div className="sway-glow pointer-events-none absolute inset-x-0 top-0 h-48" />
      <div className="relative z-20 mb-3 flex min-h-[2.5rem] items-center justify-between gap-2">
        <div>
          {onBack && (
            <button type="button" onClick={onBack} className="text-sm text-[#C17A4A]">
              Volver
            </button>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {mine && !hidePaid && (
            <button
              type="button"
              onClick={() => setWalletOpen(true)}
              aria-label="Tokens y saldo"
              className="inline-flex h-9 items-center gap-1 rounded-full border border-[#C17A4A]/40 bg-[#1c1816]/80 px-2.5 text-xs font-medium tabular-nums text-[#f3ebe3]"
            >
              <Coins className="h-3.5 w-3.5 text-[#C17A4A]" strokeWidth={1.8} />
              {person.tokenBalance ?? 0}t
            </button>
          )}
          {mine && onSettings && (
            <button
              type="button"
              onClick={() => setGearMenuOpen(true)}
              aria-label="Configuración"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#b0947a]/28 text-[#f3ebe3]/80"
            >
              <Settings className="h-[1.05rem] w-[1.05rem]" strokeWidth={1.6} />
            </button>
          )}
          {!mine && (
            <button
              type="button"
              onClick={() => {
                setSafetyNote('');
                setSafetyOpen(true);
              }}
              aria-label="Más opciones"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#b0947a]/28 text-[#f3ebe3]/70"
            >
              <MoreHorizontal className="h-[1.05rem] w-[1.05rem]" strokeWidth={1.6} />
            </button>
          )}
          {onNotify && <NotifyBell unread={noticeUnread} onClick={onNotify} />}
        </div>
      </div>
      <div className="relative flex items-center gap-4">
        {mine ? (
          <OwnProfilePhoto
            person={person}
            onSaved={(next) => {
              setData({ ...data, profile: next });
              onSelf?.(next);
            }}
          />
        ) : (
          <Face person={person} size="h-[6.75rem] w-[6.75rem] md:h-[8.5rem] md:w-[8.5rem] phl:h-[5.5rem] phl:w-[5.5rem]" onOpen={() => setFaceOpen(true)} />
        )}
        <div className="min-w-0 flex-1">
          {!isModel && (
            <p className={`text-[0.8rem] tracking-[0.04em] ${kind.startsWith('Pareja') ? 'text-[#C17A4A]/90' : 'text-[#f3ebe3]/58'}`}>{kind}</p>
          )}
          <h1
            className={`sway-name truncate font-sway text-[2rem] leading-[1.12] tracking-[0.01em] text-[#f3ebe3] md:text-[2.75rem] phl:text-[2.05rem] ${isModel ? '' : 'mt-1'}`}
            title={person.alias}
          >
            {person.alias}
          </h1>
          {isModel ? (
            <p className="mt-1.5 flex min-w-0 flex-wrap items-center gap-x-1.5 text-[0.9rem] tracking-[0.02em] text-[#f3ebe3]/70">
              <span className="text-[#C17A4A]">{MODEL_TYPE_LABELS[parseModelType(person.modelType, person.profileType)]}</span>
              <span className="text-[#f3ebe3]/38">·</span>
              <span>{placeOnProfile(person)}</span>
              <span className="text-[#f3ebe3]/38">·</span>
              <span className="tabular-nums">{age}</span>
            </p>
          ) : (
            <p className="mt-1.5 text-[0.9rem] tracking-[0.02em] text-[#f3ebe3]/62">{person.city} · {age}</p>
          )}
          <Checks person={person} creator={isModel} />
          {isModel && (person.online || person.available || mine) && (
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {person.online && (
                <span className="inline-flex h-7 items-center gap-1.5 rounded-[0.45rem] border border-[#3ddc84]/35 bg-[#3ddc84]/10 px-2 text-[0.7rem] text-[#9fe3b8]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#3ddc84]" aria-hidden />
                  En línea
                </span>
              )}
              {mine ? (
                <HeaderAvailableSwitch
                  person={person}
                  onSaved={(next) => {
                    setData({ ...data, profile: next });
                    onSelf?.(next);
                  }}
                />
              ) : (
                person.available && (
                  <span className="inline-flex h-7 items-center gap-1.5 rounded-[0.45rem] border border-[#C17A4A]/45 bg-[#C17A4A]/12 px-2 text-[0.7rem] text-[#f0c9a6]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#f0c9a6]" aria-hidden />
                    Disponible
                  </span>
                )
              )}
            </div>
          )}
        </div>
      </div>

      {isModel && !mine && (
        <FollowButton
          person={person}
          ghost={viewer?.userLevel === 'fantasma'}
          onFollowChange={(followedByMe, followerCount) => setData({ ...data, profile: { ...person, followedByMe, followerCount } })}
        />
      )}

      {isModel && mine && !previewAsUser && (
        <div className="relative z-10 mt-3 space-y-2">
          <BoostActionButton person={person} onClick={() => setBoostOpen(true)} />
          <button
            type="button"
            onClick={() => setUserPreviewOpen(true)}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-[0.7rem] border border-[#C17A4A]/50 bg-[#C17A4A]/14 text-[0.84rem] font-medium text-[#f0c9a6] transition-colors hover:border-[#C17A4A] hover:bg-[#C17A4A]/22"
          >
            <Eye className="h-4 w-4 shrink-0 text-[#C17A4A]" strokeWidth={1.9} aria-hidden />
            Ver cómo me ven los usuarios
          </button>
        </div>
      )}
      {isModel && mine && (
        <div className="relative z-10 mt-4">
          <BioLine bio={person.bio} onSaved={(next) => { setData({ ...data, profile: next }); onSelf?.(next); }} />
        </div>
      )}
      {isModel && !mine && person.bio && (
        <p className="relative z-10 mt-4 whitespace-pre-line text-[0.92rem] leading-relaxed text-[#f3ebe3]/78">{person.bio}</p>
      )}

      {isModel && <IntroVideoBlock person={person} onEdit={mine ? () => setCreatorSheet('video') : undefined} />}

      {isModel && (
        <ModelPublicPanel
          person={person}
          onEdit={mine ? () => setCreatorSheet('listing') : undefined}
          onEditAttributes={mine ? () => setCreatorSheet('attrs') : undefined}
          onEditRate={mine ? () => setCreatorSheet('rate') : undefined}
          onEditHours={mine ? () => setCreatorSheet('hours') : undefined}
        />
      )}

      {isModel && person.noviaPorUnDia && (
        <NoviaOfferButton
          person={person}
          viewer={viewer}
          mine={Boolean(mine)}
          chatOpen={data.chatOpen}
          onChat={onChat}
        />
      )}

      {isModel && person.rascaApproved && (
        <RascaOfferButton
          person={person}
          viewer={viewer}
          mine={Boolean(mine)}
          chatOpen={data.chatOpen}
          onChat={onChat}
          ContactActions={ContactActions}
        />
      )}

      {isModel && !mine && (
        <ContactActions
          person={person}
          viewer={viewer}
          chatOpen={data.chatOpen}
          onChat={onChat}
        />
      )}

      {isModel && mine && !person.whatsappVerified && (
        <button
          type="button"
          onClick={() => setCreatorSheet('whatsapp')}
          className="relative z-10 mt-4 flex w-full items-center justify-between gap-3 rounded-[0.8rem] border border-dashed border-[#C17A4A]/40 px-3.5 py-2.5 text-left"
        >
          <span className="text-[0.8rem] text-[#f3ebe3]/70">{person.whatsappAwaitingReview ? 'Tu WhatsApp está en revisión. El botón se activa cuando Super Admin lo apruebe.' : 'Verifica tu WhatsApp para activar el botón en tu perfil.'}</span>
          <span className="shrink-0 text-[0.74rem] text-[#C17A4A]">{person.whatsappAwaitingReview ? 'Ver estado' : 'Configurar'}</span>
        </button>
      )}

      {mine && isModel && !hidePaid && (
        <div className="mt-3 space-y-2.5">
          {(() => {
            const earnedTokens = person.earnedTokens ?? 0;
            const earnedUsd = person.earnedUsd ?? Number((earnedTokens * CREATOR_USD_PER_TOKEN).toFixed(2));
            const cutoff = getCurrentCutoffWindow(new Date(), earnedTokens);
            const reason = cutoff.canRequestPayout
              ? ''
              : !cutoff.meetsMinimum && !cutoff.isCutoffToday
                ? `Te faltan $${cutoff.missingUsd.toFixed(2)} USD (${cutoff.missingTokens.toLocaleString('es-CO')} tokens) para llegar a $${MIN_WITHDRAWAL_USD} USD. Próximo corte: ${cutoff.nextCutoff.label}.`
                : !cutoff.meetsMinimum
                  ? `Hoy es fecha de corte, pero te faltan $${cutoff.missingUsd.toFixed(2)} USD (${cutoff.missingTokens.toLocaleString('es-CO')} tokens) para llegar al mínimo de $${MIN_WITHDRAWAL_USD} USD.`
                  : `Ya alcanzas el mínimo de $${MIN_WITHDRAWAL_USD} USD. Podrás solicitar tu pago el ${cutoff.nextCutoff.label}.`;
            return (
              <div className="sway-card relative rounded-[1.05rem] px-3.5 py-3">
                <div className="flex items-center justify-between gap-2.5">
                  <div className="min-w-0">
                    <p className="inline-flex items-center gap-1.5 text-[0.68rem] font-medium uppercase tracking-[0.12em] text-[#C17A4A]">
                      <Coins className="h-3.5 w-3.5" strokeWidth={1.7} />
                      Mis ingresos
                    </p>
                    <p className="mt-0.5 font-sway text-[1.3rem] leading-none text-[#f3ebe3]">
                      ${earnedUsd.toFixed(2)} USD
                      <span className="ml-2 text-xs font-sans text-[#f3ebe3]/65">
                        · {earnedTokens.toLocaleString('es-CO')} tokens
                      </span>
                    </p>
                    <p className="mt-1 text-[0.72rem] text-[#f3ebe3]/78">
                      Tokens disponibles: {(person.tokenBalance ?? 0).toLocaleString('es-CO')}
                    </p>
                    <p className="text-[0.72rem] text-[#f3ebe3]/78">
                      Equivalente aproximado: ${tokenApproxUsd(person.tokenBalance ?? 0).toFixed(2)} USD
                      {' · '}≈ ${formatCopFromUsd(tokenApproxUsd(person.tokenBalance ?? 0), welcomeCopRate)} COP
                    </p>
                    <p className="text-[0.66rem] text-[#f3ebe3]/55">
                      Tasa: 1 USD ≈ {welcomeCopRate.toLocaleString('es-CO')} COP · ${USER_USD_PER_TOKEN.toFixed(2)} USD por token
                    </p>
                    <p className="mt-1 text-[0.68rem] text-[#f3ebe3]/76">
                      Próximos cortes: {cutoff.nextCutoffs.map((c) => c.label).join(' y ')}
                      {cutoff.isCutoffToday ? ' · Hoy es corte' : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setWalletOpen(true)}
                    className={`shrink-0 rounded-xl px-2.5 py-1.5 text-[0.72rem] font-medium transition-colors ${RECHARGE_BTN_CLASS}`}
                  >
                    {person.tokenBalance ?? 0}t · Recargar
                  </button>
                </div>

                <div className="mt-2.5 space-y-0.5 rounded-[0.75rem] border border-[#b0947a]/15 bg-[#120f0d]/70 px-3 py-2 text-[0.7rem] leading-snug text-[#f3ebe3]/72">
                  {PAYOUT_CUTOFF_MESSAGE_LINES.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>

                <div className="mt-2.5 flex gap-2">
                  <button
                    type="button"
                    disabled={person.verifiedApp ? !cutoff.canRequestPayout : false}
                    onClick={() => {
                      if (!person.verifiedApp) {
                        setPayoutBlockNote('Debes verificar tu cuenta para poder retirar dinero');
                        return;
                      }
                      setPayoutBlockNote('');
                      setPayoutOpen(true);
                    }}
                    className="flex-1 rounded-lg bg-[#C17A4A] px-2.5 py-2 text-[0.74rem] font-medium text-[#16110d] disabled:bg-[#241c18] disabled:text-[#f3ebe3]/74 disabled:border disabled:border-[#C17A4A]/25"
                  >
                    Solicitar pago
                  </button>
                  <button
                    type="button"
                    onClick={() => setPayoutOpen(true)}
                    className="flex-1 rounded-lg border border-[#C17A4A]/40 bg-[#C17A4A]/12 px-2.5 py-2 text-[0.74rem] font-medium text-[#f0c9a6]"
                  >
                    Detalle e historial
                  </button>
                </div>
                {payoutBlockNote && (
                  <p className="mt-1.5 text-[0.72rem] leading-snug text-[#e8a0a0]">{payoutBlockNote}</p>
                )}
                {!cutoff.canRequestPayout && reason && (
                  <p className="mt-1.5 text-[0.68rem] leading-snug text-[#f3ebe3]/58">{reason}</p>
                )}

                <div className="mt-2 border-t border-[#b0947a]/15 pt-2">
                  <button
                    type="button"
                    onClick={() => setHistoryOpen(true)}
                    className="w-full rounded-lg border border-[#b0947a]/22 bg-[#16120f]/75 px-2.5 py-1.5 text-[0.72rem] font-medium text-[#f3ebe3]/80"
                  >
                    Historial de tokens
                  </button>
                </div>
              </div>
            );
          })()}

          <div className="sway-card relative rounded-[1.05rem] px-3.5 py-2.5">
            <div className="flex items-center justify-between gap-2.5">
              <div className="min-w-0">
                <p className="inline-flex items-center gap-1.5 text-sm font-medium text-[#f3ebe3]">
                  <Crown className="h-3.5 w-3.5 shrink-0 text-[#C17A4A]" strokeWidth={1.8} />
                  Club de fans
                  <span className="text-xs font-normal text-[#f3ebe3]/65">
                    {person.fanClubEnabled !== false
                      ? `· ${person.fanClubPrice || 150}t / 30d`
                      : '· Desactivado'}
                  </span>
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {person.fanClubEnabled !== false && (
                  <button
                    type="button"
                    onClick={() => {
                      setFanPriceDraft(String(person.fanClubPrice || 150));
                      setFanBioDraft(person.fanClubBio || '');
                      setFanPriceNote('');
                      setFanPriceEditing((v) => !v);
                    }}
                    className="rounded-lg border border-[#C17A4A]/45 bg-[#241c18]/70 px-2.5 py-1 text-[0.72rem] font-medium text-[#f3ebe3]"
                  >
                    {fanPriceEditing ? 'Cerrar' : 'Editar'}
                  </button>
                )}
                <button
                  type="button"
                  role="switch"
                  aria-checked={person.fanClubEnabled !== false}
                  aria-label="Activar o desactivar Club de fans"
                  disabled={fanToggleBusy}
                  onClick={async () => {
                    const next = person.fanClubEnabled === false;
                    setFanToggleBusy(true);
                    try {
                      const res = await swayApi.updateFanClub(next);
                      setData({ ...data, profile: res.profile });
                      onSelf?.(res.profile);
                      if (!next) {
                        setFanPriceEditing(false);
                        setFanToggleNote('Los fans actuales mantendrán el acceso hasta que termine su membresía.');
                      } else {
                        setFanToggleNote('');
                      }
                    } catch {
                      // ignore
                    } finally {
                      setFanToggleBusy(false);
                    }
                  }}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors disabled:opacity-50 ${
                    person.fanClubEnabled !== false
                      ? 'border-[#C17A4A]/70 bg-[#C17A4A]'
                      : 'border-[#b0947a]/35 bg-[#16120f]'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                      person.fanClubEnabled !== false ? 'translate-x-5' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>

            {(fanToggleNote || person.fanClubEnabled === false) && (
              <p className="mt-2 text-[0.72rem] leading-snug text-[#c4a48a]/80">
                {fanToggleNote || 'Los fans actuales mantendrán el acceso hasta que termine su membresía.'}
              </p>
            )}

            {person.fanClubEnabled !== false && fanPriceEditing && (
              <div className="mt-3 rounded-[0.9rem] border border-[#C17A4A]/30 bg-[#16120f]/85 px-3.5 py-3">
                <p className="text-xs text-[#f3ebe3]/78">Define un precio entre 50 y 500 tokens por 30 días:</p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  {[100, 150, 200, 300].map((preset) => {
                    const active = Number(fanPriceDraft) === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          setFanPriceDraft(String(preset));
                          setFanPriceNote('');
                        }}
                        className={`rounded-lg border px-3 py-1.5 text-xs transition-colors ${
                          active
                            ? 'border-[#C17A4A] bg-[#C17A4A]/25 text-[#f3ebe3]'
                            : 'border-[#b0947a]/25 bg-black/25 text-[#f3ebe3]/70'
                        }`}
                      >
                        {preset}t
                      </button>
                    );
                  })}
                </div>
                <div className="mt-3">
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-xs font-medium text-[#e0b08a]">
                      Descripción de tu Club de fans
                    </label>
                    <span className="text-[0.68rem] tabular-nums text-[#f3ebe3]/74">{fanBioDraft.length}/140</span>
                  </div>
                  <textarea
                    rows={2}
                    maxLength={140}
                    value={fanBioDraft}
                    onChange={(e) => setFanBioDraft(e.target.value.slice(0, 140))}
                    placeholder="Explica qué hace especial tu Club de fans"
                    className="mt-1.5 w-full resize-none rounded-xl border border-[#C17A4A]/45 bg-[#100e0c] px-3 py-2 text-xs leading-relaxed text-[#f3ebe3] outline-none placeholder:text-[#f3ebe3]/38 focus:border-[#C17A4A]"
                  />
                </div>
                <div className="mt-3 flex items-end justify-between gap-2.5">
                  <div className="min-w-0 flex-1">
                    <label className="mb-1.5 block text-xs font-medium text-[#e0b08a]">
                      Personalizado
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        inputMode="numeric"
                        min={50}
                        max={500}
                        value={fanPriceDraft}
                        onChange={(e) => {
                          setFanPriceDraft(e.target.value);
                          setFanPriceNote('');
                        }}
                        placeholder="Ej. 180"
                        aria-label="Precio personalizado en tokens"
                        className="h-10 w-28 rounded-xl border border-[#C17A4A]/55 bg-[#100e0c] px-3 text-center text-base font-medium text-[#f3ebe3] outline-none focus:border-[#C17A4A]"
                      />
                      <span className="text-xs text-[#f3ebe3]/68">tokens</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={fanPriceBusy}
                    onClick={async () => {
                      const val = Math.round(Number(fanPriceDraft));
                      if (!Number.isFinite(val) || val < 50 || val > 500) {
                        setFanPriceNote('Usa entre 50 y 500 tokens.');
                        return;
                      }
                      setFanPriceBusy(true);
                      setFanPriceNote('');
                      try {
                        const res = await swayApi.updateFanPrice(val, fanBioDraft.trim());
                        setData({ ...data, profile: res.profile });
                        onSelf?.(res.profile);
                        setFanPriceNote(`Guardado: ${res.fanClubPrice} tokens / 30 días.`);
                        setFanPriceEditing(false);
                      } catch (err) {
                        setFanPriceNote(err instanceof Error ? err.message : 'No se pudo guardar.');
                      } finally {
                        setFanPriceBusy(false);
                      }
                    }}
                    className="h-10 shrink-0 rounded-xl bg-[#C17A4A] px-4 text-xs font-medium text-white disabled:opacity-45"
                  >
                    {fanPriceBusy ? '…' : 'Guardar'}
                  </button>
                </div>
                {fanPriceNote && <p className="mt-2 text-xs text-[#a8d4b4]">{fanPriceNote}</p>}
              </div>
            )}

            <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#b0947a]/18 pt-3">
              <div className="min-w-0">
                <p className="inline-flex items-center gap-1.5 text-sm font-medium text-[#f3ebe3]">
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#C17A4A]" strokeWidth={1.8} />
                  Venta de contenido
                  <span className="text-xs font-normal text-[#f3ebe3]/65">
                    {person.contentSaleEnabled ? '· Activa' : '· Desactivada'}
                  </span>
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(person.contentSaleEnabled)}
                aria-label="Activar o desactivar venta de contenido"
                disabled={contentSaleBusy}
                onClick={async () => {
                  const next = !person.contentSaleEnabled;
                  setContentSaleBusy(true);
                  try {
                    const res = await swayApi.updateContentSale(next);
                    setData({ ...data, profile: res.profile });
                    onSelf?.(res.profile);
                  } catch {
                    // ignore
                  } finally {
                    setContentSaleBusy(false);
                  }
                }}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors disabled:opacity-50 ${
                  person.contentSaleEnabled
                    ? 'border-[#C17A4A]/70 bg-[#C17A4A]'
                    : 'border-[#b0947a]/35 bg-[#16120f]'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                    person.contentSaleEnabled ? 'translate-x-5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#b0947a]/18 pt-3">
              <div className="min-w-0">
                <p className="inline-flex items-center gap-1.5 text-sm font-medium text-[#f3ebe3]">
                  <Gift className="h-3.5 w-3.5 shrink-0 text-[#C17A4A]" strokeWidth={1.8} />
                  Propinas
                  <span className="text-xs font-normal text-[#f3ebe3]/65">
                    {person.tipsEnabled !== false ? '· Activas' : '· Desactivadas'}
                  </span>
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={person.tipsEnabled !== false}
                aria-label="Activar o desactivar propinas"
                disabled={tipsBusy}
                onClick={async () => {
                  const next = person.tipsEnabled === false;
                  setTipsBusy(true);
                  try {
                    const res = await swayApi.updateTips(next);
                    setData({ ...data, profile: res.profile });
                    onSelf?.(res.profile);
                  } catch {
                    // ignore
                  } finally {
                    setTipsBusy(false);
                  }
                }}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors disabled:opacity-50 ${
                  person.tipsEnabled !== false
                    ? 'border-[#C17A4A]/70 bg-[#C17A4A]'
                    : 'border-[#b0947a]/35 bg-[#16120f]'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                    person.tipsEnabled !== false ? 'translate-x-5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>
      )}

      {!mine && !hidePaid && (
        <div className="relative z-10 mt-3.5 space-y-2">
          {person.isFan ? (
            <div className="flex items-center justify-between gap-2 rounded-[0.95rem] border border-[#C17A4A]/40 bg-[#241c18]/70 px-3.5 py-2.5">
              <div className="min-w-0">
                <p className="inline-flex items-center gap-1.5 text-[0.82rem] font-medium text-[#e0b08a]">
                  <Crown className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
                  Fan activo · Solo Fans desbloqueado
                </p>
                {person.fanExpiresAt && (
                  <p className="mt-0.5 text-[0.7rem] text-[#f3ebe3]/55">
                    Vence {new Date(person.fanExpiresAt).toLocaleDateString('es-CO', { day: '2-digit', month: 'short' })}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {person.fanClubEnabled !== false && (
                  <button
                    type="button"
                    onClick={() => { if (viewer?.userLevel === 'fantasma') askGuestAccount('paid'); else setFanModalOpen(true); }}
                    className="rounded-lg border border-[#C17A4A]/45 px-2.5 py-1 text-[0.74rem] text-[#f3ebe3]/85"
                  >
                    Renovar
                  </button>
                )}
                {person.tipsEnabled !== false && (
                  <button
                    type="button"
                    onClick={() => {
                      if (viewer?.userLevel === 'fantasma') {
                        askGuestAccount('paid');
                        return;
                      }
                      setTipNotice('');
                      setTipOpen(true);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#C17A4A]/40 bg-[#141210]/80 px-2.5 py-1 text-[0.74rem] text-[#f0d2bc]"
                  >
                    <Coins className="h-3 w-3 text-[#C17A4A]" strokeWidth={1.8} />
                    Enviar propina
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              {person.fanClubEnabled !== false && (
                <button
                  type="button"
                  onClick={() => { if (viewer?.userLevel === 'fantasma') askGuestAccount('paid'); else setFanModalOpen(true); }}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-[#C17A4A] px-4 text-[0.82rem] font-medium tracking-[0.01em] text-white shadow-[0_6px_16px_rgba(193,122,74,0.28)]"
                >
                  <Crown className="h-3.5 w-3.5" strokeWidth={1.8} />
                  Club de fans · {memberPrice(person.fanClubPrice || 150, Boolean(viewer?.membershipActive))}t / 30d
                </button>
              )}
              {person.tipsEnabled !== false && (
                <button
                  type="button"
                  onClick={() => {
                    if (viewer?.userLevel === 'fantasma') {
                      askGuestAccount('paid');
                      return;
                    }
                    setTipNotice('');
                    setTipOpen(true);
                  }}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#C17A4A]/42 bg-[#1c1816]/75 px-3.5 text-[0.8rem] font-medium text-[#f0d2bc]"
                >
                  <Coins className="h-3.5 w-3.5 text-[#C17A4A]" strokeWidth={1.8} />
                  Enviar propina
                </button>
              )}
            </div>
          )}
          {person.fanClubEnabled !== false && person.fanClubBio && (
            <p className="text-xs leading-relaxed text-[#f3ebe3]/68">{person.fanClubBio}</p>
          )}
          {tipNotice && <p className="text-xs text-[#a8d4b4]">{tipNotice}</p>}
        </div>
      )}

      {!mine && !isModel && status === 'pending_in' && (
        <div className="relative z-10 mt-4 space-y-2.5">
          <p className="text-center text-[0.78rem] tracking-[0.04em] text-[#c4a48a]/85">Quiere conectar contigo</p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={connectBusy}
              onClick={() => void onInviteRespond('accept')}
              className="h-12 rounded-2xl border border-[#6a9e7a]/75 bg-[#1a2a1e]/55 text-[0.92rem] tracking-[0.04em] text-[#a8d4b4] disabled:opacity-50"
            >
              {connectBusy ? '…' : 'Aceptar'}
            </button>
            <button
              type="button"
              disabled={connectBusy}
              onClick={() => void onInviteRespond('reject')}
              className="sway-outline h-12 rounded-2xl text-[0.92rem] tracking-[0.04em] text-[#f3ebe3] disabled:opacity-50"
            >
              {connectBusy ? '…' : 'Rechazar'}
            </button>
          </div>
          <button
            type="button"
            onClick={onMessageTap}
            className={`sway-outline flex h-11 w-full items-center justify-center gap-2 rounded-2xl ${!data.chatOpen && status !== 'connected' ? 'opacity-70' : ''}`}
          >
            <Pencil className="h-4 w-4" />
            Mensaje
          </button>
        </div>
      )}
      {!mine && !isModel && status !== 'pending_in' && (
        <div className="relative z-10 mt-4 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onMessageTap}
            className={`sway-outline flex h-12 items-center justify-center gap-2 rounded-2xl ${!data.chatOpen && status !== 'connected' ? 'opacity-70' : ''}`}
          >
            <Pencil className="h-4 w-4" />
            Mensaje
          </button>
          <button
            type="button"
            disabled={connectBusy}
            onClick={() => void onConnectTap()}
            className={`h-12 rounded-2xl border ${connectClass} disabled:opacity-50`}
          >
            {connectBusy ? '…' : connectLabel}
          </button>
        </div>
      )}
      {!mine && actionNote && (
        <p className={`relative z-10 mt-2 text-center text-[0.72rem] ${/enviada|Conectados|Pendiente/i.test(actionNote) ? 'text-[#a8d4b4]' : 'text-[#e0b08a]'}`}>
          {actionNote}
        </p>
      )}

      {mine && isModel && (
        <div className="sway-card relative mt-4 rounded-[1.05rem] px-4 py-3.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[0.68rem] tracking-[0.12em] text-[#C17A4A]/75">VERIFICACIÓN</p>
            <span
              className={`inline-flex rounded-[0.35rem] border px-2 py-0.5 text-[0.68rem] font-medium ${
                person.verifiedApp || person.verificationStatus === 'approved'
                  ? 'border-[#7ec99b]/45 bg-[#7ec99b]/12 text-[#9fe3b8]'
                  : person.verificationStatus === 'pending'
                    ? 'border-[#C17A4A]/50 bg-[#C17A4A]/15 text-[#f6dcc4]'
                    : person.verificationStatus === 'rejected'
                      ? 'border-[#e08b78]/50 bg-[#e08b78]/12 text-[#f2a898]'
                      : 'border-[#b0947a]/30 bg-[#16120f] text-[#f3ebe3]/65'
              }`}
            >
              {verificationStateLabel(person)}
            </span>
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-[#f3ebe3]/72">
            {person.verifiedApp || person.verificationStatus === 'approved'
              ? 'Tu identidad está verificada. El distintivo se muestra en tu perfil y en Explorar.'
              : person.verificationStatus === 'pending'
                ? 'Tu selfie y tu cédula están en revisión. Solo Scortsway las ve y nunca se publican.'
                : person.verificationStatus === 'rejected'
                  ? 'Tu última solicitud no fue aprobada. Corrige el detalle indicado abajo y envía nuevas fotos.'
                  : 'Solicita la verificación con una selfie y una foto de tu cédula. Los documentos son privados y nunca se publican.'}
          </p>
          {(person.verificationSubmittedAt || person.verificationReviewedAt) && (
            <p className="mt-1.5 text-[0.68rem] text-[#f3ebe3]/74">
              {person.verificationSubmittedAt ? `Enviada: ${formatVerifyDate(person.verificationSubmittedAt)}` : ''}
              {person.verificationSubmittedAt && person.verificationReviewedAt ? ' · ' : ''}
              {person.verificationReviewedAt ? `Revisada: ${formatVerifyDate(person.verificationReviewedAt)}` : ''}
            </p>
          )}
          {person.verificationStatus === 'rejected' && person.verificationReviewNote && (
            <div className="mt-2.5 rounded-[0.65rem] border border-[#e08b78]/40 bg-[#2b1714]/80 px-3 py-2">
              <p className="text-[0.64rem] uppercase tracking-[0.12em] text-[#f2a898]">Motivo del rechazo</p>
              <p className="mt-0.5 text-[0.76rem] leading-snug text-[#f5d5ce]">{person.verificationReviewNote}</p>
            </div>
          )}
          {!person.verifiedApp && person.verificationStatus !== 'pending' && (
            <button
              type="button"
              onClick={() => setVerifyInfoOpen(true)}
              className="sway-outline mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-2xl text-sm tracking-[0.04em]"
            >
              <BadgeCheck className="h-3.5 w-3.5" strokeWidth={1.4} />
              {person.verificationStatus === 'rejected' ? 'Solicitar verificación de nuevo' : 'Solicitar verificación'}
            </button>
          )}
        </div>
      )}
      {mine && person.verifiedApp && person.verificationNote && (
        <p className="relative mt-3 text-[0.72rem] leading-relaxed text-[#C17A4A]/65">{person.verificationNote}</p>
      )}
      {!mine && (
        <div className="relative z-10 mt-3.5 space-y-2">
          {(person.communityCount || 0) > 0 && (
            <p className="inline-flex items-center gap-1.5 text-[0.72rem] leading-relaxed text-[#e6c4a8]/85">
              <Users className="h-3.5 w-3.5" strokeWidth={1.5} />
              Verificada por la comunidad
            </p>
          )}
          {person.iKnowThem ? (
            <button
              type="button"
              disabled={knowBusy}
              onClick={() => {
                setKnowBusy(true);
                void swayApi.unknowPerson(person.id)
                  .then((next) => setData({ ...data, profile: next.profile }))
                  .finally(() => setKnowBusy(false));
              }}
              className="text-[0.72rem] tracking-[0.04em] text-[#f3ebe3]/74 underline-offset-2 hover:underline"
            >
              Quitar mi afirmación de comunidad
            </button>
          ) : viewer?.membershipActive ? (
            <button
              type="button"
              onClick={() => setKnowOpen(true)}
              className="sway-outline flex h-10 w-full items-center justify-center gap-2 rounded-2xl text-[0.82rem] tracking-[0.04em]"
            >
              <Users className="h-3.5 w-3.5" strokeWidth={1.4} />
              La conozco en persona
            </button>
          ) : (
            <p className="text-center text-[0.7rem] text-[#f3ebe3]/72">Solo los Caballeros (membresía activa) pueden dar la verificación de comunidad.</p>
          )}
        </div>
      )}
      {mine && !isModel && (
        <div className="relative mt-2.5 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => {
              setPanel('conexiones');
              setScrollSection('conexiones');
            }}
            className={`sway-card rounded-[0.8rem] px-2.5 py-2 text-left ${panel === 'conexiones' ? 'ring-1 ring-[#C17A4A]/45' : ''}`}
          >
            <p className="inline-flex items-center gap-1.5 font-sway text-[1.3rem] leading-none text-[#f3ebe3]">
              <Users className="h-3.5 w-3.5 shrink-0 text-[#C17A4A]" strokeWidth={1.7} />
              {person.connectionsCount ?? connectionsPeople.length}
            </p>
            <p className="mt-1 truncate text-[0.64rem] tracking-[0.06em] text-[#f3ebe3]/60">Conexiones</p>
          </button>
          <button
            type="button"
            onClick={() => {
              setPanel('invitaciones');
              setScrollSection('invitaciones');
            }}
            className={`sway-card rounded-[0.8rem] px-2.5 py-2 text-left ${panel === 'invitaciones' ? 'ring-1 ring-[#C17A4A]/45' : ''}`}
          >
            <p className="inline-flex items-center gap-1.5 font-sway text-[1.3rem] leading-none text-[#f3ebe3]">
              <Bell className="h-3.5 w-3.5 shrink-0 text-[#C17A4A]" strokeWidth={1.7} />
              {person.pendingInvitesCount ?? pendingInvitesPeople.length}
            </p>
            <p className="mt-1 truncate text-[0.64rem] tracking-[0.06em] text-[#f3ebe3]/60">Invitaciones</p>
          </button>
          <button
            type="button"
            onClick={() => setMyFansOpen(true)}
            className="sway-card rounded-[0.8rem] px-2.5 py-2 text-left hover:border-[#C17A4A]/45"
          >
            <p className="inline-flex items-center gap-1.5 font-sway text-[1.3rem] leading-none text-[#f3ebe3]">
              <Crown className="h-3.5 w-3.5 shrink-0 text-[#C17A4A]" strokeWidth={1.7} />
              {person.fanClubEnabled === false ? 'Off' : (person.fanCount ?? 0)}
            </p>
            <p className="mt-1 truncate text-[0.64rem] tracking-[0.06em] text-[#e0b08a]/85">Fans activos</p>
          </button>
        </div>
      )}
      {!person.self && !isModel && (
        <section className="sway-card relative mt-4 rounded-[1.15rem] px-4 py-4">
          <p className="sway-kicker">Afinidad</p>
          <p className="sway-affinity mt-1.5 text-[3rem] leading-none">{affinityPct(person.affinity)}%</p>
          {(() => {
            const shared = sharedAffinityTags(viewer, person);
            if (shared.tags.length === 0 && !shared.line) return null;
            return (
              <div className="mt-2">
                {shared.tags.length > 0 && (
                  <p className="text-xs font-medium text-[#e0b08a]">{shared.tags.join(' · ')}</p>
                )}
                {shared.line && (
                  <p className="mt-0.5 text-xs text-[#f3ebe3]/68">{shared.line}</p>
                )}
              </div>
            );
          })()}
          {topBars.length > 0 && (
            <div className="mt-3.5 space-y-2">
              {topBars.map((bar) => (
                <div key={bar.label} className="flex items-center gap-2.5">
                  <span className="w-[4.6rem] shrink-0 text-[0.7rem] tracking-[0.02em] text-[#f3ebe3]/55">{bar.label}</span>
                  <span className="h-[0.28rem] flex-1 overflow-hidden rounded-full bg-[#b0947a]/14">
                    <span className="block h-full rounded-full bg-[linear-gradient(90deg,#C17A4A,#C17A4A)]" style={{ width: `${Math.max(0, Math.min(100, bar.value))}%` }} />
                  </span>
                  <span className="w-8 text-right text-[0.7rem] tabular-nums text-[#C17A4A]">{Math.round(bar.value)}%</span>
                </div>
              ))}
            </div>
          )}
          {!limited && person.because && <p className="mt-3 text-sm leading-relaxed text-[#f3ebe3]/62">{person.because}</p>}
          {!limited && person.reason && <AffinityReason text={person.reason} />}
        </section>
      )}
      {!isModel && (
        <div className="relative mt-4">
          {mine ? (
            <BioLine bio={person.bio} onSaved={(next) => { setData({ ...data, profile: next }); onSelf?.(next); }} />
          ) : (
            !limited && person.bio && <p className="text-sm leading-relaxed text-[#f3ebe3]/75">{person.bio}</p>
          )}
        </div>
      )}
      {!limited && !isModel && <TasteTags person={person} showInterests={Boolean(mine)} />}
      {limited && (
        <div className="sway-card relative mt-5 rounded-[1.15rem] px-4 py-4 text-center">
          <p className="font-sway text-[1.45rem] text-[#f3ebe3]/90">Perfil limitado</p>
          <p className="mt-2 text-sm leading-relaxed text-[#f3ebe3]/76">
            {status === 'pending_out' || status === 'pending_in'
              ? 'La solicitud está pendiente. Gustos, bio y posts completos se abren al conectar.'
              : 'Conecta para ver gustos, bio, posts y galería completa.'}
          </p>
        </div>
      )}
      {mine && !isModel && (
        <div className="relative mt-3">
          <button type="button" className="text-[0.78rem] tracking-[0.08em] text-[#C17A4A]" onClick={() => setEditing((value) => !value)}>
            {editing ? 'Cerrar edición' : 'Editar gustos'}
          </button>
        </div>
      )}
      {mode === 'super' && !mine && <button type="button" className="relative mt-3 text-sm text-[#d49262]" onClick={() => setEditing((value) => !value)}>Editar este perfil</button>}
      {editing && mine && (
        <TasteEditor
          person={person}
          onSaved={(next) => { setData({ ...data, profile: next }); onSelf?.(next); setEditing(false); }}
          onCancel={() => setEditing(false)}
        />
      )}
      {editing && !mine && viewer && mode === 'super' && (
        <Editor person={person} viewer={viewer} onSaved={(next) => { setData({ ...data, profile: next }); setEditing(false); }} />
      )}
      <div className="relative -mx-5 mt-7 overflow-x-auto border-b border-[#b0947a]/22 text-sm scrollbar-none">
        <div className="flex min-w-max gap-5 px-5 pr-8">
          {tabs.map(([tabId, label]) => (
            <button key={tabId} type="button" onClick={() => setPanel(tabId)} className={`shrink-0 pb-2.5 tracking-[0.03em] ${panel === tabId ? 'border-b-2 border-[#C17A4A] text-[#f3ebe3]' : 'text-[#f3ebe3]/46'}`}>{label}</button>
          ))}
        </div>
      </div>
      {panel === 'posts' && (
        <div className="relative mt-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-sway text-[1.7rem] leading-none tracking-[0.01em] text-[#f3ebe3]">Posts</h2>
              <p className="mt-1 text-[0.72rem] leading-snug text-[#f3ebe3]/72">{mine ? 'Notas y medios de tu perfil' : `Publicaciones de ${person.alias}`}</p>
            </div>
            {mine && onCompose && (
              <button
                type="button"
                onClick={onCompose}
                className="sway-outline inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[0.78rem] tracking-[0.04em] text-[#f3ebe3]/90 transition-colors hover:border-[#C17A4A]/45 hover:text-[#C17A4A]"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={1.7} />
                Publicar
              </button>
            )}
          </div>
          {data.posts.map((post) => (
            <div key={post.id} id={`sway-post-${post.id}`} className={focusPostId === post.id ? 'rounded-[1.25rem] ring-1 ring-[#C17A4A]/45' : undefined}>
              <PostCard
                post={post}
                onUnlockFan={!mine ? () => { if (viewer?.userLevel === 'fantasma') askGuestAccount('paid'); else setFanModalOpen(true); } : undefined}
                onChange={applyPostChange}
                onRemove={(postId) => setData({ ...data, posts: data.posts.filter((item) => item.id !== postId) })}
                onOverlayChange={setMediaViewerOpen}
              />
            </div>
          ))}
          {data.posts.length === 0 && (
            <EmptyPublish
              title={limited ? 'Perfil limitado' : 'Todavía no hay posts'}
              hint={
                limited
                  ? 'Los posts completos se abren cuando hay conexión mutua.'
                  : mine
                    ? 'Deja una nota corta en la sala.'
                    : 'Cuando publiquen, aparece aquí.'
              }
              cta={mine && !limited ? 'Publicar' : undefined}
              onCta={mine && !limited ? onCompose : undefined}
            />
          )}
        </div>
      )}
      {(panel === 'galeria' || panel === 'fans' || panel === 'exclusivo') && (
        <div className="relative mt-5 pb-2">
          <div className="mb-3 flex items-end justify-between gap-3">
            <div>
              <h2 className="font-sway text-[1.7rem] leading-none tracking-[0.01em] text-[#f3ebe3]">
                {panel === 'fans' ? 'Solo fans' : panel === 'exclusivo' ? 'Exclusivo' : 'Galería'}
              </h2>
              <p className="mt-1 text-[0.72rem] text-[#f3ebe3]/72">
                {panel === 'fans'
                  ? 'Solo contenido del Club de fans. Lo público no aparece aquí.'
                  : panel === 'exclusivo'
                    ? 'Solo contenido exclusivo con tokens.'
                    : shownGalleryTiles.length > 0
                      ? `${shownGalleryTiles.length} ${shownGalleryTiles.length === 1 ? 'pieza' : 'piezas'}${shownGalleryTiles.some((tile) => tile.album) ? ' · incluye álbumes' : ''} · todo lo que puedes ver`
                      : 'Todo lo que puedes ver: público, privado, fans y exclusivo.'}
              </p>
            </div>
          </div>
          {mine && panel === 'galeria' && (
            <button
              type="button"
              onClick={() => setGalleryAdd(true)}
              className="sway-clay mb-4 flex h-11 w-full items-center justify-center gap-2 rounded-2xl text-sm tracking-[0.04em]"
            >
              <Plus className="h-4 w-4" strokeWidth={1.6} />
              Añadir a galería
            </button>
          )}
          {ghostViewer && !mine && (panel === 'fans' || panel === 'exclusivo') ? (
            <div className="sway-card rounded-[1.2rem] px-4 py-8 text-center">
              <p className="font-sway text-[1.55rem] text-[#f3ebe3]/88">
                {panel === 'fans' ? 'Club de fans' : 'Contenido exclusivo'}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[#f3ebe3]/64">
                {GUEST_PAID_SIGNUP_MESSAGE}
              </p>
              <button
                type="button"
                onClick={() => askGuestAccount('paid')}
                className="sway-btn sway-btn-primary mx-auto mt-5 h-11 px-6 text-sm"
              >
                Crear cuenta
              </button>
            </div>
          ) : person.galleryOpen || mine ? (
            shownGalleryTiles.length > 0 ? (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-2.5 md:grid-cols-4 md:gap-3 phl:grid-cols-4 phl:gap-2">
                {shownGalleryTiles.map((tile) => (
                  <figure key={tile.key} className="min-w-0">
                    <button
                      type="button"
                      onClick={() => {
                        if (tile.locked) {
                          if (ghostViewer) {
                            askGuestAccount('paid');
                            return;
                          }
                          if (tile.exclusive && tile.postId) {
                            const found = data.posts.find((p) => p.id === tile.postId);
                            if (found) setExclusivePost(found);
                            return;
                          }
                          if (!mine) setFanModalOpen(true);
                          return;
                        }
                        setLightbox(tile);
                      }}
                      className={`group relative aspect-square w-full overflow-hidden rounded-[0.85rem] bg-[#16120f] shadow-[0_10px_24px_rgba(0,0,0,0.28)] ring-1 transition-[transform,box-shadow] duration-300 ${tile.locked ? 'sway-locked ring-[#C17A4A]/28 hover:ring-[#C17A4A]/48' : 'ring-[#C17A4A]/16 hover:ring-[#C17A4A]/35'}`}
                    >
                      {tile.locked ? (
                        <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden px-2 text-center">
                          {tile.previewUrl && (
                            <img
                              src={tile.previewUrl}
                              alt=""
                              className="absolute inset-0 h-full w-full scale-110 object-cover blur-[14px] brightness-[0.72] saturate-[0.7]"
                            />
                          )}
                          <span className="sway-locked-veil absolute inset-0" />
                          <span className="relative flex flex-col items-center">
                            <span className="flex h-9 w-9 items-center justify-center rounded-[0.45rem] border border-[#C17A4A]/55 bg-[#16120f]/78 text-[#f0c9a6] shadow-[0_8px_18px_rgba(0,0,0,0.35)] backdrop-blur-sm">
                              <Lock className="h-3.5 w-3.5" strokeWidth={1.9} />
                            </span>
                            <span className="mt-2 rounded-[0.3rem] border border-[#C17A4A]/45 bg-[#16120f]/82 px-1.5 py-0.5 text-[0.54rem] font-medium tracking-[0.12em] text-[#f6dcc4]">
                              {tile.exclusive ? 'EXCLUSIVO' : tile.private ? 'PRIVADO' : 'SOLO FANS'}
                            </span>
                            <span className="mt-1 text-[0.62rem] font-medium tracking-[0.04em] text-[#f6dcc4]">
                              {tile.exclusive ? `${tile.priceTokens || 50} tokens` : tile.private ? 'Requiere cuenta' : `${person.fanClubPrice || 150} tokens`}
                            </span>
                          </span>
                        </div>
                      ) : tile.kind === 'video' ? (
                        <>
                          <video src={tile.url} muted playsInline preload="metadata" className="h-full w-full object-cover" />
                          <span className="absolute inset-0 flex items-center justify-center bg-[#0c0c0c]/32">
                            <span className="rounded-full border border-[#C17A4A]/45 bg-[#0c0c0c]/6 p-2 text-[#C17A4A] shadow-[0_8px_18px_rgba(0,0,0,0.35)]">
                              <Play className="h-3.5 w-3.5" fill="currentColor" strokeWidth={1.2} />
                            </span>
                          </span>
                        </>
                      ) : (
                        <img src={tile.url} alt={tile.body || ''} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
                      )}
                      {(tile.fans || tile.exclusive) && !tile.locked && (
                        <span className="absolute right-1.5 top-1.5 inline-flex items-center gap-0.5 rounded-[0.3rem] border border-[#C17A4A]/50 bg-[#16120f]/88 px-1.5 py-0.5 text-[0.5rem] tracking-[0.1em] text-[#e0b08a]">
                          <Crown className="h-2.5 w-2.5" strokeWidth={1.8} />
                          {tile.exclusive ? 'EXCL.' : 'FANS'}
                        </span>
                      )}
                      {tile.album && !tile.locked && (
                        <span className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 rounded-[0.3rem] border border-[#C17A4A]/35 bg-[#0c0c0c]/82 px-1.5 py-0.5 text-[0.58rem] tracking-[0.08em] text-[#C17A4A] shadow-[0_6px_14px_rgba(0,0,0,0.35)]">
                          <Images className="h-3 w-3" strokeWidth={1.7} />
                          {tile.items?.length || 2}
                        </span>
                      )}
                      {tile.pinned && !tile.locked && (
                        <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-0.5 rounded-[0.3rem] bg-[#0c0c0c]/78 px-1.5 py-0.5 text-[0.52rem] tracking-[0.14em] text-[#C17A4A]">
                          <Pin className="h-2.5 w-2.5" strokeWidth={1.6} />
                          FIJADO
                        </span>
                      )}
                      <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0c0c0c]/35 via-transparent to-transparent opacity-80" />
                    </button>
                    {tile.body && !tile.locked && (
                      <figcaption className="mt-1.5 line-clamp-2 px-0.5 text-[0.68rem] leading-snug text-[#f3ebe3]/62">{tile.body}</figcaption>
                    )}
                  </figure>
                ))}
              </div>
            ) : (
              <EmptyPublish
                title={panel === 'fans' ? 'Sin contenido de fans' : panel === 'exclusivo' ? 'Sin contenido exclusivo' : 'La galería está vacía'}
                hint={
                  panel === 'fans'
                    ? (mine ? 'Publica fotos o vídeos para tu Club de fans.' : 'Cuando publique para el club, aparece aquí.')
                    : panel === 'exclusivo'
                      ? (mine ? 'Publica contenido exclusivo con tokens.' : 'Cuando publique contenido exclusivo, aparece aquí.')
                      : (mine ? 'Sube fotos o un vídeo. Con 2 fotos puedes marcar Álbum para que queden juntas.' : 'Aún no hay medios abiertos.')
                }
                cta={mine ? 'Añadir a galería' : undefined}
                onCta={mine ? () => setGalleryAdd(true) : undefined}
                foot={mine ? 'Máx. 2 fotos o 1 vídeo ≤15 s' : ''}
              />
            )
          ) : (
            <div className="sway-card rounded-[1.2rem] px-4 py-8 text-center">
              <p className="font-sway text-3xl text-[#f3ebe3]/85">Galería privada</p>
              <p className="mt-2 text-sm text-[#f3ebe3]/74">Se abre cuando hay conexión mutua.</p>
              {person.galleryCount > 0 && <p className="mt-2 text-sm text-[#C17A4A]">{person.galleryCount} fotos esperando.</p>}
            </div>
          )}
        </div>
      )}
      {panel === 'eventos' && (
        <div className="relative mt-5 space-y-4">
          <div>
            <h2 className="font-sway text-[1.7rem] leading-none tracking-[0.01em] text-[#f3ebe3]">
              {mine ? 'Mis eventos' : 'Eventos'}
            </h2>
            <p className="mt-1 text-[0.72rem] leading-snug text-[#f3ebe3]/72">
              {mine
                ? 'Públicos van a Eventos general; privados solo aquí (tú y conexiones).'
                : limited
                  ? 'Los eventos privados se abren al conectar.'
                  : 'Eventos de este perfil. Los privados solo si hay conexión.'}
            </p>
          </div>
          {mine && (
            <button
              type="button"
              onClick={() => setCreateEventOpen(true)}
              className="sway-clay flex h-[3.1rem] w-full items-center justify-center gap-2 rounded-2xl text-[0.95rem] tracking-[0.05em]"
            >
              <Plus className="h-4 w-4" strokeWidth={1.8} />
              Crear evento
            </button>
          )}
          {eventsLoading && <p className="text-sm text-[#f3ebe3]/72">Cargando eventos…</p>}
          {!eventsLoading && myEvents.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              note={eventNote?.id === event.id ? eventNote.text : null}
              askBusy={eventBusyId === event.id}
              closeBusy={eventBusyId === event.id}
              onAsk={async () => {
                if (event.mine || event.asked || event.closed || event.full) return;
                setEventBusyId(event.id);
                setEventNote(null);
                try {
                  const result = await swayApi.askEvent(event.id);
                  setEventNote({ id: event.id, text: result.message || 'Pediste información.' });
                  loadEvents();
                } catch (err) {
                  setEventNote({ id: event.id, text: err instanceof Error ? err.message : 'No se pudo pedir información.' });
                } finally {
                  setEventBusyId(null);
                }
              }}
              onToggleClose={async () => {
                if (!event.mine) return;
                setEventBusyId(event.id);
                try {
                  await swayApi.closeEvent(event.id, !event.closed);
                  loadEvents();
                } catch (err) {
                  setEventNote({ id: event.id, text: err instanceof Error ? err.message : 'No se pudo actualizar.' });
                } finally {
                  setEventBusyId(null);
                }
              }}
              onOpenHost={() => {
                if (event.hostId && event.hostId !== id) onOpen?.(event.hostId);
              }}
              onEdit={event.mine ? () => setEditEvent(event) : undefined}
              onOpenPerson={(personId) => onOpen?.(personId)}
              onOverlayChange={setMediaViewerOpen}
            />
          ))}
          {!eventsLoading && myEvents.length === 0 && (
            <EmptyPublish
              title={mine ? 'Aún no creaste eventos' : 'Sin eventos visibles'}
              hint={
                mine
                  ? 'Usa «Crear evento» arriba. Público también sale en Inicio → Eventos; privado solo aquí.'
                  : limited
                    ? 'Conecta para ver más, incluidos los privados.'
                    : 'Cuando publiquen un evento, aparece aquí.'
              }
              cta={mine ? 'Crear evento' : undefined}
              onCta={mine ? () => setCreateEventOpen(true) : undefined}
            />
          )}
        </div>
      )}
      {panel === 'gusta' && mine && (
        <div className="relative mt-5 space-y-3">
          {liked.map((post) => <p key={post.id} className="text-sm leading-relaxed text-[#f3ebe3]/68">{post.body || 'Foto o video'}</p>)}
          {liked.length === 0 && <p className="text-sm text-[#f3ebe3]/72">Todavía no marcaste me gusta.</p>}
        </div>
      )}
      {panel === 'guardados' && mine && (
        <div className="relative mt-5 space-y-4">
          <div>
            <h2 className="font-sway text-[1.7rem] leading-none tracking-[0.01em] text-[#f3ebe3]">Guardados</h2>
            <p className="mt-1 text-[0.72rem] leading-snug text-[#f3ebe3]/72">Posts que guardaste para ver después</p>
          </div>
          {savedPosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              onChange={applySavedChange}
              onOpen={() => onOpen?.(post.author.id)}
              onOverlayChange={setMediaViewerOpen}
            />
          ))}
          {savedPosts.length === 0 && (
            <p className="text-sm text-[#f3ebe3]/72">Aún no guardaste ningún post. Usa Guardar en el feed.</p>
          )}
        </div>
      )}
      {panel === 'conexiones' && mine && (
        <div ref={conexionesRef}>
          <ConnectionList empty="Todavía no tienes conexiones." people={connectionsPeople} onOpen={(personId) => onOpen?.(personId)} />
        </div>
      )}
      {panel === 'invitaciones' && mine && (
        <div ref={invitacionesRef} className="relative mt-5">
          <div className="mb-3">
            <h2 className="font-sway text-[1.7rem] leading-none tracking-[0.01em] text-[#f3ebe3]">Invitaciones</h2>
            <p className="mt-1 text-[0.72rem] leading-snug text-[#f3ebe3]/72">Acepta, rechaza o mira el perfil limitado</p>
          </div>
          <InviteList
            empty="No hay invitaciones pendientes."
            people={pendingInvitesPeople}
            onOpen={(personId) => onOpen?.(personId)}
            onResponded={() => load().catch(() => undefined)}
          />
        </div>
      )}
      {galleryAdd && mine && (
        <GalleryAddSheet
          fanClubEnabled={person.fanClubEnabled !== false}
          onClose={() => setGalleryAdd(false)}
          onPosted={() => {
            setGalleryAdd(false);
            setPanel('galeria');
            load().catch(() => undefined);
          }}
        />
      )}
      {lightbox && (
        <GalleryLightbox
          tile={lightbox}
          tiles={shownGalleryTiles.filter((t) => !t.locked)}
          onSelectTile={setLightbox}
          mine={mine}
          onClose={() => setLightbox(null)}
          onOpenPost={lightbox.postId ? () => {
            const postId = lightbox.postId!;
            setLightbox(null);
            setFocusPostId(postId);
            setPanel('posts');
          } : undefined}
          onPin={lightbox.postId && mine ? async () => {
            const postId = lightbox.postId!;
            const current = data.posts.find((item) => item.id === postId);
            if (!current) return;
            const next = await swayApi.pinPost(postId, !current.pinned);
            applyPostChange(next.post);
            setLightbox({ ...lightbox, pinned: Boolean(next.post.pinned) });
          } : undefined}
          pinned={Boolean(lightbox.pinned)}
        />
      )}
      {faceOpen && !mine && (
        <ProfileFaceLightbox person={person} onClose={() => setFaceOpen(false)} />
      )}
      {myFansOpen && mine && (
        <MyFansModal
          onClose={() => setMyFansOpen(false)}
          onOpenPerson={(personId) => onOpen?.(personId)}
        />
      )}
      {gearMenuOpen && mine &&
        (typeof document !== 'undefined'
          ? createPortal(
              <div
                className="fixed inset-0 z-[120] flex items-center justify-center bg-[#0c0c0c]/78 px-4 backdrop-blur-[4px]"
                role="dialog"
                aria-modal="true"
                onClick={() => setGearMenuOpen(false)}
              >
                <div
                  className="max-h-[92dvh] w-full max-w-sm overflow-y-auto rounded-[1.25rem] border border-[#C17A4A]/35 bg-gradient-to-b from-[#1c1816] to-[#12100e] px-5 py-5 text-[#f3ebe3] shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Settings className="h-4 w-4 text-[#C17A4A]" strokeWidth={1.8} />
                      <h2 className="font-sway text-[1.35rem] leading-none">Configuración</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setGearMenuOpen(false)}
                      aria-label="Cerrar"
                      className="rounded-full border border-[#b0947a]/25 p-1.5 text-[#f3ebe3]/70"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="mt-4 space-y-2">
                    <LanguageToggle variant="row" />
                    {isModel && (
                      <>
                        <p className="pt-1 text-[0.62rem] tracking-[0.16em] text-[#C17A4A]/85">MI PERFIL DE CREADORA</p>
                        {([
                          ['stats', 'Estadísticas', 'Seguidores, fans y posts'],
                          ['listing', 'Tags, tarifa y estado', 'Lo que se ve en tu ficha'],
                          ['novia', 'Novia por un día', person.noviaPorUnDia ? `Activa · ${noviaPriceLabel(person.noviaPrice)}` : 'Opción principal · precio y descripción'],
                          ['rasca', 'Ráscame la espalda', rascaCreatorHint(person)],
                          ['lugar', 'Lugar de servicio', (person.places || []).length > 0 ? (person.places || []).map((place) => SERVICE_PLACE_LABELS[place]).join(' · ') : 'Sin elegir'],
                          ['attrs', 'Mis atributos', `${Object.keys(person.attributes || {}).length} elegido(s) · ${(person.featuredAttrs || []).length} en tu tarjeta`],
                          ['whatsapp', 'WhatsApp y Pedir información', person.whatsappVerified ? 'WhatsApp verificado' : person.whatsappAwaitingReview ? 'WhatsApp en revisión' : 'WhatsApp sin verificar'],
                          ['video', 'Vídeo de presentación', person.introVideo ? 'Subido' : 'Sin vídeo'],
                        ] as const).map(([id, label, hint]) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => {
                              setGearMenuOpen(false);
                              setCreatorSheet(id);
                            }}
                            className="flex w-full items-center justify-between rounded-[0.85rem] border border-[#C17A4A]/28 bg-[#16120f]/80 px-4 py-3 text-left text-sm text-[#f3ebe3] hover:border-[#C17A4A]/60"
                          >
                            <span className="min-w-0">
                              <span className="block">{label}</span>
                              <span className="block text-[0.7rem] text-[#f3ebe3]/58">{hint}</span>
                            </span>
                            <ChevronRight className="h-4 w-4 shrink-0 text-[#f3ebe3]/74" />
                          </button>
                        ))}
                        <p className="pt-2 text-[0.62rem] tracking-[0.16em] text-[#f3ebe3]/72">CUENTA</p>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setGearMenuOpen(false);
                        setHistoryOpen(true);
                      }}
                      className="flex w-full items-center justify-between rounded-xl border border-[#b0947a]/20 bg-[#16120f]/75 px-4 py-3 text-left text-sm text-[#f3ebe3] hover:border-[#C17A4A]/50"
                    >
                      <span>Historial de tokens</span>
                      <ChevronRight className="h-4 w-4 text-[#f3ebe3]/74" />
                    </button>
                    {isModel && (
                      <button
                        type="button"
                        onClick={() => {
                          setGearMenuOpen(false);
                          setPayoutOpen(true);
                        }}
                        className="flex w-full items-center justify-between rounded-xl border border-[#b0947a]/20 bg-[#16120f]/75 px-4 py-3 text-left text-sm text-[#f3ebe3] hover:border-[#C17A4A]/50"
                      >
                        <span>Mis ingresos</span>
                        <ChevronRight className="h-4 w-4 text-[#f3ebe3]/74" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setGearMenuOpen(false);
                        setMyFansOpen(true);
                      }}
                      className="flex w-full items-center justify-between rounded-xl border border-[#b0947a]/20 bg-[#16120f]/75 px-4 py-3 text-left text-sm text-[#f3ebe3] hover:border-[#C17A4A]/50"
                    >
                      <span>Mi Club de Fans</span>
                      <ChevronRight className="h-4 w-4 text-[#f3ebe3]/74" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setGearMenuOpen(false);
                        onSettings?.();
                      }}
                      className="flex w-full items-center justify-between rounded-xl border border-[#b0947a]/20 bg-[#16120f]/75 px-4 py-3 text-left text-sm text-[#f3ebe3] hover:border-[#C17A4A]/50"
                    >
                      <span>Ajustes y Privacidad</span>
                      <ChevronRight className="h-4 w-4 text-[#f3ebe3]/74" />
                    </button>
                    {onLogout && (
                      <button
                        type="button"
                        onClick={() => {
                          setGearMenuOpen(false);
                          onLogout();
                        }}
                        className="flex w-full items-center justify-between rounded-xl border border-[#e8a0a0]/35 bg-[#2a1218]/65 px-4 py-3 text-left text-sm text-[#e8a0a0]"
                      >
                        <span>Cerrar sesión</span>
                        <ChevronRight className="h-4 w-4 text-[#e8a0a0]/60" />
                      </button>
                    )}
                  </div>
                </div>
              </div>,
              document.body
            )
          : null)}
      {creatorSheet && mine && isModel && (
        <CreatorSheet
          kicker="AJUSTES DE CREADORA"
          title={
            creatorSheet === 'stats'
              ? 'Estadísticas'
              : creatorSheet === 'listing'
                ? 'Tags, tarifa y estado'
                : creatorSheet === 'rate'
                  ? 'Editar tarifa'
                : creatorSheet === 'hours'
                  ? 'Editar horarios'
                : creatorSheet === 'novia'
                  ? 'Novia por un día'
                : creatorSheet === 'rasca'
                  ? 'Ráscame la espalda'
                : creatorSheet === 'lugar'
                  ? 'Lugar de servicio'
                  : creatorSheet === 'attrs'
                    ? 'Mis atributos'
                    : creatorSheet === 'whatsapp'
                  ? 'WhatsApp y Pedir información'
                  : 'Vídeo de presentación'
          }
          onClose={() => setCreatorSheet('')}
        >
          {creatorSheet === 'stats' && <ModelStatsPanel person={person} defaultOpen />}
          {creatorSheet === 'listing' && (
            <>
              <ModelListingEditor person={person} onSaved={saveSelf} defaultOpen />
              <ModelStatusToggles person={person} onSaved={saveSelf} />
              <SectorControl person={person} onSaved={saveSelf} />
            </>
          )}
          {creatorSheet === 'rate' && <RateEditor person={person} onSaved={saveSelf} defaultOpen />}
          {creatorSheet === 'hours' && <HoursEditor person={person} onSaved={saveSelf} defaultOpen />}
          {creatorSheet === 'novia' && <NoviaOfferEditor person={person} onSaved={saveSelf} />}
          {creatorSheet === 'rasca' && <RascaCreatorEditor person={person} onSaved={saveSelf} />}
          {creatorSheet === 'lugar' && <ServicePlacesEditor person={person} onSaved={saveSelf} />}
          {creatorSheet === 'attrs' && <AttributesEditor person={person} onSaved={saveSelf} />}
          {creatorSheet === 'whatsapp' && (
            <div className="space-y-6 pt-4">
              <WhatsappSettings person={person} onSaved={saveSelf} />
              <div className="h-px bg-[#b0947a]/15" />
              <InfoMessageEditor person={person} onSaved={saveSelf} />
            </div>
          )}
          {creatorSheet === 'video' && (
            <div className="pt-4">
              <IntroVideoEditor person={person} onSaved={saveSelf} />
            </div>
          )}
        </CreatorSheet>
      )}
      {historyOpen && mine && <TokenHistoryModal onClose={() => setHistoryOpen(false)} />}
      {payoutOpen && mine && isModel && (
        <PayoutSettingsModal
          onClose={() => setPayoutOpen(false)}
          onUpdated={(w) => {
            const next = { ...person, tokenBalance: w.balance, earnedTokens: w.earnedTokens, earnedUsd: w.earnedUsd };
            setData({ ...data, profile: next });
            onSelf?.(next);
          }}
        />
      )}
      {tipOpen && !mine && (
        <TipTokensModal
          creator={person}
          onClose={() => setTipOpen(false)}
          onBuyTokens={() => {
            setTipOpen(false);
            setWalletOpen(true);
          }}
          onSent={(w, tokens) => {
            setTipNotice(`Enviaste ${tokens} tokens a ${person.alias}.`);
            if (viewer) onViewer?.({ ...viewer, tokenBalance: w.balance });
          }}
        />
      )}
      {exclusivePost && (
        <ExclusiveUnlockModal
          post={exclusivePost}
          onClose={() => setExclusivePost(null)}
          onBuyTokens={() => {
            setExclusivePost(null);
            setWalletOpen(true);
          }}
          onUnlocked={(updated) => {
            applyPostChange(updated);
            setExclusivePost(null);
          }}
        />
      )}
      <WelcomeTokensNotice
        open={welcomeTokensOpen}
        copRate={welcomeCopRate}
        onClose={() => {
          setWelcomeTokensOpen(false);
          void swayApi.ackWelcomeNotice().catch(() => {});
        }}
      />
      {walletOpen && (
        <TokenWalletModal
          showEarnings={Boolean(viewer ? viewer.profileKind === 'acompanante' : (mine && isModel))}
          onClose={() => setWalletOpen(false)}
          onUpdated={() => {
            void load();
          }}
        />
      )}
      {boostOpen && isModel && mine && (
        <BoostProfileModal
          person={person}
          onClose={() => setBoostOpen(false)}
          onBoosted={(updated) => {
            setData({ ...data, profile: updated });
            onSelf?.(updated);
          }}
        />
      )}
      {fanModalOpen && !mine && (
        <FanSubscribeModal
          creator={person}
          member={Boolean(viewer?.membershipActive)}
          onClose={() => setFanModalOpen(false)}
          onBuyTokens={() => {
            setFanModalOpen(false);
            setWalletOpen(true);
          }}
          onSubscribed={() => {
            setFanModalOpen(false);
            void load();
          }}
        />
      )}
      {verifyInfoOpen && mine && (
        <VerifyExplainModal
          onClose={() => setVerifyInfoOpen(false)}
          onVerifyNow={() => {
            setVerifyInfoOpen(false);
            setVerifyOpen(true);
          }}
        />
      )}
      {verifyOpen && mine && (
        <VerifyRequestSheet
          person={person}
          onClose={() => setVerifyOpen(false)}
          onDone={(next) => {
            setData({ ...data, profile: next });
            onSelf?.(next);
          }}
        />
      )}
      {knowOpen && !mine && (
        <KnowPersonSheet
          person={person}
          onClose={() => setKnowOpen(false)}
          onDone={(next) => setData({ ...data, profile: next })}
        />
      )}
      {editEvent && mine && (
        <EventEditSheet
          event={editEvent}
          onClose={() => setEditEvent(null)}
          onSaved={(next) => {
            setMyEvents((list) => list.map((item) => (item.id === next.id ? next : item)));
            setEditEvent(null);
          }}
        />
      )}
      {createEventOpen && mine && (
        <EventCompose
          mode={mode}
          onClose={() => setCreateEventOpen(false)}
          onCreated={() => {
            setCreateEventOpen(false);
            setPanel('eventos');
            loadEvents();
          }}
        />
      )}
      {safetyOpen && !mine && (
        <SafetySheet
          title={person.alias}
          note={safetyNote}
          busy={safetyBusy}
          onClose={() => setSafetyOpen(false)}
          items={[
            {
              label: profileMuted ? 'Quitar silencio' : 'Silenciar',
              onClick: () => void runSafety('mute'),
            },
            {
              label: 'Bloquear usuario',
              tone: 'danger',
              onClick: () => void runSafety('block'),
            },
            {
              label: 'Denunciar usuario',
              tone: 'danger',
              onClick: () => void runSafety('report'),
            },
          ]}
        />
      )}
      {userPreviewOpen && mine && (
        <div className="fixed inset-0 z-[120] overflow-y-auto bg-[#0c0c0c]" role="dialog" aria-modal="true" aria-label="Vista previa del perfil">
          <div className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[#C17A4A]/30 bg-[#120f0d]/95 px-4 py-3 backdrop-blur">
            <div className="flex min-w-0 items-center gap-2">
              <Eye className="h-4 w-4 shrink-0 text-[#C17A4A]" strokeWidth={1.9} aria-hidden />
              <p className="truncate text-[0.8rem] font-medium text-[#f3ebe3]/88">Vista previa · Así te ven los usuarios</p>
            </div>
            <button
              type="button"
              onClick={() => setUserPreviewOpen(false)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-[0.55rem] border border-[#C17A4A]/65 bg-[#C17A4A]/18 px-3 py-1.5 text-[0.78rem] font-medium text-[#f6dcc4] transition-colors hover:bg-[#C17A4A]/30"
            >
              <X className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden />
              Volver a mi perfil
            </button>
          </div>
          <ProfileView
            id={person.id}
            mode={mode}
            mine={false}
            previewAsUser
            initialData={{
              ...data,
              profile: {
                ...person,
                self: false,
                connected: false,
                connectionStatus: 'none',
                isFan: false,
                followedByMe: false,
              },
              liked: [],
              saved: [],
              chatOpen: false,
            }}
            viewer={{ ...person, id: 0, profileKind: 'cliente', userLevel: 'registrado', self: false }}
            onChat={() => undefined}
            onBack={() => setUserPreviewOpen(false)}
          />
        </div>
      )}
    </div>
  );
}

function AffinityReason({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const trimmed = text.trim();
  const long = trimmed.length > 72;
  if (!trimmed) return null;
  return (
    <div className="mt-2.5">
      <p className={`text-sm leading-relaxed text-[#f3ebe3]/74 ${!open && long ? 'line-clamp-2' : ''}`}>{trimmed}</p>
      {long && (
        <button type="button" className="mt-1.5 text-[0.72rem] tracking-[0.08em] text-[#C17A4A]" onClick={() => setOpen((value) => !value)}>
          {open ? 'Ver menos' : 'Ver más'}
        </button>
      )}
    </div>
  );
}

function EmptyPublish({ title, hint, cta, onCta, foot }: { title: string; hint: string; cta?: string; onCta?: () => void; foot?: string }) {
  return (
    <div className="sway-card rounded-[1.2rem] px-5 py-9 text-center">
      <p className="font-sway text-[1.65rem] leading-snug text-[#f3ebe3]/88">{title}</p>
      <p className="mt-2 text-sm leading-relaxed text-[#f3ebe3]/74">{hint}</p>
      {cta && onCta && (
        <button type="button" className="sway-clay mx-auto mt-5 flex h-11 items-center justify-center rounded-2xl px-6 text-sm" onClick={onCta}>
          {cta}
        </button>
      )}
      {foot !== '' && (
        <p className="mt-3 text-[0.68rem] tracking-[0.04em] text-[#f3ebe3]/32">{foot ?? POST_LIMIT_HINT}</p>
      )}
    </div>
  );
}

type GalleryTile = {
  key: string;
  url: string;
  kind: 'image' | 'video';
  pinned: boolean;
  postId?: number;
  album?: boolean;
  items?: SwayPostMedia[];
  /** Optional caption from the gallery post (≤140). */
  body?: string;
  fans?: boolean;
  exclusive?: boolean;
  private?: boolean;
  priceTokens?: number;
  previewUrl?: string;
  locked?: boolean;
};

function galleryTilesFrom(person: SwayPerson, posts: SwayPost[]): GalleryTile[] {
  const tiles: GalleryTile[] = [];
  const seen = new Set<string>();
  const push = (tile: GalleryTile) => {
    if (tile.locked) {
      tiles.push(tile);
      return;
    }
    if (!tile.url || seen.has(tile.url)) return;
    seen.add(tile.url);
    if (tile.items) {
      for (const item of tile.items) seen.add(item.url);
    }
    tiles.push(tile);
  };
  for (const post of [...posts].sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)))) {
    const isFans = post.visibility === 'fans';
    const isExclusive = post.visibility === 'exclusive';
    const isPrivate = post.visibility === 'private';
    if (post.locked && (isFans || isExclusive || isPrivate)) {
      push({
        key: `locked-${post.id}`,
        url: '',
        previewUrl: post.previewUrl || '',
        kind: 'image',
        pinned: Boolean(post.pinned),
        postId: post.id,
        fans: isFans,
        exclusive: isExclusive,
        private: isPrivate,
        priceTokens: post.priceTokens || 50,
        locked: true,
      });
      continue;
    }
    const list = postMediaList(post);
    const hasVideo = list.some((item) => item.kind === 'video');
    const images = list.filter((item) => item.kind === 'image').slice(0, 2);
    const caption = (post.caption || post.body || '').trim();
    if (!hasVideo && Boolean(post.album) && images.length >= 2) {
      push({
        key: `album-${post.id}`,
        url: images[0].url,
        kind: 'image',
        pinned: Boolean(post.pinned),
        postId: post.id,
        album: true,
        items: images,
        body: caption || undefined,
        fans: isFans,
        exclusive: isExclusive,
        priceTokens: post.priceTokens,
      });
      continue;
    }
    const media = hasVideo
      ? list.filter((item) => item.kind === 'video').slice(0, 1)
      : images;
    for (const item of media) {
      push({
        key: `post-${post.id}-${item.kind}-${item.url.slice(0, 28)}`,
        url: item.url,
        kind: item.kind,
        pinned: Boolean(post.pinned),
        postId: post.id,
        items: [item],
        body: caption || undefined,
        fans: isFans,
        exclusive: isExclusive,
        priceTokens: post.priceTokens,
      });
    }
  }
  for (const item of person.gallery || []) {
    const caption = (item.caption || '').trim();
    push({ key: `gal-${item.id}`, url: item.url, kind: 'image', pinned: false, items: [{ url: item.url, kind: 'image' }], body: caption || undefined });
  }
  tiles.sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
  return tiles;
}

type MediaViewerItem = { url: string; kind: 'image' | 'video' };

function useMediaViewerSession(onClose: () => void) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    const closer = () => onCloseRef.current();
    const w = window as Window & { __swayMediaCloser?: (() => void) | null };
    w.__swayMediaCloser = closer;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closer();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      if (w.__swayMediaCloser === closer) w.__swayMediaCloser = null;
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, []);
}

/** Full-screen photo / video viewer. Close returns to the post, gallery, or profile. */
function MediaFullscreenViewer({
  items,
  startIndex = 0,
  label,
  onClose,
  footer,
  onIndexChange,
}: {
  items: MediaViewerItem[];
  startIndex?: number;
  label?: string;
  onClose: () => void;
  footer?: React.ReactNode;
  onIndexChange?: (index: number) => void;
}) {
  const safeItems = items.filter((item) => item.url);
  const [index, setIndex] = useState(() => Math.min(Math.max(0, startIndex), Math.max(0, safeItems.length - 1)));
  const touchX = useRef<number | null>(null);
  const current = safeItems[Math.min(index, Math.max(0, safeItems.length - 1))];
  useMediaViewerSession(onClose);

  useEffect(() => {
    setIndex(Math.min(Math.max(0, startIndex), Math.max(0, safeItems.length - 1)));
  }, [startIndex, safeItems.length]);

  if (!current) return null;

  const go = (next: number) => {
    const clamped = Math.min(safeItems.length - 1, Math.max(0, next));
    setIndex(clamped);
    onIndexChange?.(clamped);
  };

  const sheet = (
    <div
      className="fixed inset-0 z-[140] flex flex-col bg-[#020814] text-[#f3ebe3]"
      role="dialog"
      aria-modal="true"
      aria-label={current.kind === 'video' ? 'Video a pantalla completa' : 'Foto a pantalla completa'}
    >
      <div
        className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between px-3 pb-8 pt-[max(0.85rem,env(safe-area-inset-top))]"
        style={{ background: 'linear-gradient(180deg, rgba(2,8,20,0.88) 0%, transparent 100%)' }}
      >
        <div className="pointer-events-auto min-w-0 px-1">
          {label ? <p className="text-[0.68rem] tracking-[0.14em] text-[#C17A4A]/85">{label}</p> : null}
          {safeItems.length > 1 ? (
            <p className="mt-1 text-[0.68rem] text-[#f3ebe3]/76">{index + 1} / {safeItems.length}</p>
          ) : (
            <p className="mt-1 text-[0.68rem] text-[#f3ebe3]/72">{current.kind === 'video' ? 'Video' : 'Foto'}</p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="pointer-events-auto rounded-full border border-[#b0947a]/35 bg-[#0c0c0c]/78 p-2.5 text-[#f3ebe3] shadow-[0_8px_20px_rgba(0,0,0,0.4)] backdrop-blur-md"
        >
          <X className="h-5 w-5" strokeWidth={1.7} />
        </button>
      </div>

      <div
        className="relative flex min-h-0 flex-1 items-center justify-center"
        onTouchStart={(event) => {
          touchX.current = event.changedTouches[0]?.clientX ?? null;
        }}
        onTouchEnd={(event) => {
          const start = touchX.current;
          touchX.current = null;
          if (start == null || safeItems.length < 2) return;
          const end = event.changedTouches[0]?.clientX ?? start;
          const delta = end - start;
          if (delta > 48) go(index - 1);
          if (delta < -48) go(index + 1);
        }}
      >
        {current.kind === 'video' ? (
          <video
            key={current.url}
            src={current.url}
            controls
            playsInline
            autoPlay
            className="h-full w-full bg-black object-contain"
          />
        ) : (
          <img key={current.url} src={current.url} alt="" className="h-full w-full object-contain" />
        )}
        {safeItems.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Anterior"
              disabled={index <= 0}
              onClick={() => go(index - 1)}
              className="absolute left-2 z-10 rounded-full border border-[#b0947a]/35 bg-[#0c0c0c]/78 p-2.5 text-[#f3ebe3] disabled:opacity-25"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              aria-label="Siguiente"
              disabled={index >= safeItems.length - 1}
              onClick={() => go(index + 1)}
              className="absolute right-2 z-10 rounded-full border border-[#b0947a]/35 bg-[#0c0c0c]/78 p-2.5 text-[#f3ebe3] disabled:opacity-25"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>
      {footer ? (
        <div className="shrink-0 border-t border-[#b0947a]/12 bg-[#0c0c0c]/92 px-4 pb-[max(0.85rem,env(safe-area-inset-bottom))] pt-3">
          {footer}
        </div>
      ) : (
        <div className="h-[max(0.4rem,env(safe-area-inset-bottom))]" />
      )}
    </div>
  );
  return typeof document !== 'undefined' ? createPortal(sheet, document.body) : sheet;
}

/** Lightweight view-only face sheet (others' profiles). Own photo uses OwnProfilePhoto. */
function ProfileFaceLightbox({
  person,
  onClose,
}: {
  person: SwayPerson;
  mine?: boolean;
  onClose: () => void;
  onSaved?: (person: SwayPerson) => void;
}) {
  if (person.photo) {
    return (
      <MediaFullscreenViewer
        items={[{ url: person.photo, kind: 'image' }]}
        label={person.alias}
        onClose={onClose}
      />
    );
  }
  return (
    <div
      className="fixed inset-0 z-[140] flex items-center justify-center bg-[#020814] px-5"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <button type="button" onClick={onClose} aria-label="Cerrar" className="absolute right-4 top-[max(0.85rem,env(safe-area-inset-top))] rounded-full border border-[#b0947a]/35 p-2.5 text-[#f3ebe3]">
        <X className="h-5 w-5" />
      </button>
      <span className="font-sway text-7xl text-[#C17A4A]">{person.alias.slice(0, 1) || '?'}</span>
    </div>
  );
}

function GalleryLightbox({
  tile,
  tiles = [],
  onSelectTile,
  mine,
  pinned,
  onClose,
  onOpenPost,
  onPin,
}: {
  tile: GalleryTile;
  tiles?: GalleryTile[];
  onSelectTile?: (next: GalleryTile) => void;
  mine: boolean;
  pinned: boolean;
  onClose: () => void;
  onOpenPost?: () => void;
  onPin?: () => Promise<void> | void;
}) {
  const [busy, setBusy] = useState(false);
  const [index, setIndex] = useState(0);
  const items = tile.items && tile.items.length > 0 ? tile.items : [{ url: tile.url, kind: tile.kind }];
  const album = Boolean(tile.album && items.length > 1);
  const tileIdx = tiles.findIndex((t) => t.key === tile.key);
  const hasPrevTile = !album && tileIdx > 0 && Boolean(onSelectTile);
  const hasNextTile = !album && tileIdx >= 0 && tileIdx < tiles.length - 1 && Boolean(onSelectTile);

  useEffect(() => {
    setIndex(0);
  }, [tile.key]);

  const viewerItems: MediaViewerItem[] = album
    ? items.map((item) => ({ url: item.url, kind: item.kind }))
    : tiles.length > 0
      ? tiles.map((entry) => ({ url: entry.url, kind: entry.kind }))
      : items.map((item) => ({ url: item.url, kind: item.kind }));
  const startIndex = album ? index : Math.max(0, tileIdx);

  const footer = (
    <div className="space-y-2">
      {album && (
        <div className="flex justify-center gap-1.5 pb-1">
          {items.map((item, itemIndex) => (
            <button
              key={`${item.url.slice(0, 24)}-${itemIndex}`}
              type="button"
              aria-label={`Foto ${itemIndex + 1}`}
              onClick={() => setIndex(itemIndex)}
              className={`h-1.5 rounded-full transition-all ${itemIndex === index ? 'w-5 bg-[#C17A4A]' : 'w-1.5 bg-[#f3ebe3]/28'}`}
            />
          ))}
        </div>
      )}
      {tile.body && <p className="text-sm leading-relaxed text-[#f3ebe3]/72">{tile.body}</p>}
      {(onOpenPost || (mine && onPin) || pinned) && (
        <div className="flex flex-wrap items-center gap-3">
          {pinned && (
            <span className="inline-flex items-center gap-1 text-[0.62rem] tracking-[0.14em] text-[#C17A4A]">
              <Pin className="h-3 w-3" strokeWidth={1.6} />
              FIJADO
            </span>
          )}
          {onOpenPost && (
            <button type="button" onClick={onOpenPost} className="text-[0.78rem] tracking-[0.06em] text-[#C17A4A]">
              Ver post original
            </button>
          )}
          {mine && onPin && (
            <button
              type="button"
              disabled={busy}
              className={`ml-auto text-[0.78rem] tracking-[0.06em] ${pinned ? 'text-[#C17A4A]' : 'text-[#f3ebe3]/55'}`}
              onClick={() => {
                if (busy) return;
                setBusy(true);
                Promise.resolve(onPin()).finally(() => setBusy(false));
              }}
            >
              <Pin className="mr-1 inline h-3.5 w-3.5" strokeWidth={1.5} />
              {pinned ? 'Quitar fijado' : 'Fijar'}
            </button>
          )}
        </div>
      )}
    </div>
  );

  if (album) {
    return (
      <MediaFullscreenViewer
        items={viewerItems}
        startIndex={index}
        label={tile.fans ? 'SOLO FANS' : 'ÁLBUM'}
        onClose={onClose}
        footer={footer}
        onIndexChange={setIndex}
      />
    );
  }

  return (
    <GalleryTileFullscreen
      items={viewerItems}
      startIndex={startIndex}
      label={tile.fans ? 'SOLO FANS' : tile.exclusive ? 'EXCLUSIVO' : 'GALERÍA'}
      onClose={onClose}
      footer={footer}
      onIndexChange={(next) => {
        const picked = tiles[next];
        if (picked && onSelectTile) onSelectTile(picked);
      }}
      canNavigate={Boolean(hasPrevTile || hasNextTile || tiles.length > 1)}
    />
  );
}

function GalleryTileFullscreen({
  items,
  startIndex,
  label,
  onClose,
  footer,
  onIndexChange,
  canNavigate,
}: {
  items: MediaViewerItem[];
  startIndex: number;
  label: string;
  onClose: () => void;
  footer?: React.ReactNode;
  onIndexChange: (index: number) => void;
  canNavigate: boolean;
}) {
  const [index, setIndex] = useState(startIndex);
  const touchX = useRef<number | null>(null);
  const current = items[Math.min(index, Math.max(0, items.length - 1))];
  useMediaViewerSession(onClose);

  useEffect(() => {
    setIndex(startIndex);
  }, [startIndex]);

  if (!current?.url) return null;

  const go = (next: number) => {
    const clamped = Math.min(items.length - 1, Math.max(0, next));
    setIndex(clamped);
    onIndexChange(clamped);
  };

  const sheet = (
    <div className="fixed inset-0 z-[140] flex flex-col bg-[#020814] text-[#f3ebe3]" role="dialog" aria-modal="true">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between px-3 pb-8 pt-[max(0.85rem,env(safe-area-inset-top))]"
        style={{ background: 'linear-gradient(180deg, rgba(2,8,20,0.88) 0%, transparent 100%)' }}
      >
        <div className="pointer-events-auto min-w-0 px-1">
          <p className="text-[0.68rem] tracking-[0.14em] text-[#C17A4A]/85">{label}</p>
          {items.length > 1 ? (
            <p className="mt-1 text-[0.68rem] text-[#f3ebe3]/76">{index + 1} / {items.length}</p>
          ) : (
            <p className="mt-1 text-[0.68rem] text-[#f3ebe3]/72">{current.kind === 'video' ? 'Video' : 'Foto'}</p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="pointer-events-auto rounded-full border border-[#b0947a]/35 bg-[#0c0c0c]/78 p-2.5 text-[#f3ebe3] shadow-[0_8px_20px_rgba(0,0,0,0.4)] backdrop-blur-md"
        >
          <X className="h-5 w-5" strokeWidth={1.7} />
        </button>
      </div>
      <div
        className="relative flex min-h-0 flex-1 items-center justify-center"
        onTouchStart={(event) => {
          touchX.current = event.changedTouches[0]?.clientX ?? null;
        }}
        onTouchEnd={(event) => {
          const start = touchX.current;
          touchX.current = null;
          if (start == null || !canNavigate || items.length < 2) return;
          const end = event.changedTouches[0]?.clientX ?? start;
          const delta = end - start;
          if (delta > 48) go(index - 1);
          if (delta < -48) go(index + 1);
        }}
      >
        {current.kind === 'video' ? (
          <video key={current.url} src={current.url} controls playsInline autoPlay className="h-full w-full bg-black object-contain" />
        ) : (
          <img key={current.url} src={current.url} alt="" className="h-full w-full object-contain" />
        )}
        {canNavigate && items.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Anterior"
              disabled={index <= 0}
              onClick={() => go(index - 1)}
              className="absolute left-2 z-10 rounded-full border border-[#b0947a]/35 bg-[#0c0c0c]/78 p-2.5 text-[#f3ebe3] disabled:opacity-25"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              aria-label="Siguiente"
              disabled={index >= items.length - 1}
              onClick={() => go(index + 1)}
              className="absolute right-2 z-10 rounded-full border border-[#b0947a]/35 bg-[#0c0c0c]/78 p-2.5 text-[#f3ebe3] disabled:opacity-25"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>
      {footer ? (
        <div className="shrink-0 border-t border-[#b0947a]/12 bg-[#0c0c0c]/92 px-4 pb-[max(0.85rem,env(safe-area-inset-bottom))] pt-3">
          {footer}
        </div>
      ) : (
        <div className="h-[max(0.4rem,env(safe-area-inset-bottom))]" />
      )}
    </div>
  );
  return typeof document !== 'undefined' ? createPortal(sheet, document.body) : sheet;
}

function GalleryAddSheet({
  fanClubEnabled = true,
  onClose,
  onPosted,
}: {
  fanClubEnabled?: boolean;
  onClose: () => void;
  onPosted: () => void;
}) {
  const [note, setNote] = useState('');
  const [okNote, setOkNote] = useState('');
  const [body, setBody] = useState('');
  const [media, setMedia] = useState<SwayPostMedia[]>([]);
  const [asAlbum, setAsAlbum] = useState(false);
  const [visibility, setVisibility] = useState<'public' | 'private' | 'fans' | 'exclusive'>('public');
  const [priceTokens, setPriceTokens] = useState(50);
  const [busy, setBusy] = useState(false);
  const [reading, setReading] = useState(false);
  const hasVideo = media.some((item) => item.kind === 'video');
  const photoCount = media.filter((item) => item.kind === 'image').length;
  const canAlbum = !hasVideo && photoCount === 2;
  const statusLabel = reading
    ? 'Leyendo archivo…'
    : hasVideo
      ? 'Listo · 1 vídeo'
      : photoCount === 0
        ? 'Elige fotos o un vídeo'
        : photoCount === 1
          ? '1 foto · puedes añadir otra o publicar'
          : asAlbum
            ? '2 fotos · se publicarán como álbum'
            : '2 fotos · sueltas o álbum';

  useEffect(() => {
    if (!canAlbum && asAlbum) setAsAlbum(false);
  }, [canAlbum, asAlbum]);

  const publish = async () => {
    if (busy || reading) return;
    if (media.length === 0) {
      setNote('Elige hasta 2 fotos o 1 vídeo ≤15 s.');
      setOkNote('');
      return;
    }
    if (hasVideo && photoCount > 0) {
      setNote('Fotos o vídeo, no los dos.');
      return;
    }
    if (hasVideo && media.length !== 1) {
      setNote('Exactamente 1 vídeo.');
      return;
    }
    const maxPhotos = visibility === 'fans' || visibility === 'exclusive' ? 3 : 2;
    if (photoCount > maxPhotos) {
      setNote(`Máximo ${maxPhotos} fotos.`);
      return;
    }
    if (asAlbum && photoCount !== 2) {
      setNote('Un álbum necesita exactamente 2 fotos.');
      return;
    }
    const text = body.trim();
    if (text.length > POST_BODY_MAX) {
      setNote(`El texto puede tener hasta ${POST_BODY_MAX} caracteres.`);
      return;
    }
    if (visibility === 'exclusive' && (!Number.isFinite(priceTokens) || priceTokens < 20 || priceTokens > 500)) {
      setNote('El precio del contenido exclusivo debe estar entre 20 y 500 tokens.');
      return;
    }
    setBusy(true);
    setNote('');
    setOkNote('Publicando en tu galería…');
    try {
      await swayApi.post({
        body: text.slice(0, POST_BODY_MAX),
        caption: text.slice(0, POST_BODY_MAX),
        media,
        visibility,
        priceTokens: visibility === 'exclusive' ? priceTokens : undefined,
        album: asAlbum && canAlbum,
      });
      setOkNote(asAlbum ? 'Álbum añadido.' : 'Medio añadido a la galería.');
      onPosted();
    } catch (err) {
      setOkNote('');
      setNote(err instanceof Error ? err.message : 'No se pudo añadir.');
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 px-3 py-5">
      <div className="max-h-[88dvh] w-full phl:max-h-[92dvh] max-w-md overflow-y-auto rounded-[1.4rem] border border-[#C17A4A]/25 bg-[linear-gradient(180deg,#102038_0%,#0c0c0c_48%,#120506_100%)] px-5 pb-6 pt-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[0.62rem] tracking-[0.2em] text-[#C17A4A]/85">GALERÍA</p>
            <h2 className="mt-1 font-sway text-[2.35rem] leading-none text-[#f3ebe3]">Añadir medios</h2>
            <p className="mt-2 max-w-[17rem] text-[0.74rem] leading-snug text-[#f3ebe3]/76">
              {visibility === 'fans' || visibility === 'exclusive'
                ? 'Máx. 3 fotos o 1 vídeo ≤60 s en contenido de pago. Sin mezclar.'
                : 'Máx. 2 fotos o 1 vídeo ≤15 s. Con dos fotos puedes marcar Álbum.'}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="rounded-full border border-[#b0947a]/28 p-2">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4 pb-4">
          <div className="rounded-[1.05rem] border border-[#C17A4A]/22 bg-[#C17A4A]/08 px-3.5 py-3">
            <p className="text-[0.58rem] tracking-[0.16em] text-[#C17A4A]/85">ESTADO</p>
            <p className="mt-1 text-[0.86rem] text-[#f3ebe3]/78">{statusLabel}</p>
          </div>

          <MediaSlots
            media={media}
            setMedia={setMedia}
            reading={reading}
            setReading={setReading}
            setNote={setNote}
            maxPhotos={visibility === 'fans' || visibility === 'exclusive' ? 3 : 2}
            maxVideoSeconds={visibility === 'fans' || visibility === 'exclusive' ? 60 : 15}
          />

          <div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <p className="text-[0.68rem] tracking-[0.14em] text-[#f3ebe3]/74">LEYENDA · OPCIONAL</p>
              <span className="tabular-nums text-[0.7rem] text-[#f3ebe3]/72">{body.length}/{POST_BODY_MAX}</span>
            </div>
            <textarea
              className="sway-field h-20 py-3"
              maxLength={POST_BODY_MAX}
              placeholder={hasVideo ? 'Leyenda corta del vídeo' : 'Leyenda corta de la foto'}
              value={body}
              onChange={(event) => setBody(event.target.value.slice(0, POST_BODY_MAX))}
            />
          </div>

          <VisibilityPick
            value={visibility}
            onChange={setVisibility}
            context="gallery"
            allowFans={fanClubEnabled}
            allowExclusive
            priceTokens={priceTokens}
            onPriceChange={setPriceTokens}
          />

          {canAlbum && (
            <button
              type="button"
              onClick={() => setAsAlbum((value) => !value)}
              className={`flex w-full items-center gap-3 rounded-[1.15rem] border px-3.5 py-3.5 text-left transition-colors ${
                asAlbum
                  ? 'border-[#C17A4A]/55 bg-[#C17A4A]/12'
                  : 'border-[#b0947a]/18 bg-black/25'
              }`}
            >
              <span className={`flex h-10 w-10 items-center justify-center rounded-xl border ${asAlbum ? 'border-[#C17A4A]/45 text-[#C17A4A]' : 'border-[#b0947a]/22 text-[#f3ebe3]/74'}`}>
                <Images className="h-4 w-4" strokeWidth={1.6} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-sway text-[1.2rem] leading-none text-[#f3ebe3]">Álbum</span>
                <span className="mt-1.5 block text-[0.72rem] leading-snug text-[#f3ebe3]/74">
                  Las dos fotos quedan juntas en la cuadrícula y se abren como un set.
                </span>
              </span>
              <span className={`h-5 w-5 shrink-0 rounded-full border ${asAlbum ? 'border-[#C17A4A] bg-[#C17A4A]' : 'border-[#b0947a]/35'}`} />
            </button>
          )}

          {note && <p className="rounded-xl border border-[#e0b08a]/25 bg-[#e0b08a]/08 px-3 py-2 text-sm text-[#e0b08a]">{note}</p>}
          {okNote && !note && <p className="rounded-xl border border-[#C17A4A]/25 bg-[#C17A4A]/08 px-3 py-2 text-sm text-[#C17A4A]/9">{okNote}</p>}

          <button
            type="button"
            className="sway-clay h-12 w-full rounded-2xl disabled:opacity-45"
            disabled={busy || reading || media.length === 0}
            onClick={() => void publish()}
          >
            {busy ? 'Publicando…' : reading ? 'Espera…' : asAlbum ? 'Publicar álbum' : 'Añadir a galería'}
          </button>
        </div>
      </div>
    </div>
  );
}

function normalizeSearch(value: string) {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim();
}

function ConnectionList({
  people,
  empty,
  onOpen,
  className = 'relative mt-5',
}: {
  people: { id: number; alias: string; photo: string }[];
  empty: string;
  onOpen: (id: number) => void;
  className?: string;
}) {
  const [query, setQuery] = useState('');
  const filtered = useMemo(() => {
    const needle = normalizeSearch(query);
    if (!needle) return people;
    return people.filter((person) => normalizeSearch(person.alias).includes(needle));
  }, [people, query]);

  if (people.length === 0) return <p className={`${className} text-sm text-[#f3ebe3]/72`}>{empty}</p>;

  return (
    <div className={className}>
      <div className="mb-3">
        <h2 className="font-sway text-[1.7rem] leading-none tracking-[0.01em] text-[#f3ebe3]">Conexiones</h2>
        <p className="mt-1 text-[0.72rem] leading-snug text-[#f3ebe3]/72">
          Busca por nombre solo entre quienes ya conectaste.
        </p>
      </div>
      <label className="relative mb-3 block">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#C17A4A]/55" strokeWidth={1.25} />
        <input
          className="sway-field sway-field-search"
          placeholder="Buscar conexión por nombre"
          value={query}
          autoComplete="off"
          inputMode="search"
          enterKeyHint="search"
          aria-label="Buscar conexión por nombre"
          onChange={(event) => setQuery(event.target.value)}
        />
        {query && (
          <button
            type="button"
            aria-label="Limpiar búsqueda"
            onClick={() => setQuery('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-[#f3ebe3]/74"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </label>
      <div className="space-y-2.5">
        {filtered.map((person) => (
          <button
            key={person.id}
            type="button"
            onClick={() => onOpen(person.id)}
            className="sway-card flex w-full items-center gap-3 rounded-[1.1rem] px-4 py-3 text-left"
          >
            <Face person={person} size="h-11 w-11" />
            <span className="font-sway text-[1.15rem] text-[#f3ebe3]">{person.alias}</span>
          </button>
        ))}
        {filtered.length === 0 && (
          <p className="px-1 py-4 text-center text-sm text-[#f3ebe3]/72">
            Ninguna conexión coincide con «{query.trim()}».
          </p>
        )}
      </div>
    </div>
  );
}

function InviteList({
  people,
  empty,
  onOpen,
  onResponded,
}: {
  people: { id: number; alias: string; photo: string }[];
  empty: string;
  onOpen: (id: number) => void;
  onResponded: () => void;
}) {
  const [busyId, setBusyId] = useState<number | null>(null);
  const respond = async (id: number, action: 'accept' | 'reject') => {
    if (busyId != null) return;
    setBusyId(id);
    try {
      if (action === 'accept') await swayApi.acceptConnect(id);
      else await swayApi.rejectConnect(id);
      onResponded();
    } catch {
      /* keep row */
    } finally {
      setBusyId(null);
    }
  };
  if (people.length === 0) return <p className="text-sm text-[#f3ebe3]/72">{empty}</p>;
  return (
    <div className="space-y-2.5">
      {people.map((person) => (
        <article key={person.id} className="sway-card rounded-[1.1rem] px-3.5 py-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onOpen(person.id)}
              className="shrink-0"
              aria-label={`Ver perfil limitado de ${person.alias}`}
            >
              <Face person={person} size="h-11 w-11" />
            </button>
            <button
              type="button"
              onClick={() => onOpen(person.id)}
              className="min-w-0 flex-1 text-left"
            >
              <span className="block truncate font-sway text-[1.15rem] leading-none text-[#f3ebe3]">{person.alias}</span>
              <span className="mt-1.5 block text-[0.72rem] text-[#c4a48a]/80">Quiere conectar · perfil limitado</span>
            </button>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={busyId === person.id}
              onClick={() => void respond(person.id, 'accept')}
              className="h-10 rounded-xl border border-[#6a9e7a]/70 bg-[#1a2a1e]/55 text-[0.8rem] tracking-[0.04em] text-[#a8d4b4] disabled:opacity-50"
            >
              {busyId === person.id ? '…' : 'Aceptar'}
            </button>
            <button
              type="button"
              disabled={busyId === person.id}
              onClick={() => void respond(person.id, 'reject')}
              className="h-10 rounded-xl border border-[#d49262]/55 bg-[#1c1816]/45 text-[0.8rem] tracking-[0.04em] text-[#e0b08a] disabled:opacity-50"
            >
              {busyId === person.id ? '…' : 'Rechazar'}
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}

function TasteTags({ person, showInterests = false }: { person: SwayPerson; showInterests?: boolean }) {
  const bond = bondLabel(person.bond);
  const rows: { title: string; tags: string[] }[] = [
    { title: 'Prácticas', tags: person.styles },
    { title: 'Relación', tags: bond ? [bond] : [] },
    { title: 'Acuerdos', tags: person.limits },
    { title: 'Lo que buscan', tags: person.seeks },
  ];
  if (showInterests && person.interests.length > 0) {
    rows.push({ title: 'Intereses', tags: person.interests });
  }
  const visible = rows.filter((row) => row.tags.length > 0);
  if (visible.length === 0) return null;
  return (
    <section className="relative mt-4 space-y-2.5">
      {visible.map((row) => (
        <div key={row.title}>
          <p className="sway-kicker">{row.title}</p>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {row.tags.map((tag) => (
              <span key={`${row.title}-${tag}`} className="sway-tag">{tag}</span>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}

const VISIBILITY_OPTIONS: { id: SeekGender; label: string }[] = [
  { id: 'parejas', label: 'Parejas' },
  { id: 'mujeres', label: 'Mujeres' },
  { id: 'hombres', label: 'Hombres' },
];

function TasteEditor({ person, onSaved, onCancel }: { person: SwayPerson; onSaved: (person: SwayPerson) => void; onCancel: () => void }) {
  const [styles, setStyles] = useState(person.styles);
  const [limits, setLimits] = useState(person.limits);
  const [interests, setInterests] = useState(person.interests);
  const [bond, setBond] = useState(person.bond);
  const [visibleTo, setVisibleTo] = useState<SeekGender[]>(() => {
    if (person.visibleTo?.length) return person.visibleTo;
    if (person.seekGenders?.length) return person.seekGenders;
    return VISIBILITY_OPTIONS.map((item) => item.id);
  });
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const toggle = (list: string[], value: string, setList: (next: string[]) => void) => setList(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  const allVisible = visibleTo.length === VISIBILITY_OPTIONS.length;
  const toggleVisible = (id: SeekGender) => {
    if (visibleTo.includes(id)) {
      if (visibleTo.length <= 1) return;
      setVisibleTo(visibleTo.filter((item) => item !== id));
      return;
    }
    setVisibleTo([...visibleTo, id]);
  };
  const save = async () => {
    setNote('');
    if (visibleTo.length === 0) {
      setNote('Elige al menos una opción de visibilidad.');
      return;
    }
    setBusy(true);
    try {
      const result = await swayApi.saveTaste({ styles, seeks: person.seeks, limits, interests, bond, visibleTo });
      onSaved(result.profile);
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="relative mt-4 space-y-3 rounded-[1.2rem] border border-[#b04a4e]/35 bg-[#2a0c10]/75 p-4">
      <p className="sway-kicker">Tus gustos</p>
      <div>
        <p className="text-[0.72rem] tracking-[0.04em] text-[#f3ebe3]/62">Mostrarme a</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setVisibleTo(allVisible ? ['parejas'] : VISIBILITY_OPTIONS.map((item) => item.id))}
            className={`sway-select rounded-full px-2.5 py-1 text-[0.78rem] ${allVisible ? 'sway-select-on' : ''}`}
          >
            Todos
          </button>
          {VISIBILITY_OPTIONS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => toggleVisible(item.id)}
              className={`sway-select rounded-full px-2.5 py-1 text-[0.78rem] ${visibleTo.includes(item.id) ? 'sway-select-on' : ''}`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
      <Choice
        title="Prácticas"
        options={
          person.profileType === 'pareja' || person.role === 'couple'
            ? [
                ...['Full Swap', 'Soft Swap', 'Tríos'].filter((item) => (PRACTICES as readonly string[]).includes(item)),
                ...PRACTICES.filter((item) => !['Full Swap', 'Soft Swap', 'Tríos'].includes(item)),
              ]
            : [
                ...PRACTICES.filter((item) => !['Full Swap', 'Soft Swap'].includes(item)),
                ...['Soft Swap', 'Full Swap'].filter((item) => (PRACTICES as readonly string[]).includes(item)),
              ]
        }
        selected={styles}
        onToggle={(value) => toggle(styles, value, setStyles)}
      />
      <Choice title="Relación" options={BONDS.map((item) => item.label)} selected={[bondLabel(bond)]} onToggle={(label) => setBond(BONDS.find((item) => item.label === label)?.id || bond)} />
      <Choice title="Acuerdos" options={[...LIMITS]} selected={limits} onToggle={(value) => toggle(limits, value, setLimits)} />
      <Choice title="Intereses" options={[...INTERESTS]} selected={interests} onToggle={(value) => toggle(interests, value, setInterests)} />
      {note && <p className="text-sm text-[#e0b08a]">{note}</p>}
      <div className="flex gap-2">
        <button type="button" disabled={busy} className="sway-clay h-11 flex-1 rounded-2xl disabled:opacity-50" onClick={save}>Guardar</button>
        <button type="button" className="sway-outline h-11 rounded-2xl px-4 text-sm" onClick={onCancel}>Cancelar</button>
      </div>
    </div>
  );
}

function Editor({ person, viewer, onSaved }: { person: SwayPerson; viewer: SwayPerson; onSaved: (person: SwayPerson) => void }) {
  const [alias, setAlias] = useState(person.alias);
  const [bio, setBio] = useState(person.bio);
  const [styles, setStyles] = useState(person.styles);
  const [seeks, setSeeks] = useState(person.seeks);
  const [limits, setLimits] = useState(person.limits);
  const [interests, setInterests] = useState(person.interests);
  const [bond, setBond] = useState(person.bond);
  const [verifiedApp, setVerifiedApp] = useState(person.verifiedApp);
  const [verifiedUsers, setVerifiedUsers] = useState(person.verifiedUsers);
  const [active, setActive] = useState(person.active);
  const [featured, setFeatured] = useState(Boolean(person.featured));
  const toggle = (list: string[], value: string, setList: (next: string[]) => void) => setList(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  const preview = viewer.id === person.id ? null : readAffinity(tasteOf(viewer), { role: person.role, seeks, styles, bond, limits, interests });
  const save = async () => {
    const result = await swayApi.saveProfile(person.id, { alias, bio, styles, seeks, limits, interests, bond, verifiedApp, verifiedUsers, active, featured });
    onSaved(result.profile);
  };
  return (
    <div className="relative mt-4 space-y-3 rounded-3xl border border-[#d49262]/40 bg-black/50 p-4">
      <p className="sway-kicker">Super usuario</p>
      <input className="sway-field" value={alias} onChange={(event) => setAlias(event.target.value)} />
      <textarea className="sway-field h-24 py-2" value={bio} onChange={(event) => setBio(event.target.value)} />
      <Choice title="Buscan" options={['Pareja', 'Hombre', 'Mujer']} selected={seeks} onToggle={(value) => toggle(seeks, value, setSeeks)} />
      <Choice
        title="Prácticas"
        options={
          person.profileType === 'pareja' || person.role === 'couple'
            ? [
                ...['Full Swap', 'Soft Swap', 'Tríos'].filter((item) => (PRACTICES as readonly string[]).includes(item)),
                ...PRACTICES.filter((item) => !['Full Swap', 'Soft Swap', 'Tríos'].includes(item)),
              ]
            : [
                ...PRACTICES.filter((item) => !['Full Swap', 'Soft Swap'].includes(item)),
                ...['Soft Swap', 'Full Swap'].filter((item) => (PRACTICES as readonly string[]).includes(item)),
              ]
        }
        selected={styles}
        onToggle={(value) => toggle(styles, value, setStyles)}
      />
      <Choice title="Relación" options={BONDS.map((item) => item.label)} selected={[bondLabel(bond)]} onToggle={(label) => setBond(BONDS.find((item) => item.label === label)?.id || bond)} />
      <Choice title="Acuerdos" options={[...LIMITS]} selected={limits} onToggle={(value) => toggle(limits, value, setLimits)} />
      <Choice title="Intereses" options={[...INTERESTS]} selected={interests} onToggle={(value) => toggle(interests, value, setInterests)} />
      {preview && <p className="text-sm text-[#d49262]">Con este cambio, la afinidad contigo queda en {preview.score}%.</p>}
      <label className="flex gap-2 text-sm"><input type="checkbox" checked={verifiedApp} onChange={(event) => setVerifiedApp(event.target.checked)} />Verificación azul, la de la app</label>
      <label className="flex gap-2 text-sm"><input type="checkbox" checked={verifiedUsers} onChange={(event) => setVerifiedUsers(event.target.checked)} />Verificación naranja, la de la sala</label>
      <label className="flex gap-2 text-sm"><input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} />Perfil activo</label>
      {person.profileKind === 'acompanante' && (
        <label className="flex gap-2 text-sm"><input type="checkbox" checked={featured} onChange={(event) => setFeatured(event.target.checked)} />Destacada (visibilidad pagada)</label>
      )}
      <button type="button" className="sway-clay h-11 w-full rounded-2xl" onClick={save}>Guardar</button>
    </div>
  );
}

function NotifyBell({ unread, onClick }: { unread: number; onClick: () => void }) {
  const count = Math.max(0, Math.min(99, Math.round(unread)));
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={count > 0 ? `Notificaciones, ${count} sin leer` : 'Notificaciones'}
      className="relative mt-1 flex h-11 w-11 items-center justify-center rounded-full border border-[#b0947a]/28 bg-[#1c1816]/55 text-[#f3ebe3]/75"
    >
      <Bell className="h-[1.15rem] w-[1.15rem]" strokeWidth={1.3} />
      {count > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex h-[1.05rem] min-w-[1.05rem] items-center justify-center rounded-full border border-[#2a1c14] bg-[#C17A4A] px-1 text-[0.58rem] font-medium tabular-nums leading-none text-[#16110d]">
          {count > 9 ? '9+' : count}
        </span>
      )}
    </button>
  );
}

function wantTypesSummary(types: SwayModelType[] | undefined) {
  if (!types?.length || types.length === MODEL_TYPES.length) return 'Todas';
  return MODEL_TYPES.filter((type) => types.includes(type)).map((type) => WANT_TYPE_LABELS[type]).join(' · ');
}

/** «Qué quiero ver»: Todas + Mujeres / Hombres / Parejas / Trans (multi-selección). */
function WantTypesPicker({ value, onChange }: { value: SwayModelType[]; onChange: (next: SwayModelType[]) => void }) {
  const all = value.length === MODEL_TYPES.length;
  const toggle = (type: SwayModelType) => {
    if (value.includes(type)) onChange(value.filter((item) => item !== type));
    else onChange(MODEL_TYPES.filter((item) => item === type || value.includes(item)));
  };
  return (
    <div className="grid grid-cols-2 gap-2 phl:grid-cols-4">
      <button
        type="button"
        onClick={() => onChange(all ? [] : [...MODEL_TYPES])}
        aria-pressed={all}
        className={`sway-chip col-span-2 h-11 text-[0.9rem] phl:col-span-4 phl:h-10 ${all ? 'sway-chip-on' : ''}`}
      >
        {all && <Check className="mr-1.5 h-3.5 w-3.5" strokeWidth={2} />}
        Todas
      </button>
      {MODEL_TYPES.map((type) => {
        const on = value.includes(type);
        return (
          <button
            key={type}
            type="button"
            onClick={() => toggle(type)}
            aria-pressed={on}
            className={`sway-chip h-11 text-[0.9rem] phl:h-10 ${on ? 'sway-chip-on' : ''}`}
          >
            {on && <Check className="mr-1.5 h-3.5 w-3.5" strokeWidth={2} />}
            {WANT_TYPE_LABELS[type]}
          </button>
        );
      })}
    </div>
  );
}

/** Primera vez en la app: elegir qué tipos de perfiles se muestran en Inicio. */
function WantTypesGate({ onSaved }: { onSaved: (profile: SwayPerson) => void }) {
  const [picked, setPicked] = useState<SwayModelType[]>([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const save = async () => {
    if (picked.length === 0) {
      setNote('Elige al menos una opción.');
      return;
    }
    setBusy(true);
    setNote('');
    try {
      const result = await swayApi.savePreferences(picked);
      onSaved(result.profile);
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="absolute inset-0 z-[60] flex items-end justify-center bg-[#0c0c0c]/70 px-4 pb-8 backdrop-blur-[3px] md:items-center md:pb-0 phl:items-center phl:py-2" role="dialog" aria-modal="true" aria-labelledby="want-types-title">
      <div className="w-full rounded-[1rem] border border-[#b0947a]/22 bg-[#16120f] px-5 py-6 shadow-[0_24px_60px_rgba(0,0,0,0.5)] md:max-w-lg md:rounded-[1.35rem] md:px-8 md:py-8 phl:max-h-[calc(100dvh-1rem)] phl:max-w-xl phl:overflow-y-auto phl:px-6 phl:py-4">
        <p className="text-[0.64rem] tracking-[0.18em] text-[#C17A4A]">PREFERENCIAS</p>
        <h2 id="want-types-title" className="mt-1.5 font-sway text-[1.75rem] leading-tight text-[#f3ebe3] phl:mt-1 phl:text-[1.5rem]">¿Qué quiero ver?</h2>
        <p className="mt-2 text-[0.8rem] leading-relaxed text-[#f3ebe3]/58 phl:mt-1">
          Elige qué perfiles quieres en tu Inicio. Puedes marcar varios y cambiarlo cuando quieras en Ajustes.
        </p>
        <div className="mt-5 phl:mt-3">
          <WantTypesPicker value={picked} onChange={setPicked} />
        </div>
        {note && <p className="mt-3 text-[0.78rem] text-[#e0b08a]">{note}</p>}
        <button
          type="button"
          disabled={busy || picked.length === 0}
          onClick={() => void save()}
          className="mt-5 phl:mt-3 phl:h-11 flex h-12 w-full items-center justify-center rounded-[0.8rem] bg-[#C17A4A] text-[0.95rem] font-medium text-[#16110d] disabled:opacity-45"
        >
          {busy ? 'Guardando…' : 'Continuar'}
        </button>
      </div>
    </div>
  );
}

function Feed({
  mode,
  viewer,
  onOpen,
  onCompose,
  onNotify,
  noticeUnread = 0,
  onOverlayChange,
  onMorePlanHoy,
}: {
  mode: Mode;
  viewer?: SwayPerson | null;
  onOpen: (id: number) => void;
  onCompose?: () => void;
  onNotify?: () => void;
  noticeUnread?: number;
  onOverlayChange?: (open: boolean) => void;
  onMorePlanHoy?: () => void;
}) {
  const hidePaid = viewer?.profileKind === 'cliente';
  const [tab, setTab] = useState<'para-ti' | 'siguiendo' | 'top' | 'importante' | 'eventos'>('para-ti');
  const [posts, setPosts] = useState<SwayPost[]>([]);
  const [events, setEvents] = useState<SwayEvent[]>([]);
  const [strip, setStrip] = useState<SwayPerson[]>([]);
  const [eventNote, setEventNote] = useState<{ id: number; text: string } | null>(null);
  const [askBusy, setAskBusy] = useState<number | null>(null);
  const [closeBusy, setCloseBusy] = useState<number | null>(null);
  const [eventSheet, setEventSheet] = useState(false);
  const [mediaViewerOpen, setMediaViewerOpen] = useState(false);
  const load = () =>
    swayApi.feed(tab, mode).then((data) => {
      const next = (data.posts || []).filter((post) => {
        if (hidePaid && (post.locked || post.visibility === 'fans' || post.visibility === 'exclusive')) return false;
        return (post.visibility || 'public') === 'public' || post.own;
      });
      setPosts(next);
      setEvents(data.events || []);
    });
  const wantKey = (viewer?.wantTypes || []).join(',');
  useEffect(() => { load().catch(() => undefined); }, [tab, mode, wantKey]);
  useEffect(() => { swayApi.strip().then((data) => setStrip(data.people)).catch(() => undefined); }, [wantKey]);
  useEffect(() => {
    onOverlayChange?.(eventSheet || mediaViewerOpen);
    return () => onOverlayChange?.(false);
  }, [eventSheet, mediaViewerOpen, onOverlayChange]);
  const askInfo = async (event: SwayEvent) => {
    if (askBusy || event.asked || event.mine || event.closed || event.full) return;
    setAskBusy(event.id);
    setEventNote(null);
    try {
      const result = await swayApi.askEvent(event.id);
      setEventNote({ id: event.id, text: result.message });
      await load();
    } catch (err) {
      setEventNote({ id: event.id, text: err instanceof Error ? err.message : 'No se pudo pedir información.' });
    } finally {
      setAskBusy(null);
    }
  };
  const toggleClose = async (event: SwayEvent) => {
    if (closeBusy || !event.mine) return;
    setCloseBusy(event.id);
    try {
      const result = await swayApi.closeEvent(event.id, !event.closed, mode);
      if (result.event) {
        setEvents((list) => list.map((item) => (item.id === result.event.id ? result.event : item)));
      } else {
        await load();
      }
    } catch {
      /* keep current */
    } finally {
      setCloseBusy(null);
    }
  };
  return (
    <div className="px-5 pb-28 pt-5 md:px-8 md:pb-14 md:pt-8 phl:px-6 phl:pb-8 phl:pt-3">
      <div className="mx-auto w-full max-w-[42rem] xl:grid xl:max-w-[70rem] xl:grid-cols-[minmax(0,42rem)_20rem] xl:justify-center xl:gap-12">
        <div className="min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div>
              <SexosferaHeaderBrand className="lg:hidden phl:hidden" />
              <h1 className="mt-1.5 font-sway text-[1.45rem] font-medium tracking-[0.04em] text-[#f3ebe3]/62 md:text-[2.4rem] md:leading-none md:text-[#f3ebe3] lg:mt-0 phl:mt-0 phl:text-[1.7rem] phl:leading-none phl:text-[#f3ebe3]">Inicio</h1>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <LanguageToggle variant="compact" />
              {onNotify && <NotifyBell unread={noticeUnread} onClick={onNotify} />}
            </div>
          </div>
          <div
            key={strip.length > 0 ? 'strip-ready' : 'strip-empty'}
            className="scrollbar-none mt-4 -mx-5 flex gap-3 overflow-x-auto px-5 pb-1 snap-x snap-mandatory md:-mx-8 md:mt-6 md:px-8 xl:hidden phl:-mx-6 phl:mt-3 phl:gap-2 phl:px-6"
          >
            {strip.map((person) => (
              <button
                key={person.id}
                type="button"
                onClick={() => onOpen(person.id)}
                className="sway-card w-[5rem] shrink-0 snap-start rounded-[1.15rem] px-2 py-3.5 text-center phl:flex phl:w-auto phl:max-w-[10.5rem] phl:items-center phl:gap-2 phl:rounded-full phl:py-1.5 phl:pl-1.5 phl:pr-3.5 phl:text-left"
              >
                <Face person={person} size="mx-auto h-14 w-14 phl:mx-0 phl:h-9 phl:w-9 phl:shrink-0" ringClass={person.featured ? 'sway-ring ring-2 ring-[#C17A4A]' : 'sway-ring'} />
                <span className="contents phl:block phl:min-w-0">
                  <p className="mt-2.5 truncate text-[11px] text-[#f3ebe3]/75 phl:mt-0 phl:text-[0.78rem]">{person.alias.split(' ')[0]}</p>
                  {person.featured ? (
                    <p className="mt-1 truncate text-[0.55rem] tracking-[0.1em] text-[#C17A4A] phl:mt-0.5">DESTACADA</p>
                  ) : (
                    <p className="mt-1 inline-flex items-center gap-1 truncate text-[0.55rem] tracking-[0.1em] text-[#9fe3b8]/90 phl:mt-0.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#3ddc84]" aria-hidden />
                      ACTIVA
                    </p>
                  )}
                </span>
              </button>
            ))}
            {onMorePlanHoy && (
              <button
                type="button"
                onClick={onMorePlanHoy}
                className="sway-card flex w-[5rem] shrink-0 snap-start flex-col items-center justify-center rounded-[1.15rem] border border-[#C17A4A]/35 px-2 py-3.5 text-center phl:w-auto phl:flex-row phl:gap-2 phl:rounded-full phl:py-1.5 phl:pl-1.5 phl:pr-3.5"
                aria-label="Ver más acompañantes en Explorar"
              >
                <span className="flex h-14 w-14 items-center justify-center phl:h-9 phl:w-9 rounded-full border border-[#C17A4A]/40 bg-[#1c1816]/55 text-[#C17A4A]">
                  <ChevronRight className="h-5 w-5" strokeWidth={1.7} />
                </span>
                <p className="mt-2.5 font-sway text-[0.95rem] leading-none text-[#f3ebe3] phl:mt-0">Más</p>
                <p className="mt-1 text-[0.55rem] tracking-[0.06em] text-[#C17A4A]/80 phl:hidden">Explorar</p>
              </button>
            )}
          </div>
          <div className="mt-5 flex gap-2 phl:mt-3">
            {([['para-ti', 'Para ti'], ['siguiendo', 'Siguiendo'], ['top', 'Top'], ['importante', 'Importante']] as const).map(([id, label]) => (
              <button key={id} type="button" onClick={() => setTab(id)} className={`sway-chip flex-1 px-1 text-[0.72rem] ${tab === id ? 'sway-chip-on' : ''}`}>
                {label}
              </button>
            ))}
          </div>
          {mode === 'super' && <AdminTokensPanel />}
          {mode === 'super' && <VerifyReviewQueue />}
          {mode === 'super' && <WhatsappReviewQueue />}
          {tab !== 'eventos' && onCompose && (
            <button
              type="button"
              onClick={onCompose}
              className="mt-5 flex w-full items-center gap-3 rounded-[1.15rem] border border-[#b0947a]/22 bg-[#1c1816]/45 px-4 py-3.5 text-left phl:mt-3 phl:py-2.5 transition-colors hover:border-[#C17A4A]/35"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-[0.95rem] text-[#f3ebe3]/55">¿Qué estás pensando?</span>
                <span className="mt-1 block text-[0.68rem] tracking-[0.04em] text-[#f3ebe3]/32">{POST_LIMIT_HINT}</span>
              </span>
              <span className="shrink-0 rounded-xl border border-[#C17A4A]/40 bg-[#C17A4A]/12 px-3 py-2 text-[0.72rem] tracking-[0.08em] text-[#C17A4A]">
                Abrir
              </span>
            </button>
          )}
          {tab === 'eventos' && (
            <div className="mt-5 space-y-3">
              <div className="sway-card rounded-[1.15rem] px-4 py-4">
                <p className="text-[0.62rem] tracking-[0.2em] text-[#C17A4A]/85">EVENTOS</p>
                <p className="mt-1.5 font-sway text-[1.65rem] leading-none text-[#f3ebe3]">Casas y encuentros</p>
                <p className="mt-2 text-[0.72rem] leading-snug text-[#f3ebe3]/58">
                  La dirección no se publica. «Me interesa» pide info; el anfitrión decide a quién responde.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEventSheet(true)}
                className="sway-clay flex h-[3.35rem] w-full items-center justify-center gap-2 rounded-2xl text-[1rem] tracking-[0.05em] shadow-[0_14px_30px_rgba(0,0,0,0.35)]"
              >
                <Plus className="h-4 w-4" strokeWidth={1.8} />
                Crear evento
              </button>
            </div>
          )}
          <div className="mt-5 space-y-4">
            {tab === 'eventos' && events.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                note={eventNote?.id === event.id ? eventNote.text : null}
                askBusy={askBusy === event.id}
                closeBusy={closeBusy === event.id}
                onAsk={() => void askInfo(event)}
                onToggleClose={() => void toggleClose(event)}
                onOpenHost={() => event.hostId && onOpen(event.hostId)}
                onOverlayChange={setMediaViewerOpen}
              />
            ))}
            {tab === 'eventos' && events.length === 0 && (
              <>
                <div className="rounded-[1.15rem] border border-[#C17A4A]/22 bg-[#1c1816]/40 px-4 py-3">
                  <p className="text-[0.62rem] tracking-[0.18em] text-[#C17A4A]/80">EJEMPLOS</p>
                  <p className="mt-1.5 text-[0.78rem] leading-snug text-[#f3ebe3]/74">
                    Así se ven publicados. Desaparecen cuando haya eventos reales.
                  </p>
                </div>
                {EXAMPLE_EVENTS.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    example
                    note={null}
                    askBusy={false}
                    closeBusy={false}
                    onAsk={() => undefined}
                    onToggleClose={() => undefined}
                    onOpenHost={() => undefined}
                    onOverlayChange={setMediaViewerOpen}
                  />
                ))}
              </>
            )}
            {tab !== 'eventos' && posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                onChange={(next) => setPosts((list) => list.map((item) => (item.id === next.id ? next : item)))}
                onRemove={(postId) => setPosts((list) => list.filter((item) => item.id !== postId))}
                onHideAuthor={(authorId) => setPosts((list) => list.filter((item) => item.author.id !== authorId))}
                onOpen={() => onOpen(post.author.id)}
                onOverlayChange={setMediaViewerOpen}
              />
            ))}
            {tab !== 'eventos' && posts.length === 0 && (
              <EmptyPublish
                title="Todavía no hay posts"
                hint={
                  tab === 'importante'
                    ? 'Aquí ves solo los avisos de la cuenta oficial de Scortsway.'
                    : tab === 'siguiendo'
                    ? 'Sigue a acompañantes desde su post o su perfil y sus publicaciones llegan aquí.'
                    : (viewer?.wantTypes?.length || MODEL_TYPES.length) < MODEL_TYPES.length
                      ? `Estás viendo: ${wantTypesSummary(viewer?.wantTypes)}. Puedes ampliarlo en Ajustes › Qué quiero ver.`
                      : onCompose
                      ? 'Sé la primera en publicar algo.'
                      : 'Cuando las acompañantes publiquen, lo verás aquí.'
                }
                cta={onCompose ? 'Publicar' : undefined}
                onCta={onCompose}
              />
            )}
          </div>
        </div>
        <aside className="hidden xl:block" aria-label="Destacadas y activas">
          <div className="sticky top-8 space-y-4 pt-1">
            <div className="sway-card rounded-[1.15rem] px-4 pb-3 pt-4">
              <p className="text-[0.62rem] tracking-[0.18em] text-[#C17A4A]/85">AHORA EN SCORTSWAY</p>
              <p className="mt-1 font-sway text-[1.45rem] leading-tight text-[#f3ebe3]">Destacadas y activas</p>
              <div className="mt-3 space-y-0.5">
                {strip.length === 0 && <p className="py-3 text-[0.8rem] text-[#f3ebe3]/72">Nadie activo por ahora.</p>}
                {strip.slice(0, 8).map((person) => (
                  <button
                    key={person.id}
                    type="button"
                    onClick={() => onOpen(person.id)}
                    className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-[0.75rem] px-2 py-2 text-left transition-colors hover:bg-white/[0.04]"
                  >
                    <Face person={person} size="h-11 w-11" ringClass={person.featured ? 'sway-ring ring-2 ring-[#C17A4A]' : 'sway-ring'} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-sway text-[1.08rem] leading-tight text-[#f3ebe3]">{person.alias}</span>
                      <span className="mt-0.5 block truncate text-[0.7rem] text-[#f3ebe3]/58">{person.city || 'Sin ciudad'}</span>
                    </span>
                    {person.featured ? (
                      <span className="shrink-0 text-[0.55rem] tracking-[0.12em] text-[#C17A4A]">DESTACADA</span>
                    ) : (
                      <span className="inline-flex shrink-0 items-center gap-1 text-[0.55rem] tracking-[0.12em] text-[#9fe3b8]/90">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#3ddc84]" aria-hidden />
                        ACTIVA
                      </span>
                    )}
                  </button>
                ))}
              </div>
              {onMorePlanHoy && (
                <button
                  type="button"
                  onClick={onMorePlanHoy}
                  className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-[0.7rem] border border-[#C17A4A]/35 py-2.5 text-[0.82rem] text-[#f0c9a6] transition-colors hover:bg-[#C17A4A]/10"
                >
                  Ver más en Explorar
                  <ChevronRight className="h-4 w-4" strokeWidth={1.7} />
                </button>
              )}
            </div>
            {onCompose && (
              <button
                type="button"
                onClick={onCompose}
                className="sway-clay flex h-12 w-full items-center justify-center gap-2 rounded-[0.9rem] text-[0.95rem] tracking-[0.03em] shadow-[0_14px_30px_rgba(0,0,0,0.35)] transition-transform hover:-translate-y-px"
              >
                <Plus className="h-4 w-4" strokeWidth={1.8} />
                Publicar
              </button>
            )}
            <p className="px-1 text-[0.68rem] leading-relaxed text-[#f3ebe3]/32">
              Scortsway · Privado y discreto · Solo +18. Tu ubicación nunca se publica.
            </p>
          </div>
        </aside>
      </div>
      {eventSheet && (
        <EventCompose
          mode={mode}
          onClose={() => setEventSheet(false)}
          onCreated={() => {
            setEventSheet(false);
            setTab('eventos');
            load().catch(() => undefined);
          }}
        />
      )}
    </div>
  );
}

function postMediaList(post: SwayPost): SwayPostMedia[] {
  if (post.media && post.media.length > 0) return post.media;
  if (post.mediaUrl && (post.mediaKind === 'image' || post.mediaKind === 'video')) {
    return [{ url: post.mediaUrl, kind: post.mediaKind }];
  }
  return [];
}

function PostCard({
  post,
  onChange,
  onRemove,
  onHideAuthor,
  onOpen,
  onUnlockFan,
  onOverlayChange,
}: {
  post: SwayPost;
  onChange: (post: SwayPost) => void;
  onRemove?: (id: number) => void;
  onHideAuthor?: (authorId: number) => void;
  onOpen?: () => void;
  onUnlockFan?: () => void;
  onOverlayChange?: (open: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuNote, setMenuNote] = useState('');
  const [menuPos, setMenuPos] = useState<{ top: number; right: number } | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [exclusiveOpen, setExclusiveOpen] = useState(false);
  const [walletOpen, setWalletOpen] = useState(false);
  const [viewerAt, setViewerAt] = useState<number | null>(null);
  const [following, setFollowing] = useState(Boolean(post.author.following));
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const own = Boolean(post.own);
  const media = postMediaList(post);
  const community = Boolean(post.author.verifiedUsers) || (post.author.communityCount || 0) > 0;

  const openMenu = () => {
    const node = menuBtnRef.current;
    if (!node) {
      setMenuOpen(true);
      return;
    }
    const rect = node.getBoundingClientRect();
    const width = 216;
    const estimatedHeight = 220;
    const right = Math.max(8, window.innerWidth - rect.right);
    let top = rect.bottom + 6;
    if (top + estimatedHeight > window.innerHeight - 12) {
      top = Math.max(12, rect.top - estimatedHeight - 6);
    }
    setMenuPos({ top, right });
    setMenuNote('');
    setMenuOpen(true);
  };

  useEffect(() => {
    if (!menuOpen) return;
    const close = () => setMenuOpen(false);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
      window.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);
  useEffect(() => {
    onOverlayChange?.(viewerAt != null);
    return () => onOverlayChange?.(false);
  }, [viewerAt, onOverlayChange]);
  const react = (kind: 'like' | 'dislike') => swayApi.react(post.id, kind).then((data) => onChange(data.post)).catch((err) => {
    if (err instanceof Error && (err.message.includes('Regístrate') || err.message.includes('Crea tu cuenta') || err.message.includes('crea tu cuenta'))) askGuestAccount();
  });
  const toggleSave = () => {
    const call = post.saved ? swayApi.unsavePost(post.id) : swayApi.savePost(post.id);
    return call.then((data) => onChange(data.post)).catch((err) => {
      if (err instanceof Error && (err.message.includes('Regístrate') || err.message.includes('Crea tu cuenta') || err.message.includes('crea tu cuenta'))) askGuestAccount();
    });
  };
  const [replyTo, setReplyTo] = useState<{ id: number; alias: string } | null>(null);
  const [commentNote, setCommentNote] = useState('');
  const send = async () => {
    if (!text.trim() || busy) return;
    if (own && !replyTo) {
      setCommentNote('Toca «Responder» en un comentario para contestarle.');
      return;
    }
    setBusy(true);
    setCommentNote('');
    try {
      const data = await swayApi.comment(post.id, text.trim(), own ? replyTo?.id : undefined);
      onChange(data.post);
      setText('');
    } catch (err) {
      setCommentNote(err instanceof Error ? err.message : 'No se pudo enviar.');
    } finally {
      setBusy(false);
    }
  };
  const pin = async () => {
    if (busy || !own) return;
    setBusy(true);
    try {
      const data = await swayApi.pinPost(post.id, !post.pinned);
      onChange(data.post);
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    if (busy || !own) return;
    setBusy(true);
    try {
      await swayApi.deletePost(post.id);
      onRemove?.(post.id);
    } finally {
      setBusy(false);
    }
  };
  const runMenu = async (action: 'hide' | 'follow' | 'block' | 'report') => {
    if (busy || own) return;
    if (action !== 'follow') {
      try {
        const me = await swayApi.me();
        if (me.profile.userLevel === 'fantasma') {
          setMenuOpen(false);
          askGuestAccount();
          return;
        }
      } catch {
        /* ignore */
      }
    }
    setBusy(true);
    setMenuNote('');
    try {
      if (action === 'hide') {
        await swayApi.hidePost(post.id);
        setMenuOpen(false);
        onRemove?.(post.id);
        return;
      }
      if (action === 'follow') {
        if (following) {
          await swayApi.unfollow(post.author.id);
          setFollowing(false);
          setMenuNote('Dejaste de seguir.');
        } else {
          await swayApi.follow(post.author.id);
          setFollowing(true);
          setMenuNote('Ahora sigues a esta persona.');
        }
        onChange({
          ...post,
          author: { ...post.author, following: !following },
        });
        return;
      }
      if (action === 'block') {
        await swayApi.blockUser(post.author.id);
        setMenuOpen(false);
        onHideAuthor?.(post.author.id);
        return;
      }
      await swayApi.reportPost(post.id);
      setMenuOpen(false);
      onRemove?.(post.id);
    } catch (err) {
      setMenuNote(err instanceof Error ? err.message : 'No se pudo completar.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <article className="sway-card relative overflow-hidden rounded-[1.2rem] pb-2.5 pt-4">
      <div className="flex items-start gap-3 px-4">
        <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <Face person={post.author} size="h-10 w-10" />
          <span className="min-w-0">
            <span className="flex min-w-0 items-center gap-1.5">
              <span className={`truncate text-[0.95rem] ${nickToneClass(post.author.nickTone) || 'text-[#f3ebe3]'}`}>{post.author.alias}</span>
              {post.author.verifiedApp && (
                <span className="sway-verify sway-verify-official shrink-0" title="Verificado">
                  <BadgeCheck className="sway-verify-check" strokeWidth={1.35} />
                </span>
              )}
              {community && (
                <span className="sway-verify sway-verify-community shrink-0" title="Conocido por la comunidad">
                  <Users className="sway-verify-check" strokeWidth={1.35} />
                </span>
              )}
            </span>
            {post.author.city && (
              <span className="mt-0.5 block text-[0.74rem] text-[#f3ebe3]/58">{cityName(post.author.city)}</span>
            )}
          </span>
        </button>
        <div className="flex shrink-0 items-start gap-1.5">
          {post.visibility === 'fans' && (
            <span className="inline-flex items-center gap-1 rounded-md border border-[#C17A4A]/50 bg-[#241c18]/80 px-2 py-1 text-[0.65rem] tracking-[0.1em] text-[#e0b08a]">
              <Crown className="h-3 w-3" strokeWidth={1.8} />
              SOLO FANS
            </span>
          )}
          {post.visibility === 'exclusive' && (
            <span className="inline-flex items-center gap-1 rounded-md border border-[#C17A4A]/50 bg-[#241c18]/80 px-2 py-1 text-[0.65rem] tracking-[0.1em] text-[#e0b08a]">
              <Lock className="h-3 w-3" strokeWidth={1.8} />
              EXCLUSIVO{post.priceTokens ? ` · ${post.priceTokens}t` : ''}
            </span>
          )}
          {post.visibility === 'private' && (
            <span className="inline-flex items-center gap-1 rounded-md border border-[#b0947a]/35 bg-[#0e203b]/80 px-2 py-1 text-[0.65rem] tracking-[0.1em] text-[#c8d8ee]">
              PRIVADO
            </span>
          )}
          {post.pinned && (
            <span className="inline-flex items-center gap-1 rounded-md border border-[#C17A4A]/55 bg-[#C17A4A]/12 px-2.5 py-1 text-[0.68rem] tracking-[0.14em] text-[#C17A4A]">
              <Pin className="h-3.5 w-3.5" strokeWidth={1.7} fill="currentColor" fillOpacity={0.35} />
              FIJADO
            </span>
          )}
          {!own && (
            <button
              ref={menuBtnRef}
              type="button"
              aria-label="Más opciones"
              aria-expanded={menuOpen}
              onClick={() => {
                if (menuOpen) setMenuOpen(false);
                else openMenu();
              }}
              className="rounded-full p-1.5 text-[#f3ebe3]/55 hover:bg-white/5 hover:text-[#f3ebe3]/85"
            >
              <MoreHorizontal className="h-4 w-4" strokeWidth={1.6} />
            </button>
          )}
        </div>
      </div>
      {menuOpen &&
        !own &&
        menuPos &&
        createPortal(
          <>
            <button
              type="button"
              aria-label="Cerrar menú"
              className="fixed inset-0 z-[70] cursor-default bg-transparent"
              onClick={() => setMenuOpen(false)}
            />
            <div
              className="fixed z-[71] w-[13.5rem] overflow-hidden rounded-[0.95rem] border border-[#b0947a]/25 bg-[#12100e] shadow-[0_12px_28px_rgba(2,8,20,0.45)]"
              style={{ top: menuPos.top, right: menuPos.right }}
              role="menu"
            >
              <button
                type="button"
                disabled={busy}
                onClick={() => void runMenu('hide')}
                className="block w-full border-b border-[#b0947a]/12 px-3.5 py-2.5 text-left text-[0.78rem] text-[#f3ebe3]/88 disabled:opacity-50"
              >
                No me interesa este post
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void runMenu('follow')}
                className="block w-full border-b border-[#b0947a]/12 px-3.5 py-2.5 text-left text-[0.78rem] text-[#f3ebe3]/88 disabled:opacity-50"
              >
                {following ? 'Dejar de seguir' : 'Seguir'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void runMenu('block')}
                className="block w-full border-b border-[#b0947a]/12 px-3.5 py-2.5 text-left text-[0.78rem] text-[#f3ebe3]/88 disabled:opacity-50"
              >
                Bloquear
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void runMenu('report')}
                className="block w-full px-3.5 py-2.5 text-left text-[0.78rem] text-[#e0b08a] disabled:opacity-50"
              >
                Denunciar post
              </button>
              {menuNote && <p className="border-t border-[#b0947a]/12 px-3.5 py-2 text-[0.68rem] text-[#c4a48a]">{menuNote}</p>}
            </div>
          </>,
          document.body
        )}
      {post.locked ? (
        <div className="relative mx-3 mt-3 flex min-h-[17rem] items-center justify-center overflow-hidden rounded-[1rem] border border-[#C17A4A]/30 bg-[#163159] px-4 py-6 text-center">
          {post.previewUrl && (
            <img
              src={post.previewUrl}
              alt=""
              className="pointer-events-none absolute inset-0 h-full w-full scale-115 object-cover blur-[18px] brightness-95"
            />
          )}
          <div className="pointer-events-none absolute inset-0 bg-[#0c0c0c]/25" />
          <div className="relative max-w-[17rem] rounded-[1rem] bg-[#12100e]/55 px-4 py-4 backdrop-blur-md">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-[0.65rem] border border-[#C17A4A]/40 bg-[#C17A4A]/15 text-[#f0c9a6]">
              <Lock className="h-4 w-4" strokeWidth={1.8} />
            </div>
            <p className="mt-2.5 font-sway text-[1.25rem] leading-tight text-white">
              {post.visibility === 'exclusive' ? 'Contenido exclusivo' : post.visibility === 'private' ? 'Contenido privado' : 'Contenido Solo Fans'}
            </p>
            <p className="mt-1.5 text-[0.8rem] leading-relaxed text-[#f3ebe3]/88">
              {post.visibility === 'exclusive'
                ? `Desbloqueo permanente por ${post.priceTokens || 50} tokens${post.listPriceTokens && post.listPriceTokens > (post.priceTokens || 0) ? ` (antes ${post.listPriceTokens})` : ''}.`
                : post.visibility === 'private'
                  ? 'Para ver este contenido privado necesitas una cuenta.'
                  : `Club de fans de ${post.author.alias}: ${post.author.fanClubPrice || 150} tokens por 30 días.`}
            </p>
            <button
              type="button"
              onClick={() => {
                if (post.commentLock === 'ghost') {
                  askGuestAccount(post.visibility === 'exclusive' || post.visibility === 'fans' ? 'paid' : 'account');
                  return;
                }
                if (post.visibility === 'exclusive') {
                  setExclusiveOpen(true);
                  return;
                }
                (onUnlockFan || onOpen)?.();
              }}
              className="mt-4 inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#C17A4A] px-4 text-[0.86rem] font-medium text-white shadow-[0_6px_18px_rgba(193,122,74,0.4)]"
            >
              {post.visibility === 'exclusive' ? (
                <>
                  <Lock className="h-3.5 w-3.5" strokeWidth={1.8} />
                  Desbloquear · {post.priceTokens || 50} tokens
                </>
              ) : post.visibility === 'private' ? (
                <>
                  <Lock className="h-3.5 w-3.5" strokeWidth={1.8} />
                  Crear cuenta
                </>
              ) : (
                <>
                  <Crown className="h-3.5 w-3.5" strokeWidth={1.8} />
                  Club de fans · {post.author.fanClubPrice || 150} tokens
                </>
              )}
            </button>
          </div>
        </div>
      ) : null}
      {exclusiveOpen && (
        <ExclusiveUnlockModal
          post={post}
          onClose={() => setExclusiveOpen(false)}
          onBuyTokens={() => {
            setExclusiveOpen(false);
            setWalletOpen(true);
          }}
          onUnlocked={(updated) => {
            onChange(updated);
            setExclusiveOpen(false);
          }}
        />
      )}
      {walletOpen && <TokenWalletModal onClose={() => setWalletOpen(false)} />}
      {viewerAt != null && !post.locked && media.length > 0 && (
        <MediaFullscreenViewer
          items={media}
          startIndex={viewerAt}
          onClose={() => setViewerAt(null)}
        />
      )}
      {!post.locked && media.length === 1 && media[0].kind === 'image' && (
        <button type="button" onClick={() => setViewerAt(0)} className="relative mt-3 block w-full px-2 text-left" aria-label="Ver foto a pantalla completa">
          <img src={media[0].url} alt="" className="max-h-[34rem] phl:max-h-[78dvh] w-full rounded-[0.85rem] bg-[#071120] object-contain" />
          {post.pinned && (
            <span className="absolute left-3 top-2.5 inline-flex items-center gap-1 rounded-md bg-[#0c0c0c]/78 px-2 py-1 text-[0.62rem] tracking-[0.14em] text-[#C17A4A]">
              <Pin className="h-3 w-3" strokeWidth={1.6} />
              FIJADO
            </span>
          )}
        </button>
      )}
      {!post.locked && media.length === 1 && media[0].kind === 'video' && (
        <button type="button" onClick={() => setViewerAt(0)} className="relative mt-3 block w-full px-2 text-left" aria-label="Reproducir video a pantalla completa">
          <video src={media[0].url} muted playsInline preload="metadata" className="pointer-events-none max-h-[32rem] w-full rounded-[0.85rem] bg-black object-contain" />
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="rounded-full border border-[#C17A4A]/45 bg-[#0c0c0c]/72 p-3 text-[#C17A4A] shadow-[0_8px_18px_rgba(0,0,0,0.35)]">
              <Play className="h-5 w-5" fill="currentColor" strokeWidth={1.2} />
            </span>
          </span>
          {post.pinned && (
            <span className="absolute left-3 top-2.5 inline-flex items-center gap-1 rounded-md bg-[#0c0c0c]/78 px-2 py-1 text-[0.62rem] tracking-[0.14em] text-[#C17A4A]">
              <Pin className="h-3 w-3" strokeWidth={1.6} />
              FIJADO
            </span>
          )}
        </button>
      )}
      {!post.locked && media.length > 1 && (
        <div className="relative mt-3 flex snap-x snap-mandatory gap-2 overflow-x-auto px-3 pb-1">
          {media.map((item, index) => (
            <button
              key={`${index}-${item.url.slice(0, 24)}`}
              type="button"
              onClick={() => setViewerAt(index)}
              className="relative w-[88%] shrink-0 snap-center text-left"
              aria-label={item.kind === 'video' ? 'Reproducir video a pantalla completa' : 'Ver foto a pantalla completa'}
            >
              {item.kind === 'video' ? (
                <>
                  <video src={item.url} muted playsInline preload="metadata" className="pointer-events-none max-h-[30rem] phl:max-h-[78dvh] w-full rounded-[0.85rem] bg-black object-contain" />
                  <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <span className="rounded-full border border-[#C17A4A]/45 bg-[#0c0c0c]/72 p-3 text-[#C17A4A]">
                      <Play className="h-5 w-5" fill="currentColor" strokeWidth={1.2} />
                    </span>
                  </span>
                </>
              ) : (
                <img
                  src={item.url}
                  alt=""
                  className="max-h-[30rem] phl:max-h-[78dvh] w-full rounded-[0.85rem] bg-[#071120] object-contain"
                />
              )}
            </button>
          ))}
          {post.pinned && (
            <span className="absolute left-3 top-2.5 inline-flex items-center gap-1 rounded-md bg-[#0c0c0c]/78 px-2 py-1 text-[0.62rem] tracking-[0.14em] text-[#C17A4A]">
              <Pin className="h-3 w-3" strokeWidth={1.6} />
              FIJADO
            </span>
          )}
        </div>
      )}
      {post.body && <p className="mt-2.5 px-4 text-sm leading-relaxed text-[#f3ebe3]/74">{post.body}</p>}
      {post.visibility === 'private' && <p className="mt-1.5 px-4 text-[0.72rem] tracking-[0.14em] text-[#C17A4A]/80">PRIVADO</p>}
      <div className="mt-2 flex flex-nowrap items-center gap-1.5 overflow-x-auto px-3 text-[0.72rem] leading-none text-[#f3ebe3]/55 scrollbar-none">
        <button
          type="button"
          onClick={() => react('like')}
          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1.5 ${post.mine === 'like' ? 'text-[#C17A4A]' : ''}`}
        >
          <ThumbsUp className="h-3.5 w-3.5" strokeWidth={1.4} />
          Me gusta{typeof post.likes === 'number' ? ` · ${post.likes}` : ''}
        </button>
        <button
          type="button"
          onClick={() => react('dislike')}
          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1.5 ${post.mine === 'dislike' ? 'text-[#e0b08a]' : ''}`}
        >
          <ThumbsDown className="h-3.5 w-3.5" strokeWidth={1.4} />
          No me gusta{own && typeof post.dislikes === 'number' ? ` · ${post.dislikes}` : ''}
        </button>
        <button type="button" onClick={() => setOpen((value) => !value)} className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1.5">
          <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.4} />
          {post.comments.length}
        </button>
        {!own && (
          <button
            type="button"
            onClick={() => void toggleSave()}
            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1.5 ${post.saved ? 'text-[#C17A4A]' : ''}`}
            aria-pressed={Boolean(post.saved)}
          >
            <Bookmark
              className="h-3.5 w-3.5"
              strokeWidth={1.4}
              fill={post.saved ? 'currentColor' : 'none'}
              fillOpacity={post.saved ? 0.35 : undefined}
            />
            {post.saved ? 'Guardado' : 'Guardar'}
          </button>
        )}
        {own && (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={pin}
              className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1.5 ${post.pinned ? 'text-[#C17A4A]' : ''}`}
            >
              <Pin className="h-3.5 w-3.5" strokeWidth={1.4} />
              {post.pinned ? 'Quitar' : 'Fijar'}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={remove}
              className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1.5 text-[#e0b08a]/80"
            >
              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.4} />
              Borrar
            </button>
          </>
        )}
      </div>
      {open && (
        <div className="mt-2 space-y-2 px-4">
          <p className="text-[0.66rem] tracking-[0.04em] text-[#f3ebe3]/38">
            {own
              ? post.commentRule === 'fans'
                ? 'Solo tus fans activos pueden comentar. Cada uno ve solo su comentario y tu respuesta.'
                : 'Comentan los usuarios registrados. Cada persona solo ve su comentario y tu respuesta.'
              : `Solo tú y ${post.author.alias} ven esta conversación.`}
          </p>
          {post.comments.map((comment) => (
            <CommentLine
              key={comment.id}
              comment={comment}
              own={own}
              selected={replyTo?.id === comment.authorId}
              onReply={() => comment.authorId && setReplyTo({ id: comment.authorId, alias: comment.alias })}
            />
          ))}
          {own && replyTo && (
            <p className="flex items-center gap-2 text-[0.7rem] text-[#C17A4A]">
              Respondiendo a {replyTo.alias}
              <button type="button" className="text-[#f3ebe3]/74" onClick={() => setReplyTo(null)}>Cancelar</button>
            </p>
          )}
          {!own && post.canComment === false && (
            post.commentLock === 'ghost' ? (
              <p className="flex items-center gap-1.5 text-[0.74rem] text-[#e0b08a]">
                <Lock className="h-3.5 w-3.5" strokeWidth={1.7} />
                Para comentar necesitas una cuenta.
                <button type="button" className="ml-1 text-[#C17A4A]" onClick={() => askGuestAccount()}>Crear cuenta</button>
              </p>
            ) : post.commentLock === 'membership' ? (
              <p className="flex items-center gap-1.5 text-[0.74rem] text-[#e0b08a]">
                <Crown className="h-3.5 w-3.5" strokeWidth={1.7} />
                Para comentar necesitas una cuenta registrada.
              </p>
            ) : (
              <p className="flex items-center gap-1.5 text-[0.74rem] text-[#e0b08a]">
                <Crown className="h-3.5 w-3.5" strokeWidth={1.7} />
                Desbloquea este contenido para comentar.
              </p>
            )
          )}
          {(own ? post.comments.length > 0 : post.canComment !== false) && (
            <div className="flex gap-2">
              <input
                className="sway-field"
                value={text}
                maxLength={180}
                onChange={(event) => setText(event.target.value)}
                placeholder={own ? (replyTo ? `Responder a ${replyTo.alias}` : 'Elige un comentario') : 'Comentario privado'}
              />
              <button type="button" disabled={busy} className="text-sm text-[#C17A4A] disabled:opacity-50" onClick={send}>Enviar</button>
            </div>
          )}
          {commentNote && <p className="text-[0.72rem] text-[#e0b08a]">{commentNote}</p>}
        </div>
      )}
    </article>
  );
}

function CommentLine({
  comment,
  own,
  selected,
  onReply,
}: {
  comment: SwayComment;
  own: boolean;
  selected: boolean;
  onReply: () => void;
}) {
  const who = comment.mine ? 'Tú' : comment.alias;
  const target = comment.fromAuthor && comment.replyAlias && own ? ` → ${comment.replyAlias}` : '';
  const badge = comment.fromAuthor ? null : comment.badge;
  const tierRing = badge === 'diamante' || badge === 'platino' || badge === 'oro' ? `sway-comment-${badge}` : '';
  return (
    <div className={`text-sm ${comment.fromAuthor ? 'ml-4 border-l border-[#C17A4A]/35 pl-2.5' : ''} ${tierRing} ${comment.featured ? 'rounded-[0.6rem] border border-[#C17A4A]/35 bg-[#C17A4A]/8 px-2 py-1.5' : ''}`}>
      <p className="text-[#f3ebe3]/62">
        <span className={comment.fromAuthor ? 'text-[#e0b08a]' : 'text-[#f3ebe3]'}>{who}{target}</span>
        {badge && badge !== 'registrado' && <MemberBadgeChip badge={badge} compact className="mx-1.5 align-middle" />}
        <span className={comment.fromAuthor ? 'text-[#e0b08a]' : 'text-[#f3ebe3]'}>{badge && badge !== 'registrado' ? '' : '. '}</span>
        {comment.body}
      </p>
      {own && !comment.fromAuthor && (
        <button type="button" onClick={onReply} className={`mt-0.5 text-[0.68rem] ${selected ? 'text-[#C17A4A]' : 'text-[#f3ebe3]/72'}`}>
          Responder
        </button>
      )}
    </div>
  );
}

function DeliveryTicks({ delivery, mine }: { delivery: SwayMessage['delivery']; mine: boolean }) {
  if (!mine) return null;
  const tone = delivery === 'seen' ? 'text-[#c48978]' : 'text-[#f3ebe3]/76';
  if (delivery === 'sent') return <Check className={`ml-auto h-3 w-3 ${tone}`} strokeWidth={2.2} aria-label="Enviado" />;
  return <CheckCheck className={`ml-auto h-3.5 w-3.5 ${tone}`} strokeWidth={2.2} aria-label={delivery === 'seen' ? 'Visto' : 'Entregado'} />;
}

function ChatMediaBlock({
  line,
  mine,
  personId,
  onUpdated
}: {
  line: SwayMessage;
  mine: boolean;
  personId: number;
  onUpdated: (message: SwayMessage) => void;
}) {
  const [busy, setBusy] = useState(false);
  const media = line.media || [];
  if (media.length === 0) return null;
  const pendingForMe = !mine && media.some((item) => item.blurred || item.status === 'pending');
  const rejected = line.mediaAcceptance === 'rejected' || media.some((item) => item.status === 'rejected');
  const act = async (kind: 'accept' | 'reject') => {
    if (busy) return;
    setBusy(true);
    try {
      const result = kind === 'accept'
        ? await swayApi.acceptMedia(personId, line.id)
        : await swayApi.rejectMedia(personId, line.id);
      onUpdated(result.message);
    } catch {
      setBusy(false);
      return;
    }
    setBusy(false);
  };
  return (
    <div className="space-y-2">
      <div className={`grid gap-2 ${media.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
        {media.map((item, index) => {
          const blurred = Boolean(item.blurred) || (!mine && item.status !== 'accepted');
          const src = item.url || '';
          return (
            <div key={`${line.id}-${index}`} className="relative overflow-hidden rounded-xl border border-white/10 bg-black/50">
              {item.kind === 'video' ? (
                src ? (
                  <video
                    src={src}
                    controls={!blurred}
                    muted={blurred}
                    playsInline
                    preload="metadata"
                    className={`max-h-44 w-full object-cover ${blurred ? 'pointer-events-none scale-105 blur-[16px]' : ''}`}
                  />
                ) : (
                  <div className="h-36 bg-[radial-gradient(circle_at_30%_20%,#C17A4A,transparent_55%),linear-gradient(160deg,#1c1816,#120608)]" />
                )
              ) : src ? (
                <img src={src} alt="" className={`max-h-44 w-full object-cover ${blurred ? 'scale-110 blur-[18px]' : ''}`} />
              ) : (
                <div className="h-36 bg-[radial-gradient(circle_at_70%_30%,#d4926255,transparent_50%),linear-gradient(145deg,#3a181c,#120608)]" />
              )}
              {blurred && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/30">
                  <span className="rounded-full border border-white/15 bg-black/45 px-3 py-1 text-[10px] tracking-[0.14em] text-[#e0b08a]/80 uppercase">Privado</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {pendingForMe && (
        <div className="flex gap-2">
          <button type="button" disabled={busy} onClick={() => void act('accept')} className="sway-clay flex-1 rounded-lg px-3 py-1.5 text-[12px] disabled:opacity-50">Ver</button>
          <button type="button" disabled={busy} onClick={() => void act('reject')} className="flex-1 rounded-lg border border-white/15 bg-black/35 px-3 py-1.5 text-[12px] text-[#e0b08a]/85 disabled:opacity-50">No ver</button>
        </div>
      )}
      {mine && rejected && <p className="text-[11px] text-[#e0b08a]/75">No aceptada</p>}
      {!mine && rejected && <p className="text-[11px] text-[#f3ebe3]/76">No vista</p>}
    </div>
  );
}

const CHAT_EMOJIS = [
  '😀', '😃', '😄', '😁', '😅', '😂', '🤣', '😊', '😇', '🙂', '😉', '😍', '🥰', '😘', '😗', '😋',
  '😜', '🤪', '😝', '🤑', '🤗', '🤭', '🤫', '🤔', '🤨', '😐', '😑', '😶', '🙄', '😏', '😣', '😥',
  '😮', '😯', '😪', '😫', '🥱', '😴', '😌', '😛', '😓', '😕', '🙃', '🫠', '😷', '🤒', '🥳', '😎',
  '👍', '👎', '👏', '🙌', '🤝', '✌️', '🤞', '🤟', '🤘', '👌', '🤌', '👋', '🫡', '💪', '🫶', '❤️',
  '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '💔', '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝',
  '🔥', '✨', '⭐', '🌟', '💫', '🎉', '🎊', '💋', '🌹', '🥂', '🍷', '☕', '🌙', '☀️', '🥵', '😈',
];

function SafetySheet({
  title,
  note,
  busy,
  items,
  onClose,
}: {
  title: string;
  note?: string;
  busy?: boolean;
  items: { label: string; tone?: 'default' | 'danger'; onClick: () => void }[];
  onClose: () => void;
}) {
  return createPortal(
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[#0c0c0c]/62 px-5 backdrop-blur-[3px]">
      <button type="button" aria-label="Cerrar" className="absolute inset-0 cursor-default" onClick={onClose} />
      <div className="relative z-[121] w-full max-w-[22rem] overflow-hidden rounded-[1.2rem] border border-[#b0947a]/28 bg-[#12100e] shadow-[0_18px_40px_rgba(2,8,20,0.55)]">
        <p className="border-b border-[#b0947a]/12 px-4 py-3 text-center text-[0.72rem] tracking-[0.08em] text-[#f3ebe3]/74">
          {title}
        </p>
        {items.map((item, index) => (
          <button
            key={item.label}
            type="button"
            disabled={busy}
            onClick={item.onClick}
            className={`block w-full px-4 py-3.5 text-center font-sway text-[1.05rem] disabled:opacity-50 ${
              index < items.length - 1 ? 'border-b border-[#b0947a]/12' : ''
            } ${item.tone === 'danger' ? 'text-[#e8a0a0]' : 'text-[#f3ebe3]'}`}
          >
            {item.label}
          </button>
        ))}
        {note && <p className="border-t border-[#b0947a]/12 px-4 py-2.5 text-center text-[0.72rem] text-[#c4a48a]">{note}</p>}
        <button
          type="button"
          onClick={onClose}
          className="block w-full border-t border-[#b0947a]/18 px-4 py-3.5 text-center font-sway text-[1.02rem] text-[#C17A4A]"
        >
          Cancelar
        </button>
      </div>
    </div>,
    document.body
  );
}

const CHAT_QUICK_REPLIES = [
  '¡Hola! Gracias por escribirme 😊',
  'Te respondo en un momento.',
  '¿Qué día y a qué hora te queda bien?',
];

function Chat({
  personId,
  mine,
  onBack,
  onGone,
  onProfile,
  creatorReplies = false,
  infoMessage = '',
}: {
  personId: number;
  mine: number;
  onBack: () => void;
  onGone?: () => void;
  onProfile?: (id: number) => void;
  /** Creadoras: respuestas rápidas (su mensaje predefinido primero). */
  creatorReplies?: boolean;
  infoMessage?: string;
}) {
  const quickReplies = creatorReplies ? [infoMessage.trim(), ...CHAT_QUICK_REPLIES].filter(Boolean) : [];
  const hasInfoReply = creatorReplies && Boolean(infoMessage.trim());
  const [lines, setLines] = useState<SwayMessage[]>([]);
  const [alias, setAlias] = useState('');
  const [photo, setPhoto] = useState('');
  const [online, setOnline] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [canReply, setCanReply] = useState(true);
  const [replyBlocked, setReplyBlocked] = useState<'' | 'ghost' | 'peer_ghost'>('');
  const [loaded, setLoaded] = useState(false);
  const [text, setText] = useState('');
  const [draftMedia, setDraftMedia] = useState<SwayMessageMedia[]>([]);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [spamNotice, setSpamNotice] = useState(false);
  const [muted, setMuted] = useState(false);
  const [threadMuted, setThreadMuted] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const textRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const load = async () => {
    try {
      const data = await swayApi.messages(personId);
      setLines(data.messages);
      setAlias(data.alias);
      setPhoto(data.photo);
      setOnline(Boolean(data.online));
      setSpamNotice(Boolean(data.spamNotice));
      setMuted(Boolean(data.muted));
      setThreadMuted(Boolean(data.threadMuted));
      setPinned(Boolean(data.pinned));
      setCanReply(data.canReply !== false);
      setReplyBlocked(data.replyBlockedReason || '');
      setError('');
      const textIds = data.messages
        .filter((line) => line.senderId !== mine && (!line.media || line.media.length === 0) && line.delivery !== 'seen')
        .map((line) => line.id);
      if (textIds.length > 0) {
        await swayApi.markSeen(personId, textIds).catch(() => undefined);
        setLines((prev) => prev.map((line) => (textIds.includes(line.id) ? { ...line, delivery: 'seen', deliveryLabel: 'Visto' } : line)));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cerrado.');
    } finally {
      setLoaded(true);
    }
  };

  useEffect(() => { void load(); }, [personId]);
  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === 'visible' && !busy) void load();
    };
    const id = window.setInterval(tick, 10000);
    return () => window.clearInterval(id);
  }, [personId, busy]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [lines.length, spamNotice]);

  const takeFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setNote('');
    const next = [...draftMedia];
    for (const file of Array.from(files)) {
      const isVideo = file.type.startsWith('video/');
      const isImage = file.type.startsWith('image/');
      if (!isVideo && !isImage) {
        setNote('Solo fotos o un video corto.');
        continue;
      }
      if (file.size > 8 * 1024 * 1024) {
        setNote('El archivo es demasiado grande.');
        continue;
      }
      if (isVideo) {
        if (next.some((item) => item.kind === 'image')) {
          setNote('Fotos o video, no los dos.');
          break;
        }
        if (next.some((item) => item.kind === 'video')) {
          setNote('Solo un video por mensaje.');
          break;
        }
        try {
          const seconds = await videoSeconds(file);
          if (!Number.isFinite(seconds) || seconds > 15.05) {
            setNote('El video puede durar hasta 15 segundos.');
            continue;
          }
        } catch (err) {
          setNote(err instanceof Error ? err.message : 'No se pudo leer el video.');
          continue;
        }
        try {
          next.length = 0;
          next.push({ url: await readAsData(file), kind: 'video', status: 'pending' });
        } catch (err) {
          setNote(err instanceof Error ? err.message : 'No se pudo leer el archivo.');
        }
        break;
      }
      if (next.some((item) => item.kind === 'video')) {
        setNote('Fotos o video, no los dos.');
        break;
      }
      if (next.filter((item) => item.kind === 'image').length >= 2) {
        setNote('Máximo dos fotos por mensaje.');
        break;
      }
      try {
        next.push({ url: await readAsData(file), kind: 'image', status: 'pending' });
      } catch (err) {
        setNote(err instanceof Error ? err.message : 'No se pudo leer el archivo.');
      }
    }
    setDraftMedia(next.slice(0, 2));
  };

  const send = async () => {
    const body = text.trim().slice(0, 280);
    if ((!body && draftMedia.length === 0) || busy || muted) return;
    setBusy(true);
    setNote('');
    try {
      const result = await swayApi.send(personId, body, draftMedia);
      setText('');
      setDraftMedia([]);
      setSpamNotice(Boolean(result.spamNotice));
      setMuted(Boolean(result.muted));
      await load();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'No se pudo enviar.';
      setNote(message);
      if (/spam|respondan|momento/i.test(message)) {
        setSpamNotice(true);
        setMuted(true);
      }
    } finally {
      setBusy(false);
    }
  };

  const updateLine = (message: SwayMessage) => {
    setLines((prev) => prev.map((line) => (line.id === message.id ? message : line)));
  };

  const insertEmoji = (emoji: string) => {
    const el = textRef.current;
    const start = el?.selectionStart ?? text.length;
    const end = el?.selectionEnd ?? text.length;
    const next = `${text.slice(0, start)}${emoji}${text.slice(end)}`.slice(0, 280);
    setText(next);
    requestAnimationFrame(() => {
      if (!el) return;
      const pos = Math.min(start + emoji.length, next.length);
      el.focus();
      el.setSelectionRange(pos, pos);
    });
  };

  const leave = () => {
    setMenuOpen(false);
    onGone?.();
    onBack();
  };

  const chatMenuItems: SheetItem[] = [
    ...(onProfile
      ? [{ key: 'profile', label: 'Ver perfil', icon: <UserRound className="h-4 w-4" strokeWidth={1.8} />, close: true, run: () => onProfile(personId) }]
      : []),
    {
      key: 'pin',
      label: pinned ? 'Desfijar conversación' : 'Fijar conversación',
      icon: <Pin className="h-4 w-4" strokeWidth={1.8} />,
      run: async () => {
        if (replyBlocked === 'ghost') {
          askGuestAccount();
          return;
        }
        const next = !pinned;
        await swayApi.pinChat(personId, next);
        setPinned(next);
        return next ? 'Fijada arriba en Mensajes.' : 'Ya no está fijada.';
      },
    },
    {
      key: 'mute',
      label: threadMuted ? 'Quitar silencio' : 'Silenciar',
      icon: <Bell className="h-4 w-4" strokeWidth={1.8} />,
      run: async () => {
        if (replyBlocked === 'ghost') {
          askGuestAccount();
          return;
        }
        const next = !threadMuted;
        await swayApi.muteChat(personId, next);
        setThreadMuted(next);
        return next ? 'Silenciada: no te avisaremos de sus mensajes.' : 'Silencio quitado.';
      },
    },
    {
      key: 'hide',
      label: 'Archivar conversación',
      icon: <Trash2 className="h-4 w-4" strokeWidth={1.8} />,
      run: async () => {
        if (replyBlocked === 'ghost') {
          askGuestAccount();
          return;
        }
        await swayApi.deleteChat(personId);
        leave();
      },
    },
  ];

  const status = online ? 'En línea' : threadMuted ? 'Silenciada' : pinned ? 'Fijada' : '';
  const showQuickReplies = quickReplies.length > 0 && canReply && !muted && !error;

  return (
    <div className="flex h-full flex-col bg-black/45">
      <div className="flex items-center gap-2 border-b border-white/10 px-2 py-2.5 md:px-4 md:py-3.5 phl:px-2 phl:py-1">
        <button
          type="button"
          onClick={onBack}
          aria-label="Volver"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#f3ebe3]/80 hover:bg-white/5 phl:h-8 phl:w-8"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => (onProfile ? onProfile(personId) : setMenuOpen(true))}
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
          aria-label={onProfile ? `Ver perfil de ${alias || 'esta persona'}` : `Opciones de ${alias || 'conversación'}`}
        >
          <span className="relative shrink-0">
            <Face person={{ alias, photo }} size="h-10 w-10 phl:h-8 phl:w-8" />
            {online && <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[#12100e] bg-[#3ddc84]" aria-hidden />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-sway text-[1.45rem] leading-none text-[#f3ebe3] phl:text-[1.15rem]">{alias || ' '}</span>
            {status && (
              <span className={`mt-1 flex items-center gap-1.5 text-[11px] phl:mt-0.5 ${online ? 'text-[#6ee7a8]' : 'text-[#f3ebe3]/55'}`}>
                {online && <span className="h-1.5 w-1.5 rounded-full bg-[#3ddc84]" aria-hidden />}
                {status}
                {online && threadMuted && <span className="text-[#f3ebe3]/76">· Silenciada</span>}
              </span>
            )}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label={`Opciones de ${alias || 'conversación'}`}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#f3ebe3]/70 hover:bg-white/5 phl:h-8 phl:w-8"
        >
          <MoreHorizontal className="h-5 w-5" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-3 md:px-6 md:py-5 phl:px-3 phl:py-2">
        {error && (
          <div className="mx-auto mt-6 max-w-sm rounded-[1rem] border border-[#d49262]/30 bg-[#1c1412]/70 px-5 py-4 text-center text-sm text-[#e6b08f]">{error}</div>
        )}
        {!error && loaded && lines.length === 0 && (
          <div className="mx-auto mt-10 flex max-w-xs flex-col items-center text-center phl:mt-4">
            <Face person={{ alias, photo }} size="h-16 w-16 phl:h-12 phl:w-12" />
            <p className="mt-3 font-sway text-[1.4rem] text-[#f3ebe3]">{alias}</p>
            <p className="mt-1.5 text-[0.82rem] leading-relaxed text-white/50">
              {canReply ? 'Empieza con un saludo corto y respetuoso. Todo queda entre ustedes.' : 'Todavía no hay mensajes en esta conversación.'}
            </p>
          </div>
        )}
        {lines.map((line, index) => {
          const mineLine = line.senderId === mine;
          const showSpam = spamNotice && index === lines.length - 1 && mineLine;
          const prev = lines[index - 1];
          const next = lines[index + 1];
          const newDay = !prev || dayKey(prev.at) !== dayKey(line.at);
          const sameAsPrev = Boolean(prev && !newDay && prev.senderId === line.senderId);
          const sameAsNext = Boolean(next && dayKey(next.at) === dayKey(line.at) && next.senderId === line.senderId);
          const corner = mineLine
            ? `${sameAsPrev ? 'rounded-tr-md' : ''} ${sameAsNext ? 'rounded-br-md' : ''}`
            : `${sameAsPrev ? 'rounded-tl-md' : ''} ${sameAsNext ? 'rounded-bl-md' : ''}`;
          return (
            <React.Fragment key={line.id}>
              {newDay && dayLabel(line.at) && (
                <div className="my-3 flex justify-center first:mt-0 phl:my-2">
                  <span className="rounded-full border border-white/10 bg-[#12100e]/80 px-3 py-1 text-[0.66rem] tracking-[0.06em] text-white/50">
                    {dayLabel(line.at)}
                  </span>
                </div>
              )}
              <div className={sameAsPrev ? 'mt-0.5' : 'mt-2.5'} />
              <div className={`w-fit min-w-[5.5rem] max-w-[82%] rounded-2xl px-3 py-2 text-sm leading-relaxed lg:max-w-[64%] phl:max-w-[72%] ${corner} ${mineLine ? 'sway-clay ml-auto' : 'border border-white/12 bg-[#1a1614]/85'}`}>
                <ChatMediaBlock line={line} mine={mineLine} personId={personId} onUpdated={updateLine} />
                {line.body && (
                  <p className={`break-words whitespace-pre-wrap ${line.media?.length ? 'mt-2' : ''}`}>{line.body}</p>
                )}
                <div className="mt-1 flex items-center justify-end gap-1">
                  {mineLine && line.mediaAcceptance === 'rejected' && <span className="mr-auto text-[10px] text-[#f3ebe3]/55">No aceptada</span>}
                  <span className={`text-[10px] tabular-nums ${mineLine ? 'text-white/50' : 'text-white/38'}`}>{clockTime(line.at)}</span>
                  {mineLine && (
                    <span className="flex items-center" title={line.deliveryLabel || ''}>
                      <DeliveryTicks delivery={line.delivery} mine />
                    </span>
                  )}
                </div>
              </div>
              {showSpam && (
                <p className="px-6 py-2 text-center text-[11px] leading-relaxed text-white/35">
                  Espera a que respondan. Continuar puede ser marcado como spam.
                </p>
              )}
            </React.Fragment>
          );
        })}
        {spamNotice && lines.length === 0 && (
          <p className="px-6 py-2 text-center text-[11px] leading-relaxed text-white/35">
            Espera a que respondan. Continuar puede ser marcado como spam.
          </p>
        )}
        <div ref={endRef} />
      </div>
      {!error && loaded && !canReply && (
        <div className="border-t border-white/10 px-4 py-3.5 text-center text-[0.8rem] leading-relaxed text-[#f3ebe3]/55 md:px-6 phl:py-2 phl:pb-[max(0.5rem,var(--sab))]">
          {replyBlocked === 'ghost'
            ? 'Estás explorando sin cuenta. Aquí solo ves la respuesta a «Pedir información». Crea tu cuenta para chatear.'
            : replyBlocked === 'peer_ghost'
              ? 'Esta persona explora sin cuenta y no usa el chat interno. Ya recibió tu mensaje de «Pedir información».'
              : 'No puedes responder en esta conversación.'}
        </div>
      )}
      {!error && canReply && (
        <form className="border-t border-white/10 p-3 md:px-5 md:py-4 phl:px-3 phl:pt-2 phl:pb-[max(0.5rem,var(--sab))]" onSubmit={(event) => { event.preventDefault(); void send(); }}>
          {showQuickReplies && !text && !emojiOpen && draftMedia.length === 0 && (
            <div className="-mx-1 mb-2 flex gap-1.5 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none]">
              {quickReplies.map((reply, index) => (
                <button
                  key={`${index}-${reply.slice(0, 12)}`}
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setText(reply.slice(0, 280));
                    requestAnimationFrame(() => textRef.current?.focus());
                  }}
                  title={reply}
                  className={`h-8 max-w-[16rem] shrink-0 truncate rounded-[0.5rem] border px-3 text-[0.74rem] disabled:opacity-50 phl:h-7 ${
                    index === 0 && hasInfoReply ? 'border-[#C17A4A]/60 bg-[#C17A4A]/12 text-[#f3d2b6]' : 'border-white/14 bg-black/30 text-[#f3ebe3]/72 hover:border-[#C17A4A]/40'
                  }`}
                >
                  {index === 0 && hasInfoReply ? `Mi mensaje: ${reply}` : reply}
                </button>
              ))}
            </div>
          )}
          {draftMedia.length > 0 && (
            <div className="mb-2 flex gap-2 overflow-x-auto pb-1">
              {draftMedia.map((item, index) => (
                <div key={`${item.kind}-${index}`} className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-black/50">
                  {item.kind === 'video' ? (
                    <video src={item.url} muted playsInline className="h-full w-full object-cover" />
                  ) : (
                    <img src={item.url} alt="" className="h-full w-full object-cover" />
                  )}
                  <button
                    type="button"
                    aria-label="Quitar"
                    className="absolute right-1 top-1 rounded-full bg-black/60 p-0.5"
                    onClick={() => setDraftMedia((prev) => prev.filter((_, i) => i !== index))}
                  >
                    <X className="h-3 w-3 text-[#e0b08a]" />
                  </button>
                </div>
              ))}
            </div>
          )}
          {emojiOpen && (
            <div className="mb-2 max-h-36 phl:max-h-[6.5rem] overflow-y-auto rounded-xl border border-white/12 bg-black/55 p-2">
              <div className="grid grid-cols-8 gap-1">
                {CHAT_EMOJIS.map((emoji, index) => (
                  <button
                    key={`${emoji}-${index}`}
                    type="button"
                    disabled={muted || busy}
                    onClick={() => insertEmoji(emoji)}
                    className="flex h-9 items-center justify-center rounded-lg text-[1.25rem] leading-none transition hover:bg-white/10 disabled:opacity-40"
                    aria-label={`Emoji ${emoji}`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Adjuntar"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-black/35 text-[#e0b08a] disabled:opacity-40"
              disabled={muted || busy}
              onClick={() => fileRef.current?.click()}
            >
              <Paperclip className="h-4 w-4" />
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*,video/*"
              multiple
              capture="environment"
              className="sr-only"
              onChange={(event) => { void takeFiles(event.target.files); event.target.value = ''; }}
            />
            <button
              type="button"
              aria-label="Emojis"
              aria-expanded={emojiOpen}
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border text-[#e0b08a] disabled:opacity-40 ${
                emojiOpen ? 'border-[#C17A4A]/55 bg-[#1c1816]/70' : 'border-white/15 bg-black/35'
              }`}
              disabled={muted || busy}
              onClick={() => setEmojiOpen((open) => !open)}
            >
              <Smile className="h-4 w-4" />
            </button>
            <input
              ref={textRef}
              className="sway-field"
              maxLength={280}
              value={text}
              disabled={muted || busy}
              onChange={(event) => setText(event.target.value)}
              placeholder={muted ? 'Espera un momento…' : 'Mensaje'}
              inputMode="text"
              enterKeyHint="send"
            />
            <button className="sway-clay rounded-xl px-4 disabled:opacity-40" disabled={muted || busy || (!text.trim() && draftMedia.length === 0)}>
              Enviar
            </button>
          </div>
          {note && <p className="mt-2 text-[12px] text-[#e0b08a]/85">{note}</p>}
          {muted && !note && <p className="mt-2 text-[12px] text-[#f3ebe3]/55">Envío en pausa un momento para cuidar la conversación.</p>}
          {text.length > 220 && <p className="mt-1 text-right text-[11px] tabular-nums text-[#f3ebe3]/76">{text.length}/280</p>}
        </form>
      )}
      {menuOpen && (
        <SafetyActionSheet
          title={alias || 'Conversación'}
          subtitle={status || 'Conversación'}
          photo={photo}
          items={chatMenuItems}
          onReport={async (reason) => {
            if (replyBlocked === 'ghost') {
              askGuestAccount();
              return;
            }
            await swayApi.reportChat(personId, reason);
          }}
          onBlock={async () => {
            if (replyBlocked === 'ghost') {
              askGuestAccount();
              return;
            }
            await swayApi.blockUser(personId);
            leave();
          }}
          onClose={() => setMenuOpen(false)}
        />
      )}
    </div>
  );
}

function readAsData(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('No se pudo leer el archivo.'));
    reader.readAsDataURL(file);
  });
}

/** Keep medium/high quality for the main profile face (larger than onboarding thumbnails). */
function compressProfilePhoto(file: File) {
  return new Promise<string>((resolve, reject) => {
    if (file.size > 25 * 1024 * 1024) {
      reject(new Error('La foto es demasiado pesada. Elige una más liviana.'));
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      try {
        const maxEdge = 1200;
        const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No se pudo preparar la foto.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const limit = 2_800_000;
        for (const quality of [0.82, 0.7, 0.58, 0.45]) {
          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          if (dataUrl.length <= limit) {
            resolve(dataUrl);
            return;
          }
        }
        resolve(canvas.toDataURL('image/jpeg', 0.38));
      } catch {
        reject(new Error('No se pudo preparar la foto. Prueba JPEG o PNG.'));
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('No se pudo abrir la imagen. Usa JPEG o PNG (no HEIC).'));
    };
    img.src = objectUrl;
  });
}

function videoSeconds(file: File) {
  return new Promise<number>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      const seconds = video.duration;
      URL.revokeObjectURL(url);
      resolve(seconds);
    };
    video.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('No se pudo leer el video.'));
    };
    video.src = url;
  });
}

function BioLine({ bio, onSaved }: { bio: string; onSaved: (person: SwayPerson) => void }) {
  const [value, setValue] = useState(bio);
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState('');
  const save = async () => {
    try {
      const result = await swayApi.saveBio(value.trim().slice(0, 180));
      onSaved(result.profile);
      setEditing(false);
      setNote('');
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo guardar.');
    }
  };
  if (!editing) {
    return (
      <div>
        <p className="text-sm leading-relaxed text-[#f3ebe3]/70">{bio || 'Una línea sobre ti.'}</p>
        <button type="button" className="mt-2 text-[0.78rem] tracking-[0.08em] text-[#C17A4A]" onClick={() => { setValue(bio); setEditing(true); }}>Editar bio</button>
      </div>
    );
  }
  return (
    <div>
      <textarea className="sway-field h-24 py-2" maxLength={180} value={value} onChange={(event) => setValue(event.target.value)} placeholder="Una bio corta" />
      <div className="mt-2 flex items-center gap-3">
        <button type="button" className="sway-clay rounded-xl px-4 py-2 text-sm" onClick={save}>Guardar</button>
        <button type="button" className="text-sm text-[#f3ebe3]/76" onClick={() => setEditing(false)}>Cancelar</button>
        <span className="ml-auto text-[11px] text-[#f3ebe3]/35">{value.length}/180</span>
      </div>
      {note && <p className="mt-2 text-sm text-[#e0b08a]">{note}</p>}
    </div>
  );
}

function VisibilityPick({
  value,
  onChange,
  context = 'post',
  allowFans = false,
  allowExclusive = false,
  priceTokens = 50,
  onPriceChange,
}: {
  value: 'public' | 'private' | 'fans' | 'exclusive';
  onChange: (next: 'public' | 'private' | 'fans' | 'exclusive') => void;
  context?: 'post' | 'gallery' | 'event';
  allowFans?: boolean;
  allowExclusive?: boolean;
  priceTokens?: number;
  onPriceChange?: (tokens: number) => void;
}) {
  const gallery = context === 'gallery';
  const event = context === 'event';
  const post = !gallery && !event;
  const options: { id: 'public' | 'private' | 'fans' | 'exclusive'; title: string; hint: string; icon?: React.ReactNode }[] = [
    {
      id: 'public',
      title: 'Público',
      hint: gallery ? 'Visible para todos en tu galería.' : event ? 'Sale en Eventos y en Mis eventos.' : 'Visible en el feed general. Cualquiera puede verlo.',
      icon: <Globe className="h-3.5 w-3.5" strokeWidth={1.7} />,
    },
    {
      id: 'private',
      title: gallery ? 'Privada' : 'Privado',
      hint: gallery ? 'Solo usuarios registrados.' : event ? 'Solo en Mis eventos.' : 'Solo usuarios registrados. No sale en el feed.',
      icon: <UserRound className="h-3.5 w-3.5" strokeWidth={1.7} />,
    },
    ...(allowFans ? [{ id: 'fans' as const, title: 'Privado · Club de fans', hint: 'Solo registrados y fans del club.', icon: <Crown className="h-3.5 w-3.5" strokeWidth={1.7} /> }] : []),
    ...(allowExclusive || allowFans ? [{ id: 'exclusive' as const, title: 'Privado · Tokens', hint: 'Solo registrados. Se desbloquea con tokens.', icon: <Lock className="h-3.5 w-3.5" strokeWidth={1.7} /> }] : []),
  ];
  const commentRule = value === 'public' || value === 'private'
    ? 'Comentan los usuarios registrados. Cada comentario solo lo ven tú y quien lo escribió.'
    : 'Comenta quien desbloqueó el contenido. Tú ves todo y respondes a quien quieras.';
  return (
    <section>
      <p className="text-[0.66rem] tracking-[0.18em] text-[#C17A4A]/90">¿QUIÉN LO VE?</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {options.map((option) => {
          const on = value === option.id;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => onChange(option.id)}
              aria-pressed={on}
              className={`rounded-[0.7rem] border px-3 py-2.5 text-left transition-colors ${
                on ? 'border-[#C17A4A] bg-[#C17A4A]/14 shadow-[0_0_0_1px_rgba(193,122,74,0.25)]' : 'border-[#b0947a]/18 bg-[#16120f] hover:border-[#C17A4A]/40'
              }`}
            >
              <p className={`inline-flex items-center gap-1.5 text-[0.9rem] font-medium ${on ? 'text-[#f6e6d8]' : 'text-[#f3ebe3]/85'}`}>
                <span className={on ? 'text-[#C17A4A]' : 'text-[#f3ebe3]/72'}>{option.icon}</span>
                {option.title}
              </p>
              <p className="mt-1 text-[0.68rem] leading-snug text-[#f3ebe3]/76">{option.hint}</p>
            </button>
          );
        })}
      </div>
      {post && (
        <p className="mt-2.5 flex items-start gap-1.5 text-[0.7rem] leading-snug text-[#f3ebe3]/55">
          <MessageCircle className="mt-[1px] h-3.5 w-3.5 shrink-0 text-[#C17A4A]" strokeWidth={1.6} />
          {commentRule}
        </p>
      )}
      {(allowExclusive || allowFans) && value === 'exclusive' && onPriceChange && (
        <div className="mt-3 rounded-[0.7rem] border border-[#C17A4A]/35 bg-[#16120f] px-3.5 py-3">
          <div className="flex items-center justify-between gap-2">
            <label className="block text-xs font-medium text-[#e0b08a]">Tu precio</label>
            <span className="text-[0.7rem] text-[#f3ebe3]/55">Entre 20 y 500 tokens</span>
          </div>
          <div className="mt-2 flex items-center gap-2.5">
            <input
              type="number"
              inputMode="numeric"
              min={20}
              max={500}
              value={priceTokens || ''}
              onChange={(e) => {
                const raw = e.target.value.replace(/[^\d]/g, '');
                onPriceChange(raw ? Math.min(500, Number(raw)) : 0);
              }}
              placeholder="Ej. 35"
              aria-label="Precio personalizado en tokens"
              className="h-10 w-32 rounded-xl border border-[#C17A4A]/55 bg-[#100e0c] px-3 text-center text-base font-medium text-[#f3ebe3] outline-none focus:border-[#C17A4A]"
            />
            <span className="text-xs text-[#f3ebe3]/68">tokens · desbloqueo permanente</span>
          </div>
          {priceTokens < 20 && (
            <p className="mt-1.5 text-xs text-[#e8a0a0]">El precio mínimo es 20 tokens.</p>
          )}
        </div>
      )}
    </section>
  );
}

function eventMediaList(event: SwayEvent): SwayPostMedia[] {
  if (event.media && event.media.length > 0) return event.media;
  if (event.mediaUrl) {
    return [{ url: event.mediaUrl, kind: event.mediaKind === 'video' ? 'video' : 'image' }];
  }
  return [];
}

const EXAMPLE_EVENTS: SwayEvent[] = [
  {
    id: -101,
    title: 'Noche baja luces',
    day: 'Sábado 21 · 9:30 pm',
    city: 'Bogotá',
    audience: 'Parejas',
    spots: 8,
    host: 'Laura & Andrés',
    hostRole: 'couple',
    hostPhoto: 'https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=800&q=80',
    visibility: 'public',
    description: 'Ambiente lento, conversación y música baja. Sin dirección pública.',
    media: [{
      url: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1200&q=80',
      kind: 'image',
    }],
    asks: 3,
    asked: false,
    remaining: 5,
    full: false,
    closed: false,
    mine: false,
  },
  {
    id: -102,
    title: 'After de viernes',
    day: 'Viernes 28 · 10 pm',
    city: 'Bogotá',
    audience: 'Todos',
    spots: 12,
    host: 'Camila',
    hostRole: 'solo_female',
    hostPhoto: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80',
    visibility: 'public',
    description: 'Cupos cortos. Pide info con «Me interesa» y el anfitrión responde.',
    media: [{
      url: 'https://images.unsplash.com/photo-1519710164239-da123dc03ef4?auto=format&fit=crop&w=1200&q=80',
      kind: 'image',
    }],
    asks: 1,
    asked: false,
    remaining: 11,
    full: false,
    closed: false,
    mine: false,
  },
];

function EventCard({
  event,
  note,
  askBusy,
  closeBusy,
  onAsk,
  onToggleClose,
  onOpenHost,
  onEdit,
  onOpenPerson,
  onOverlayChange,
  example = false,
}: {
  event: SwayEvent;
  note: string | null;
  askBusy: boolean;
  closeBusy: boolean;
  onAsk: () => void;
  onToggleClose: () => void;
  onOpenHost: () => void;
  onEdit?: () => void;
  onOpenPerson?: (id: number) => void;
  onOverlayChange?: (open: boolean) => void;
  example?: boolean;
}) {
  const media = eventMediaList(event);
  const locked = Boolean(event.closed || event.full);
  const [viewerAt, setViewerAt] = useState<number | null>(null);
  useEffect(() => {
    onOverlayChange?.(viewerAt != null);
    return () => onOverlayChange?.(false);
  }, [viewerAt, onOverlayChange]);
  return (
    <article className="overflow-hidden rounded-[1.15rem] border border-[#C17A4A]/22 bg-[linear-gradient(180deg,rgba(28,23,20,0.96)_0%,rgba(14,12,11,0.98)_100%)] shadow-[0_18px_40px_rgba(0,0,0,0.28)]">
      {viewerAt != null && media.length > 0 && (
        <MediaFullscreenViewer
          items={media}
          startIndex={viewerAt}
          label="EVENTO"
          onClose={() => setViewerAt(null)}
        />
      )}
      <div className="flex items-center justify-between gap-3 border-b border-[#C17A4A]/12 px-4 py-3">
        <button type="button" onClick={onOpenHost} className="flex min-w-0 items-center gap-3 text-left" disabled={example}>
          <Face person={{ alias: event.host, photo: event.hostPhoto || '' }} size="h-9 w-9" />
          <span className="min-w-0">
            <span className="block truncate text-[0.9rem] text-[#f3ebe3]">{event.host}</span>
            <span className="mt-0.5 block text-[0.68rem] tracking-[0.04em] text-[#f3ebe3]/72">{event.city}</span>
          </span>
        </button>
        <div className="flex shrink-0 items-center gap-2">
          {example ? (
            <span className="rounded-md border border-[#e0b08a]/50 bg-[#e0b08a]/14 px-2 py-1 text-[0.58rem] tracking-[0.16em] text-[#e0b08a]">
              EJEMPLO
            </span>
          ) : (
            <span className="rounded-md border border-[#C17A4A]/40 bg-[#C17A4A]/10 px-2 py-1 text-[0.58rem] tracking-[0.16em] text-[#C17A4A]">
              EVENTO
            </span>
          )}
          {event.visibility === 'private' ? (
            <span className="text-[0.58rem] tracking-[0.14em] text-[#C17A4A]/75">PRIVADO</span>
          ) : (
            <span className="text-[0.58rem] tracking-[0.14em] text-[#f3ebe3]/55">PÚBLICO</span>
          )}
        </div>
      </div>

      {media.length === 1 && media[0].kind === 'image' && (
        <button type="button" onClick={() => setViewerAt(0)} className="block w-full" aria-label="Ver foto a pantalla completa">
          <img src={media[0].url} alt="" className="max-h-[20rem] w-full object-cover" />
        </button>
      )}
      {media.length === 1 && media[0].kind === 'video' && (
        <button type="button" onClick={() => setViewerAt(0)} className="relative block w-full" aria-label="Reproducir video a pantalla completa">
          <video src={media[0].url} muted playsInline preload="metadata" className="pointer-events-none max-h-[20rem] w-full bg-black object-cover" />
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="rounded-full border border-[#C17A4A]/45 bg-[#0c0c0c]/72 p-3 text-[#C17A4A]">
              <Play className="h-5 w-5" fill="currentColor" strokeWidth={1.2} />
            </span>
          </span>
        </button>
      )}
      {media.length > 1 && (
        <div className="grid grid-cols-2 gap-px bg-[#C17A4A]/12">
          {media.map((item, index) => (
            <button
              key={`${index}-${item.url.slice(0, 24)}`}
              type="button"
              onClick={() => setViewerAt(index)}
              className="block"
              aria-label="Ver foto a pantalla completa"
            >
              <img src={item.url} alt="" className="h-40 w-full object-cover" />
            </button>
          ))}
        </div>
      )}

      <div className="px-4 pb-5 pt-4">
        <div className="flex items-end gap-3">
          <div className="min-w-0 flex-1">
            <p className="font-sway text-[2rem] leading-[1.05] text-[#f3ebe3]">{event.title}</p>
            {event.description ? (
              <p className="mt-2 text-[0.86rem] leading-relaxed text-[#f3ebe3]/58">{event.description}</p>
            ) : null}
          </div>
        </div>

        <div className="mt-4 rounded-[1rem] border border-[#C17A4A]/28 bg-[#C17A4A]/08 px-3.5 py-3">
          <p className="text-[0.58rem] tracking-[0.18em] text-[#C17A4A]/80">FECHA Y HORA</p>
          <p className="mt-1 font-sway text-[1.45rem] leading-none text-[#f3ebe3]">{event.day}</p>
          <p className="mt-2 text-[0.72rem] text-[#f3ebe3]/74">Quién puede llegar · {event.audience}</p>
        </div>

        {locked && !example && (
          <p className="mt-3 text-[0.78rem] tracking-[0.06em] text-[#e0b08a]/85">
            {event.closed ? 'Cerrado' : 'Lleno'}
          </p>
        )}

        {example ? (
          <div className="mt-4">
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" disabled className="sway-clay h-11 rounded-2xl px-5 text-sm">
                Me interesa
              </button>
              <span className="text-[0.68rem] tracking-[0.04em] text-[#f3ebe3]/35">
                {event.asks} {event.asks === 1 ? 'interesado' : 'interesados'}
              </span>
            </div>
          </div>
        ) : event.mine ? (
          <div className="mt-4 space-y-3">
            <p className="text-sm text-[#f3ebe3]/62">
              {event.asks === 0
                ? 'Todavía nadie pidió información.'
                : `${event.asks} ${event.asks === 1 ? 'interesado' : 'interesados'}`}
              {event.closed ? ' · Cerrado' : event.full ? ' · Lleno' : ' · Abierto'}
            </p>
            {event.whatsapp ? (
              <p className="text-[0.72rem] text-[#f3ebe3]/72">WhatsApp en la tarjeta: +{event.whatsapp}</p>
            ) : null}
            {(event.interested || []).length > 0 && (
              <div className="rounded-[0.95rem] border border-[#b0947a]/22 bg-[#0c1830]/55 px-3 py-2.5">
                <p className="text-[0.58rem] tracking-[0.14em] text-[#C17A4A]/75">INTERESADOS</p>
                <div className="mt-2 space-y-2">
                  {(event.interested || []).slice(0, 8).map((person) => (
                    <button
                      key={person.id}
                      type="button"
                      onClick={() => onOpenPerson?.(person.id)}
                      className="flex w-full items-center gap-2.5 text-left"
                    >
                      <Face person={person} size="h-8 w-8" />
                      <span className="truncate text-sm text-[#f3ebe3]/78">{person.alias}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              {onEdit && (
                <button
                  type="button"
                  className="sway-outline h-10 rounded-2xl px-4 text-sm"
                  onClick={onEdit}
                >
                  Editar
                </button>
              )}
              <button
                type="button"
                disabled={closeBusy}
                className="sway-outline h-10 rounded-2xl px-4 text-sm disabled:opacity-50"
                onClick={onToggleClose}
              >
                {closeBusy ? 'Guardando…' : event.closed ? 'Reabrir evento' : 'Marcar cerrado / lleno'}
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4">
            <div className="flex flex-wrap items-center gap-3">
              {event.asked ? (
                <p className="text-sm text-[#C17A4A]/85">Pediste información</p>
              ) : (
                <button
                  type="button"
                  disabled={askBusy || locked}
                  className="sway-clay h-11 rounded-2xl px-5 text-sm disabled:opacity-45"
                  onClick={onAsk}
                >
                  {askBusy ? 'Enviando…' : locked ? (event.closed ? 'Cerrado' : 'Lleno') : 'Me interesa'}
                </button>
              )}
              {event.asks > 0 && (
                <span className="text-[0.68rem] tracking-[0.04em] text-[#f3ebe3]/35">
                  {event.asks} {event.asks === 1 ? 'interesado' : 'interesados'}
                </span>
              )}
            </div>
            {event.whatsapp && !locked && (
              <a
                href={`https://wa.me/${event.whatsapp}`}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-block text-[0.72rem] tracking-[0.04em] text-[#C17A4A]/70"
              >
                WhatsApp opcional →
              </a>
            )}
            {note && (
              <p className="mt-2 text-[0.78rem] leading-relaxed text-[#C17A4A]/80">{note}</p>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

function MediaSlots({
  media,
  setMedia,
  reading,
  setReading,
  setNote,
  optional,
  maxPhotos = 2,
  maxVideoSeconds = 15,
}: {
  media: SwayPostMedia[];
  setMedia: React.Dispatch<React.SetStateAction<SwayPostMedia[]>>;
  reading: boolean;
  setReading: (value: boolean) => void;
  setNote: (value: string) => void;
  optional?: boolean;
  maxPhotos?: number;
  maxVideoSeconds?: number;
}) {
  const hasVideo = media.some((item) => item.kind === 'video');
  const photoCount = media.filter((item) => item.kind === 'image').length;
  const maxBytes = maxVideoSeconds > 15 ? 25 * 1024 * 1024 : 8 * 1024 * 1024;
  const mediaHint = reading
    ? 'Cargando archivo…'
    : hasVideo
      ? `1 vídeo · máx. ${maxVideoSeconds} s`
      : photoCount > 0
        ? `${photoCount}/${maxPhotos} fotos`
        : optional
          ? 'Sin medio · opcional'
          : 'Sin medio';

  const takeFile = async (file: File | undefined, kind: 'image' | 'video') => {
    setNote('');
    if (!file) return;
    if (file.size > maxBytes) {
      setNote('El archivo es demasiado grande.');
      return;
    }
    if (kind === 'video') {
      if (photoCount > 0) {
        setNote('Fotos o vídeo, no los dos. Máx. 2 fotos o 1 vídeo.');
        return;
      }
      if (hasVideo) {
        setNote(`Solo 1 vídeo (máx. ${maxVideoSeconds} s).`);
        return;
      }
      setReading(true);
      try {
        const seconds = await videoSeconds(file);
        if (!Number.isFinite(seconds) || seconds > maxVideoSeconds + 0.05) {
          setNote(`El vídeo puede durar hasta ${maxVideoSeconds} segundos.`);
          return;
        }
        setMedia([{ url: await readAsData(file), kind: 'video' }]);
      } catch (err) {
        setNote(err instanceof Error ? err.message : 'No se pudo leer el vídeo.');
      } finally {
        setReading(false);
      }
      return;
    }
    if (hasVideo) {
      setNote(`Fotos o vídeo, no los dos. Máx. ${maxPhotos} fotos o 1 vídeo.`);
      return;
    }
    if (photoCount >= maxPhotos) {
      setNote(`Máximo ${maxPhotos} fotos.`);
      return;
    }
    setReading(true);
    try {
      const url = await readAsData(file);
      setMedia((prev) => [...prev.filter((item) => item.kind === 'image'), { url, kind: 'image' }].slice(0, maxPhotos));
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo leer el archivo.');
    } finally {
      setReading(false);
    }
  };

  return (
    <section className="rounded-[1.15rem] border border-[#b0947a]/20 bg-[#0c0c0c]/55 p-3.5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[0.68rem] tracking-[0.18em] text-[#f3ebe3]/55">
            {optional ? 'MEDIO (OPCIONAL)' : 'MEDIO'}
          </p>
          <p className="mt-1.5 text-[0.68rem] leading-snug text-[#f3ebe3]/74">
            Máx. {maxPhotos} fotos o 1 vídeo ≤{maxVideoSeconds} s. Sin mezclar.
          </p>
        </div>
        <span className="shrink-0 text-[0.7rem] tabular-nums text-[#f3ebe3]/72">{mediaHint}</span>
      </div>
      <div className="mt-3 space-y-3">
        {media.length === 1 && media[0].kind === 'image' && (
          <div className="relative">
            <img src={media[0].url} alt="" className="max-h-56 w-full rounded-[1rem] object-cover" />
            <button type="button" onClick={() => { setMedia([]); setNote(''); }} className="absolute right-2 top-2 rounded-full bg-black/55 p-1.5 text-[#f3ebe3]" aria-label="Quitar">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
        {media.length === 1 && media[0].kind === 'video' && (
          <div className="relative">
            <video src={media[0].url} controls playsInline className="max-h-56 w-full rounded-[1rem] bg-black" />
            <button type="button" onClick={() => { setMedia([]); setNote(''); }} className="absolute right-2 top-2 rounded-full bg-black/55 p-1.5 text-[#f3ebe3]" aria-label="Quitar">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
        {media.length > 1 && (
          <div className="grid grid-cols-2 gap-2">
            {media.map((item, index) => (
              <div key={`${index}-${item.url.slice(0, 20)}`} className="relative">
                <img src={item.url} alt="" className="h-36 w-full rounded-[1rem] object-cover" />
                <button
                  type="button"
                  onClick={() => setMedia((prev) => prev.filter((_, i) => i !== index))}
                  className="absolute right-2 top-2 rounded-full bg-black/55 p-1.5 text-[#f3ebe3]"
                  aria-label="Quitar foto"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
        <div className="flex gap-2">
          <label className={`sway-select flex h-11 flex-1 items-center justify-center font-sway text-[0.98rem] ${hasVideo || photoCount >= maxPhotos ? 'cursor-not-allowed opacity-40' : 'cursor-pointer'}`}>
            {photoCount > 0 ? `Foto ${photoCount}/${maxPhotos}` : 'Fotos'}
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              disabled={hasVideo || photoCount >= maxPhotos}
              onChange={(event) => { void takeFile(event.target.files?.[0], 'image'); event.target.value = ''; }}
            />
          </label>
          <label className={`sway-select flex h-11 flex-1 items-center justify-center font-sway text-[0.98rem] ${photoCount > 0 ? 'cursor-not-allowed opacity-40' : 'cursor-pointer'}`}>
            Vídeo
            <input
              type="file"
              accept="video/*"
              className="sr-only"
              disabled={photoCount > 0}
              onChange={(event) => { void takeFile(event.target.files?.[0], 'video'); event.target.value = ''; }}
            />
          </label>
        </div>
        {reading && <p className="text-sm text-[#C17A4A]/80">Preparando el archivo…</p>}
      </div>
    </section>
  );
}

function EventEditSheet({
  event,
  onClose,
  onSaved,
}: {
  event: SwayEvent;
  onClose: () => void;
  onSaved: (event: SwayEvent) => void;
}) {
  const [title, setTitle] = useState(event.title);
  const [day, setDay] = useState(event.day);
  const [description, setDescription] = useState(event.description || '');
  const [audience, setAudience] = useState(event.audience || 'Todos');
  const [visibility, setVisibility] = useState<'public' | 'private'>(event.visibility === 'private' ? 'private' : 'public');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const save = async () => {
    if (busy) return;
    if (!title.trim() || !day.trim()) {
      setNote('Escribe el nombre y la fecha / hora.');
      return;
    }
    setBusy(true);
    setNote('');
    try {
      const result = await swayApi.updateEvent(event.id, {
        title: title.trim(),
        day: day.trim(),
        description: description.trim(),
        audience,
        visibility,
      });
      onSaved(result.event);
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[#0c0c0c]/65 px-3 py-5 backdrop-blur-[3px]" role="dialog" aria-modal="true">
      <div
        className="sway-card max-h-[86dvh] w-full phl:max-h-[92dvh] max-w-md overflow-y-auto rounded-[1.35rem] border border-[#b0947a]/25 px-5 py-5"
        style={{ background: 'linear-gradient(180deg, #3a1a1c 0%, #102038 100%)' }}
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-[0.68rem] tracking-[0.14em] text-[#C17A4A]/75">MIS EVENTOS</p>
            <p className="mt-1 font-sway text-[1.45rem] leading-none text-[#f3ebe3]">Editar evento</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="rounded-full border border-[#b0947a]/35 p-2">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="space-y-3">
          <label className="block">
            <span className="text-[0.68rem] tracking-[0.1em] text-[#f3ebe3]/74">Nombre</span>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className="mt-1.5 h-11 w-full rounded-2xl border border-[#b0947a]/25 bg-[#16120f]/70 px-3.5 text-sm text-[#f3ebe3] outline-none"
            />
          </label>
          <label className="block">
            <span className="text-[0.68rem] tracking-[0.1em] text-[#f3ebe3]/74">Fecha y hora</span>
            <input
              value={day}
              onChange={(event) => setDay(event.target.value)}
              className="mt-1.5 h-11 w-full rounded-2xl border border-[#b0947a]/25 bg-[#16120f]/70 px-3.5 text-sm text-[#f3ebe3] outline-none"
            />
          </label>
          <label className="block">
            <span className="text-[0.68rem] tracking-[0.1em] text-[#f3ebe3]/74">Descripción</span>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value.slice(0, 280))}
              rows={3}
              className="mt-1.5 w-full resize-none rounded-2xl border border-[#b0947a]/25 bg-[#16120f]/70 px-3.5 py-2.5 text-sm text-[#f3ebe3] outline-none"
            />
          </label>
          <div>
            <p className="text-[0.68rem] tracking-[0.1em] text-[#f3ebe3]/74">Público</p>
            <div className="mt-2 flex gap-2">
              {(['Parejas', 'Mujeres', 'Todos'] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setAudience(item)}
                  className={`h-9 rounded-full px-3 text-[0.78rem] ${audience === item ? 'sway-clay' : 'sway-outline'}`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
          <VisibilityPick value={visibility} onChange={setVisibility} context="event" />
          <button
            type="button"
            disabled={busy}
            onClick={() => void save()}
            className="sway-clay mt-2 flex h-12 w-full items-center justify-center rounded-2xl disabled:opacity-50"
          >
            {busy ? 'Guardando…' : 'Guardar cambios'}
          </button>
          {note && <p className="text-center text-[0.78rem] text-[#e0b08a]">{note}</p>}
        </div>
      </div>
    </div>
  );
}

function EventCompose({ mode, onClose, onCreated }: { mode: Mode; onClose: () => void; onCreated: () => void }) {
  const [title, setTitle] = useState('');
  const [day, setDay] = useState('');
  const [description, setDescription] = useState('');
  const [audience, setAudience] = useState('Todos');
  const [whatsapp, setWhatsapp] = useState('');
  const [note, setNote] = useState('');
  const [visibility, setVisibility] = useState<'public' | 'private'>('public');
  const [media, setMedia] = useState<SwayPostMedia[]>([]);
  const [busy, setBusy] = useState(false);
  const [reading, setReading] = useState(false);
  const hasVideo = media.some((item) => item.kind === 'video');
  const photoCount = media.filter((item) => item.kind === 'image').length;
  const DESC_MAX = 180;

  const create = async () => {
    if (busy || reading) return;
    if (!title.trim() || !day.trim()) {
      setNote('Escribe el nombre y la fecha / hora.');
      return;
    }
    if (hasVideo && photoCount > 0) {
      setNote('Fotos o vídeo, no los dos.');
      return;
    }
    if (hasVideo && media.length !== 1) {
      setNote('Exactamente 1 vídeo por evento.');
      return;
    }
    if (photoCount > 2) {
      setNote('Máximo 2 fotos por evento.');
      return;
    }
    setBusy(true);
    setNote('');
    try {
      await swayApi.createEvent({
        title: title.trim(),
        day: day.trim(),
        description: description.trim().slice(0, DESC_MAX),
        audience,
        visibility,
        media,
        whatsapp: whatsapp.trim(),
      }, mode);
      onCreated();
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo crear.');
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 px-3 py-5">
      <div className="max-h-[88dvh] w-full phl:max-h-[92dvh] max-w-md overflow-y-auto rounded-[1.4rem] border border-[#C17A4A]/28 bg-[linear-gradient(180deg,#102038_0%,#0c0c0c_42%,#081422_100%)] px-5 pb-6 pt-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[0.62rem] tracking-[0.22em] text-[#C17A4A]/85">NUEVO EVENTO</p>
            <h2 className="mt-1 font-sway text-[2.55rem] leading-none text-[#f3ebe3]">Abrir casa</h2>
            <p className="mt-2 max-w-[16rem] text-[0.72rem] leading-snug text-[#f3ebe3]/74">
              Formulario propio de Eventos. Distinto a publicar un post.
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="rounded-full border border-[#b0947a]/28 p-2">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <section className="rounded-[1.15rem] border border-[#C17A4A]/22 bg-black/25 p-3.5">
            <p className="text-[0.62rem] tracking-[0.18em] text-[#C17A4A]/80">1 · NOMBRE</p>
            <input
              className="sway-field mt-2"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Cómo se llama el encuentro"
            />
          </section>

          <section className="rounded-[1.15rem] border border-[#C17A4A]/35 bg-[#C17A4A]/08 p-3.5">
            <p className="text-[0.62rem] tracking-[0.18em] text-[#C17A4A]/90">2 · FECHA Y HORA</p>
            <input
              className="sway-field mt-2 border-[#C17A4A]/35"
              value={day}
              onChange={(event) => setDay(event.target.value)}
              placeholder="Ej. Sábado 21 · 9 pm"
            />
          </section>

          <section className="rounded-[1.15rem] border border-[#b0947a]/18 bg-black/20 p-3.5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[0.62rem] tracking-[0.18em] text-[#f3ebe3]/55">3 · DESCRIPCIÓN CORTA</p>
              <span className="tabular-nums text-[0.68rem] text-[#f3ebe3]/35">{description.length}/{DESC_MAX}</span>
            </div>
            <textarea
              className="sway-field mt-2 h-20 py-2"
              maxLength={DESC_MAX}
              value={description}
              onChange={(event) => setDescription(event.target.value.slice(0, DESC_MAX))}
              placeholder="Ambiente, tono, qué esperar — sin dirección"
            />
          </section>

          <MediaSlots
            media={media}
            setMedia={setMedia}
            reading={reading}
            setReading={setReading}
            setNote={setNote}
            optional
          />

          <Choice title="Quién puede llegar / ver" options={['Parejas', 'Mujeres', 'Todos']} selected={[audience]} onToggle={setAudience} />
          <VisibilityPick value={visibility} onChange={setVisibility} context="event" />

          <div>
            <Field
              label="WhatsApp (opcional)"
              value={whatsapp}
              onChange={setWhatsapp}
              inputMode="numeric"
              autoComplete="tel"
            />
            <p className="mt-1.5 text-[0.72rem] leading-snug text-[#f3ebe3]/72">
              No es obligatorio. El contacto principal es «Me interesa» en la app.
            </p>
          </div>

          <div className="rounded-[1.05rem] border border-[#b0947a]/16 bg-[#1c1816]/35 px-3.5 py-3">
            <p className="text-[0.78rem] leading-relaxed text-[#f3ebe3]/62">
              La dirección no se publica. Quien diga «Me interesa» te pide información; tú decides a quién responder.
            </p>
          </div>

          {note && <p className="text-sm text-[#e0b08a]">{note}</p>}
          <button type="button" className="sway-clay h-12 w-full rounded-2xl disabled:opacity-50" disabled={busy || reading} onClick={() => void create()}>
            {busy ? 'Publicando…' : reading ? 'Espera…' : 'Publicar evento'}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Nuevo post: solo modelos/creadoras (el servidor rechaza a los usuarios). */
function Compose({ person: _person, mode: _mode, onClose, onPosted }: { person: SwayPerson; mode: Mode; onClose: () => void; onPosted: () => void }) {
  const [note, setNote] = useState('');
  const [body, setBody] = useState('');
  const [visibility, setVisibility] = useState<'public' | 'private' | 'fans' | 'exclusive'>('public');
  const [priceTokens, setPriceTokens] = useState(50);
  const [media, setMedia] = useState<SwayPostMedia[]>([]);
  const [busy, setBusy] = useState(false);
  const [reading, setReading] = useState(false);
  const hasVideo = media.some((item) => item.kind === 'video');
  const photoCount = media.filter((item) => item.kind === 'image').length;

  const publish = async () => {
    if (busy) return;
    const text = body.trim();
    if (text.length > POST_BODY_MAX) {
      setNote(`El texto puede tener hasta ${POST_BODY_MAX} caracteres.`);
      return;
    }
    if (text.length < 2 && media.length === 0) {
      setNote('Escribe algo o elige foto(s) o un vídeo.');
      return;
    }
    if (hasVideo && photoCount > 0) {
      setNote('Fotos o vídeo, no los dos.');
      return;
    }
    if (hasVideo && media.length !== 1) {
      setNote('Exactamente 1 vídeo por post.');
      return;
    }
    const maxPhotos = visibility === 'fans' || visibility === 'exclusive' ? 3 : 2;
    if (photoCount > maxPhotos) {
      setNote(`Máximo ${maxPhotos} fotos por post.`);
      return;
    }
    if (visibility === 'exclusive' && (!Number.isFinite(priceTokens) || priceTokens < 20 || priceTokens > 500)) {
      setNote('El precio del contenido exclusivo debe estar entre 20 y 500 tokens.');
      return;
    }
    setBusy(true);
    setNote('');
    try {
      await swayApi.post({
        body: text.slice(0, POST_BODY_MAX),
        media,
        visibility,
        priceTokens: visibility === 'exclusive' ? priceTokens : undefined,
      });
      onPosted();
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo publicar.');
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-end justify-center bg-black/75 px-3 pb-3 pt-5 sm:items-center md:backdrop-blur-[3px] phl:py-2">
      <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-[1.1rem] border border-[#b0947a]/20 bg-[#121010] px-5 pb-5 pt-4 shadow-[0_-12px_40px_rgba(0,0,0,0.5)] md:max-w-lg md:rounded-[1.35rem] md:px-7 md:pb-7 md:pt-6 md:shadow-[0_30px_80px_rgba(0,0,0,0.6)] phl:max-h-[calc(100dvh-1rem)] phl:max-w-2xl phl:px-6 phl:pb-0 phl:pt-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-sway text-[1.9rem] leading-none text-[#f3ebe3] phl:text-[1.5rem]">Nuevo post</h2>
            <p className="mt-1.5 text-[0.74rem] text-[#f3ebe3]/76 phl:mt-1">Tú decides quién lo ve y quién comenta.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="rounded-[0.6rem] border border-[#b0947a]/25 p-2 text-[#f3ebe3]/70"><X className="h-4 w-4" /></button>
        </div>
        <div className="mt-4 space-y-4 phl:mt-3 phl:space-y-3">
          <div>
            <textarea
              className="sway-field h-24 py-3 phl:h-16 phl:py-2"
              maxLength={POST_BODY_MAX}
              placeholder={hasVideo ? 'Un texto corto para tu vídeo' : '¿Qué quieres compartir hoy?'}
              value={body}
              onChange={(event) => setBody(event.target.value.slice(0, POST_BODY_MAX))}
            />
            <p className="mt-1 text-right tabular-nums text-[0.68rem] text-[#f3ebe3]/72">{body.length}/{POST_BODY_MAX}</p>
          </div>
          <VisibilityPick
            value={visibility}
            onChange={setVisibility}
            allowFans={_person.fanClubEnabled !== false}
            allowExclusive
            priceTokens={priceTokens}
            onPriceChange={setPriceTokens}
          />
          <MediaSlots
            media={media}
            setMedia={setMedia}
            reading={reading}
            setReading={setReading}
            setNote={setNote}
            maxPhotos={visibility === 'fans' || visibility === 'exclusive' ? 3 : 2}
            maxVideoSeconds={visibility === 'fans' || visibility === 'exclusive' ? 60 : 15}
          />
          {note && <p className="text-sm text-[#e0b08a]">{note}</p>}
          <div className="phl:sticky phl:bottom-0 phl:z-10 phl:-mx-6 phl:border-t phl:border-[#b0947a]/12 phl:bg-[#121010] phl:px-6 phl:pb-3 phl:pt-2.5">
            <button
              type="button"
              className="h-12 w-full rounded-[0.8rem] bg-[#C17A4A] text-[1rem] font-medium tracking-[0.03em] text-[#16110d] shadow-[0_10px_24px_rgba(193,122,74,0.3)] transition-opacity disabled:opacity-50 phl:h-11 phl:shadow-none"
              disabled={busy || reading}
              onClick={() => void publish()}
            >
              {busy ? 'Publicando…' : reading ? 'Espera…' : 'Publicar'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}


function AdaptiveFlow({ type, onDone }: { type: ProfilePick; onDone: (profile: SwayPerson) => void }) {
  const [picks, setPicks] = useState<string[]>([]);
  const [follow, setFollow] = useState('');
  const [women, setWomen] = useState('');
  const [step, setStep] = useState(0);
  const [phase, setPhase] = useState<'ask' | 'leaving' | 'done'>('ask');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [hint, setHint] = useState('');
  const questions = questionsForAdaptive(type, picks);
  const current = questions[Math.min(step, Math.max(questions.length - 1, 0))];
  const total = Math.max(questions.length, 1);
  const progress = total > 1 ? step / (total - 1) : 1;

  const goNext = async (nextPicks: string[], nextFollow: string, nextWomen: string) => {
    const upcoming = questionsForAdaptive(type, nextPicks);
    setPhase('leaving');
    await new Promise((resolve) => setTimeout(resolve, 280));
    if (step + 1 >= upcoming.length) {
      const result = await swayApi.adaptive({
        picks: nextPicks,
        ...(nextFollow ? { follow: nextFollow } : {}),
        ...(nextWomen ? { women: nextWomen } : {}),
      });
      setPhase('done');
      await new Promise((resolve) => setTimeout(resolve, 640));
      onDone(result.profile);
      return;
    }
    setStep((value) => value + 1);
    setHint('');
    setPhase('ask');
    setBusy(false);
  };

  const chooseOne = async (option: string) => {
    if (busy || !current || current.max !== 1 || phase !== 'ask') return;
    softVibrate();
    setBusy(true);
    setError('');
    const nextFollow = current.key === 'follow' ? option : follow;
    const nextWomen = current.key === 'women' ? option : women;
    if (current.key === 'follow') setFollow(option);
    if (current.key === 'women') setWomen(option);
    try {
      await new Promise((resolve) => setTimeout(resolve, 160));
      await goNext(picks, nextFollow, nextWomen);
    } catch (err) {
      setBusy(false);
      setPhase('ask');
      setError(err instanceof Error ? err.message : 'No se pudo guardar.');
    }
  };

  const togglePick = (option: string) => {
    if (busy || phase !== 'ask') return;
    softVibrate();
    setHint('');
    setPicks((list) => {
      if (list.includes(option)) return list.filter((item) => item !== option);
      if (list.length >= 2) {
        setHint('Puedes elegir hasta dos.');
        return list;
      }
      return [...list, option];
    });
  };

  const continuePicks = async () => {
    if (busy || picks.length < 1) return;
    softVibrate();
    setBusy(true);
    setError('');
    try {
      await goNext(picks, follow, women);
    } catch (err) {
      setBusy(false);
      setPhase('ask');
      setError(err instanceof Error ? err.message : 'No se pudo guardar.');
    }
  };

  if (phase === 'done') {
    return (
      <div className="relative mx-auto flex h-dvh min-h-[100svh] w-full max-w-md flex-col items-center justify-center overflow-hidden px-8" style={{ background: quizBackdrop }}>
        <p className="text-center font-sway text-[2rem] leading-snug text-[#f3ebe3]">Tu perfil está listo</p>
      </div>
    );
  }

  return (
    <div className="relative mx-auto flex h-dvh min-h-[100svh] w-full max-w-md flex-col overflow-hidden px-7" style={{ background: quizBackdrop }}>
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.2] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 220 220' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.7'/%3E%3C/svg%3E\")",
        }}
      />
      <div className="relative pt-10 text-center">
        <p className="text-[0.8rem] tracking-[0.2em] text-[#c4a48a]/90">PREGUNTA {Math.min(step + 1, total)} DE {total}</p>
        <div className="mx-auto mt-3 h-px w-[88%] overflow-hidden bg-[#b0947a]/25">
          <div className="h-full bg-[#e8d5c0]/70 transition-[width] duration-500 ease-out" style={{ width: `${Math.max(8, progress * 100)}%` }} />
        </div>
      </div>
      <div
        key={`${current?.key || step}`}
        className={`relative mt-[9%] flex flex-1 flex-col items-center ${phase === 'leaving' ? 'opacity-0 -translate-y-1.5' : 'opacity-100 translate-y-0'} transition-all duration-[340ms] ease-out`}
      >
        <h1 className="max-w-[22rem] text-center font-sway text-[clamp(1.6rem,6.5vw,1.95rem)] font-medium leading-[1.28] text-[#f3ebe3]" style={{ textShadow: '0 0 18px rgba(232,238,246,0.18)' }}>
          {current?.prompt}
        </h1>
        {current?.max === 2 && <p className="mt-3 text-[0.86rem] tracking-[0.06em] text-[#c4a48a]/80">Hasta dos</p>}
        <div className="mt-8 flex w-full flex-col items-center gap-3.5">
          {(current?.options || []).map((label) => {
            const on = current?.max === 2 ? picks.includes(label) : (current?.key === 'follow' ? follow === label : women === label);
            return (
              <button
                key={label}
                type="button"
                disabled={busy}
                onClick={() => (current?.max === 2 ? togglePick(label) : chooseOne(label))}
                className={`sway-select flex min-h-[3.5rem] w-[92%] max-w-[23rem] items-center justify-center px-5 py-3.5 text-center font-sway text-[1.08rem] leading-snug ${on ? 'sway-select-on' : ''}`}
              >
                {label}
              </button>
            );
          })}
        </div>
        {hint && <p className="mt-4 text-sm text-[#e0b08a]">{hint}</p>}
        {error && <p className="mt-4 text-sm text-[#e0b08a]">{error}</p>}
        {current?.max === 2 && (
          <button type="button" disabled={busy || picks.length < 1} onClick={continuePicks} className="sway-select sway-select-on mt-8 flex h-12 w-[92%] max-w-[23rem] items-center justify-center font-sway text-[1.08rem] disabled:opacity-40">
            Continuar
          </button>
        )}
      </div>
    </div>
  );
}

const NOTIFY_PREF_KEY = 'sway_notify_on';

function loadNotifyPref() {
  try {
    const raw = localStorage.getItem(NOTIFY_PREF_KEY);
    if (raw === '0') return false;
    if (raw === '1') return true;
  } catch {
    /* ignore */
  }
  return true;
}

function saveNotifyPref(on: boolean) {
  try {
    localStorage.setItem(NOTIFY_PREF_KEY, on ? '1' : '0');
  } catch {
    /* ignore */
  }
}

type SettingsPanel =
  | 'home'
  | 'nick'
  | 'email'
  | 'city'
  | 'password'
  | 'notify'
  | 'privacy'
  | 'want'
  | 'terms'
  | 'privacy-policy'
  | 'sensitive'
  | 'adult'
  | 'refunds'
  | 'blocked'
  | 'security-activity'
  | 'panic';

function SettingsScreen({
  person,
  initialPanel = 'home',
  onClose,
  onProfile,
  onLogout,
}: {
  person: SwayPerson;
  initialPanel?: SettingsPanel;
  onClose: () => void;
  onProfile: (person: SwayPerson) => void;
  onLogout: () => void;
}) {
  const { lang } = useI18n();
  const [panel, setPanel] = useState<SettingsPanel>(initialPanel);
  const [wantTypes, setWantTypes] = useState<SwayModelType[]>(() =>
    person.wantTypes?.length ? person.wantTypes : [...MODEL_TYPES]
  );
  useEffect(() => {
    setWantTypes(person.wantTypes?.length ? person.wantTypes : [...MODEL_TYPES]);
  }, [person.wantTypes?.join(',')]);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [nick, setNick] = useState(() => person.alias.split('&')[0]?.trim() || person.alias);
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [cityQuery, setCityQuery] = useState(cityName(person.city) || '');
  const [place, setPlace] = useState<{ m: string; d: string } | null>(null);
  const [notifyOn, setNotifyOn] = useState(loadNotifyPref);
  const [visibleTo, setVisibleTo] = useState<SeekGender[]>(() => {
    if (person.visibleTo?.length) return person.visibleTo;
    if (person.seekGenders?.length) return person.seekGenders;
    return VISIBILITY_OPTIONS.map((item) => item.id);
  });
  const [logoutAsk, setLogoutAsk] = useState(false);
  const [panicCodeDraft, setPanicCodeDraft] = useState(() => loadPanicCode());
  const [showPanicCode, setShowPanicCode] = useState(false);

  useEffect(() => {
    swayApi
      .account()
      .then((data) => {
        setEmail(data.email || '');
        setNick(data.alias.split('&')[0]?.trim() || data.alias);
        setCityQuery(data.city || cityName(person.city) || '');
        if (data.city && data.department) setPlace({ m: data.city, d: data.department });
      })
      .catch(() => undefined);
  }, [person.id]);

  const citySuggestions = useMemo(() => searchColombiaPlaces(cityQuery, 8), [cityQuery]);

  const openPanel = (next: SettingsPanel) => {
    if (person.userLevel === 'fantasma' && next !== 'want') {
      askGuestAccount();
      return;
    }
    setNote('');
    setPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPanel(next);
  };

  const saveNick = async () => {
    setNote('');
    const shape = validateNick(nick.trim());
    if (!shape.ok) {
      setNote(shape.message || 'Revisa el nick.');
      return;
    }
    setBusy(true);
    try {
      const result = await swayApi.updateNick(nick.trim());
      onProfile(result.profile);
      setNote('Nick actualizado.');
      setPanel('home');
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setBusy(false);
    }
  };

  const saveEmail = async () => {
    setNote('');
    setBusy(true);
    try {
      const result = await swayApi.updateEmail(email.trim(), password);
      setEmail(result.email);
      onProfile(result.profile);
      setPassword('');
      setNote('Correo actualizado.');
      setPanel('home');
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setBusy(false);
    }
  };

  const saveCity = async () => {
    setNote('');
    if (!place) {
      setNote('Elige una ciudad de la lista.');
      return;
    }
    setBusy(true);
    try {
      const result = await swayApi.updateCity(place.m, place.d);
      onProfile(result.profile);
      setCityQuery(cityName(result.profile.city) || place.m);
      setNote('Ciudad actualizada.');
      setPanel('home');
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setBusy(false);
    }
  };

  const savePassword = async () => {
    setNote('');
    const shape = validatePassword(newPassword);
    if (!shape.ok) {
      setNote(shape.message);
      return;
    }
    if (newPassword !== confirmPassword) {
      setNote('Las claves deben coincidir.');
      return;
    }
    setBusy(true);
    try {
      const res = await swayApi.updatePassword(password, newPassword);
      if (res.token) saveToken(res.token);
      setPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setNote('Contraseña actualizada. Tus otras sesiones fueron cerradas.');
      setPanel('home');
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setBusy(false);
    }
  };

  const savePrivacy = async () => {
    setNote('');
    if (visibleTo.length === 0) {
      setNote('Elige al menos una opción.');
      return;
    }
    setBusy(true);
    try {
      const seekGenders = person.seekGenders?.length ? person.seekGenders : visibleTo;
      const result = await swayApi.savePrefs({
        seekGenders,
        visibleTo,
        seekAgeMin: person.seekAgeMin || 18,
        seekAgeMax: person.seekAgeMax || 70,
      });
      onProfile(result.profile);
      setNote('Privacidad actualizada.');
      setPanel('home');
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setBusy(false);
    }
  };

  const saveWantTypes = async () => {
    setNote('');
    if (wantTypes.length === 0) {
      setNote('Elige al menos una opción.');
      return;
    }
    setBusy(true);
    try {
      const result = await swayApi.savePreferences(wantTypes);
      onProfile(result.profile);
      setNote('Preferencias guardadas. Tu Inicio ya muestra lo que elegiste.');
      setPanel('home');
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setBusy(false);
    }
  };

  const allVisible = visibleTo.length === VISIBILITY_OPTIONS.length;
  const toggleVisible = (id: SeekGender) => {
    if (visibleTo.includes(id)) {
      if (visibleTo.length <= 1) return;
      setVisibleTo(visibleTo.filter((item) => item !== id));
      return;
    }
    setVisibleTo([...visibleTo, id]);
  };

  const fieldClass =
    'sway-field h-11 w-full rounded-[0.45rem] px-3.5 text-left font-sway text-[1rem] outline-none placeholder:text-[#f3ebe3]/35';

  const Row = ({ label, value, onClick }: { label: string; value?: string; onClick: () => void }) => (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-between gap-3 border-b border-[#b0947a]/12 px-1 py-2.5 text-left last:border-0"
    >
      <span className="min-w-0">
        <span className="block font-sway text-[1.05rem] text-[#f3ebe3]">{label}</span>
        {value ? <span className="mt-0.5 block truncate text-[0.74rem] text-[#f3ebe3]/74">{value}</span> : null}
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-[#b0947a]/55" />
    </button>
  );

  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <section className="sway-card rounded-[1rem] px-3 py-0.5">
      <p className="px-1 pb-0.5 pt-2 text-[0.64rem] tracking-[0.12em] text-[#C17A4A]/70">{title}</p>
      {children}
    </section>
  );

  const Back = ({ title }: { title: string }) => (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => {
          setNote('');
          setPanel('home');
        }}
        aria-label="Volver"
        className="rounded-full border border-[#b0947a]/28 p-2"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <h3 className="font-sway text-[1.45rem] text-[#f3ebe3]">{title}</h3>
    </div>
  );

  return (
    <div className="sway-panel-sheet fixed inset-0 z-50 mx-auto flex max-w-md flex-col sway-notices-backdrop text-[#f3ebe3]">
      <div className="flex items-center justify-between px-5 pt-5 md:px-7 md:pt-7 phl:pt-3">
        <div>
          <h2 className="font-sway text-[2.2rem] leading-none tracking-[0.02em] text-[#f3ebe3] phl:text-[1.7rem]">
            {panel === 'home' ? 'Configuración' : panel === 'want' ? 'Preferencias' : 'Cuenta'}
          </h2>
          {panel === 'home' && (
            <p className="mt-1.5 text-sm text-[#f3ebe3]/74 phl:hidden">Gestiona tu cuenta y preferencias.</p>
          )}
        </div>
        <button type="button" onClick={onClose} aria-label="Cerrar" className="rounded-full border border-[#b0947a]/28 p-2">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 flex-1 space-y-2 overflow-y-auto px-5 pb-8">
        {panel === 'home' && (
          <>
            <Section title="IDIOMA">
              <LanguageToggle variant="row" />
            </Section>
            {person.profileKind === 'cliente' && (
              <Section title="QUÉ QUIERO VER">
                <Row label="Qué quiero ver" value={wantTypesSummary(person.wantTypes)} onClick={() => openPanel('want')} />
              </Section>
            )}
            <Section title="CUENTA">
              <Row label="Cambiar nick" value={person.alias} onClick={() => openPanel('nick')} />
              <Row label="Cambiar correo" value={email || '—'} onClick={() => openPanel('email')} />
              <Row label="Cambiar ciudad" value={cityName(person.city) || '—'} onClick={() => openPanel('city')} />
              <Row label="Cambiar contraseña" onClick={() => openPanel('password')} />
            </Section>
            <Section title="NOTIFICACIONES">
              <Row
                label="Notificaciones"
                value={notifyOn ? 'Activadas' : 'Desactivadas'}
                onClick={() => openPanel('notify')}
              />
            </Section>
            <Section title="PRIVACIDAD">
              <Row label="Quién puede verme" onClick={() => openPanel('privacy')} />
            </Section>
            <Section title="SEGURIDAD">
              <Row
                label="Botón de pánico (Calculadora)"
                value="Código de regreso"
                onClick={() => {
                  setNote('');
                  setPanicCodeDraft(loadPanicCode());
                  setPanel('panic');
                }}
              />
              <Row label="Usuarios bloqueados" onClick={() => openPanel('blocked')} />
              <Row label="Actividad de seguridad" onClick={() => openPanel('security-activity')} />
              <Row
                label="Cerrar sesión en otros dispositivos"
                onClick={async () => {
                  if (person.userLevel === 'fantasma') {
                    askGuestAccount();
                    return;
                  }
                  setBusy(true);
                  setNote('');
                  try {
                    const res = await swayApi.logoutAllDevices();
                    if (res.token) saveToken(res.token);
                    setNote('Se cerraron todas las demás sesiones activas.');
                  } catch (err) {
                    setNote(err instanceof Error ? err.message : 'No se pudieron cerrar las sesiones.');
                  } finally {
                    setBusy(false);
                  }
                }}
              />
            </Section>
            <Section title="SESIÓN">
              <button
                type="button"
                onClick={() => setLogoutAsk(true)}
                className="flex w-full items-center justify-between gap-3 px-1 py-2.5 text-left"
              >
                <span className="font-sway text-[1.05rem] text-[#e8a0a0]">Cerrar sesión</span>
              </button>
            </Section>
            <Section title="LEGAL">
              {LEGAL_DOCUMENTS.map((rawDoc) => {
                const doc = translateLegalDoc(rawDoc, lang);
                return (
                  <Row
                    key={doc.id}
                    label={doc.title}
                    onClick={() => openPanel(doc.id === 'privacy' ? 'privacy-policy' : doc.id)}
                  />
                );
              })}
            </Section>
            {note && panel === 'home' && <p className="text-center text-[0.82rem] text-[#e0b08a]">{note}</p>}
          </>
        )}

        {panel === 'panic' && (
          <div className="space-y-3">
            <Back title="Botón de pánico" />
            <div className="sway-card space-y-3 rounded-[1rem] px-4 py-4">
              <p className="text-[0.82rem] leading-relaxed text-[#f3ebe3]/75">
                El botón discreto de calculadora en la esquina inferior derecha abre una calculadora a pantalla completa. Para regresar a la app, escribe tu código numérico y presiona <span className="font-medium text-[#f0c9a6]">=</span>.
              </p>
              <div>
                <label htmlFor="panic-code-input" className="mb-1.5 block text-[0.68rem] uppercase tracking-[0.14em] text-[#d8c4a8]/75">
                  Código de regreso (2 a 10 dígitos)
                </label>
                <input
                  id="panic-code-input"
                  type={showPanicCode ? 'text' : 'password'}
                  inputMode="numeric"
                  maxLength={10}
                  value={panicCodeDraft}
                  onChange={(event) => {
                    setPanicCodeDraft(event.target.value.replace(/\D/g, '').slice(0, 10));
                    setNote('');
                  }}
                  placeholder="123"
                  className={fieldClass}
                />
                <button
                  type="button"
                  onClick={() => setShowPanicCode((v) => !v)}
                  className="mt-1.5 text-[0.74rem] text-[#C17A4A]"
                >
                  {showPanicCode ? 'Ocultar código' : 'Mostrar código'}
                </button>
              </div>
              {note && <p className="text-[0.8rem] text-[#e0b08a]">{note}</p>}
              <button
                type="button"
                onClick={() => {
                  const res = savePanicCode(panicCodeDraft);
                  if (!res.ok) {
                    setNote(res.error);
                    return;
                  }
                  setPanicCodeDraft(res.code);
                  setNote(`Código guardado (${res.code} = para volver).`);
                }}
                className="sway-select sway-select-on flex h-11 w-full items-center justify-center"
              >
                Guardar código
              </button>
            </div>
          </div>
        )}

        {panel === 'nick' && (
          <div className="space-y-3">
            <Back title="Cambiar nick" />
            <input className={fieldClass} value={nick} onChange={(event) => setNick(event.target.value)} maxLength={18} aria-label="Nuevo nick" />
            <p className="text-[0.72rem] text-[#f3ebe3]/58">3–18 caracteres, empieza con letra, sin espacios.</p>
            {note && <p className="text-[0.82rem] text-[#e0b08a]">{note}</p>}
            <button type="button" disabled={busy} onClick={() => void saveNick()} className="sway-select sway-select-on flex h-11 w-full items-center justify-center disabled:opacity-50">
              {busy ? 'Guardando…' : 'Guardar nick'}
            </button>
          </div>
        )}

        {panel === 'email' && (
          <div className="space-y-3">
            <Back title="Cambiar correo" />
            <input
              className={fieldClass}
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              aria-label="Nuevo correo"
            />
            <input
              className={fieldClass}
              type={showPass ? 'text' : 'password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Contraseña actual"
              autoComplete="current-password"
              aria-label="Contraseña actual"
            />
            <button type="button" className="text-[0.78rem] text-[#C17A4A]" onClick={() => setShowPass((on) => !on)}>
              {showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            </button>
            {note && <p className="text-[0.82rem] text-[#e0b08a]">{note}</p>}
            <button type="button" disabled={busy} onClick={() => void saveEmail()} className="sway-select sway-select-on flex h-11 w-full items-center justify-center disabled:opacity-50">
              {busy ? 'Guardando…' : 'Guardar correo'}
            </button>
          </div>
        )}

        {panel === 'city' && (
          <div className="space-y-3">
            <Back title="Cambiar ciudad" />
            <input
              className={fieldClass}
              value={cityQuery}
              onChange={(event) => {
                setCityQuery(event.target.value);
                setPlace(null);
              }}
              placeholder="Buscar ciudad"
              aria-label="Buscar ciudad"
            />
            {place && <p className="text-[0.82rem] text-[#a8d4b4]">{formatPlace(place)}</p>}
            <div className="sway-card max-h-56 overflow-y-auto rounded-[0.95rem]">
              {citySuggestions.map((item) => (
                <button
                  key={`${item.m}-${item.d}`}
                  type="button"
                  onClick={() => {
                    setPlace(item);
                    setCityQuery(item.m);
                  }}
                  className="block w-full border-b border-[#b0947a]/10 px-3.5 py-2.5 text-left last:border-0"
                >
                  <span className="block font-sway text-[1rem] text-[#f3ebe3]">{formatPlace(item)}</span>
                </button>
              ))}
            </div>
            {note && <p className="text-[0.82rem] text-[#e0b08a]">{note}</p>}
            <button type="button" disabled={busy} onClick={() => void saveCity()} className="sway-select sway-select-on flex h-11 w-full items-center justify-center disabled:opacity-50">
              {busy ? 'Guardando…' : 'Guardar ciudad'}
            </button>
          </div>
        )}

        {panel === 'password' && (
          <div className="space-y-3">
            <Back title="Cambiar contraseña" />
            <input
              className={fieldClass}
              type={showPass ? 'text' : 'password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Contraseña actual"
              autoComplete="current-password"
            />
            <input
              className={fieldClass}
              type={showPass ? 'text' : 'password'}
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              placeholder="Nueva contraseña"
              autoComplete="new-password"
            />
            <input
              className={fieldClass}
              type={showPass ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Repite la nueva contraseña"
              autoComplete="new-password"
            />
            <button type="button" className="text-[0.78rem] text-[#C17A4A]" onClick={() => setShowPass((on) => !on)}>
              {showPass ? 'Ocultar' : 'Mostrar'}
            </button>
            <p className="text-[0.72rem] text-[#f3ebe3]/58">Mínimo 8 caracteres, una mayúscula y un número.</p>
            {note && <p className="text-[0.82rem] text-[#e0b08a]">{note}</p>}
            <button type="button" disabled={busy} onClick={() => void savePassword()} className="sway-select sway-select-on flex h-11 w-full items-center justify-center disabled:opacity-50">
              {busy ? 'Guardando…' : 'Guardar contraseña'}
            </button>
          </div>
        )}

        {panel === 'notify' && (
          <div className="space-y-3">
            <Back title="Notificaciones" />
            <button
              type="button"
              onClick={() => {
                const next = !notifyOn;
                setNotifyOn(next);
                saveNotifyPref(next);
                setNote(next ? 'Notificaciones activadas.' : 'Notificaciones desactivadas.');
              }}
              className={`sway-select flex h-12 w-full items-center justify-between rounded-[0.85rem] px-4 ${notifyOn ? 'sway-select-on' : 'border-[#b0947a]/18'}`}
            >
              <span className="font-sway text-[1.05rem]">{notifyOn ? 'Activadas' : 'Desactivadas'}</span>
              <span className="text-[0.78rem] text-[#f3ebe3]/55">{notifyOn ? 'Toca para desactivar' : 'Toca para activar'}</span>
            </button>
            <p className="text-[0.78rem] leading-relaxed text-[#f3ebe3]/74">
              Controla si quieres recibir avisos de la sala en este dispositivo.
            </p>
            {note && <p className="text-[0.82rem] text-[#e0b08a]">{note}</p>}
          </div>
        )}

        {panel === 'want' && (
          <div className="space-y-3">
            <Back title="Qué quiero ver" />
            <p className="text-[0.82rem] leading-relaxed text-[#f3ebe3]/55">
              Elige lo que quieres ver en Explorar e Inicio. Puedes cambiarlo cuando quieras.
            </p>
            <WantTypesPicker value={wantTypes} onChange={setWantTypes} />
            {note && <p className="text-[0.82rem] text-[#e0b08a]">{note}</p>}
            <button
              type="button"
              disabled={busy || wantTypes.length === 0}
              onClick={() => void saveWantTypes()}
              className="sway-select sway-select-on flex h-11 w-full items-center justify-center disabled:opacity-50"
            >
              {busy ? 'Guardando…' : 'Guardar preferencias'}
            </button>
          </div>
        )}

        {panel === 'privacy' && (
          <div className="space-y-3">
            <Back title="Privacidad" />
            <p className="text-[0.82rem] leading-relaxed text-[#f3ebe3]/55">Elige quién puede verte en Explorar.</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setVisibleTo(allVisible ? ['parejas'] : VISIBILITY_OPTIONS.map((item) => item.id))}
                className={`sway-select rounded-full px-3 py-1.5 text-[0.88rem] ${allVisible ? 'sway-select-on' : 'border-[#b0947a]/18'}`}
              >
                Todos
              </button>
              {VISIBILITY_OPTIONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleVisible(item.id)}
                  className={`sway-select rounded-full px-3 py-1.5 text-[0.88rem] ${visibleTo.includes(item.id) ? 'sway-select-on' : 'border-[#b0947a]/18'}`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            {note && <p className="text-[0.82rem] text-[#e0b08a]">{note}</p>}
            <button type="button" disabled={busy} onClick={() => void savePrivacy()} className="sway-select sway-select-on flex h-11 w-full items-center justify-center disabled:opacity-50">
              {busy ? 'Guardando…' : 'Guardar'}
            </button>
          </div>
        )}

        {(panel === 'blocked' || panel === 'security-activity') && (
          <SecuritySettingsPanel mode={panel} onBack={() => openPanel('home')} />
        )}

        {(panel === 'terms' || panel === 'privacy-policy' || panel === 'sensitive' || panel === 'adult' || panel === 'refunds') && (() => {
          const rawDoc = getLegalDocument(panel === 'privacy-policy' ? 'privacy' : panel);
          const doc = translateLegalDoc(rawDoc, lang);
          return (
            <div className="space-y-3">
              <Back title={doc.title} />
              <div className="sway-card space-y-3.5 rounded-[1.05rem] px-4 py-4 text-[0.86rem] leading-relaxed text-[#f3ebe3]/78">
                {doc.sections.map((section) => (
                  <div key={section.heading}>
                    <p className="font-medium text-[#f0d2bc]">{section.heading}</p>
                    <p className="mt-1 text-[#f3ebe3]/74">{section.body}</p>
                  </div>
                ))}
                <p className="border-t border-[#b0947a]/16 pt-2.5 text-[0.72rem] text-[#f3ebe3]/74">
                  {doc.updatedNote}
                </p>
              </div>
            </div>
          );
        })()}
      </div>

      {logoutAsk && (
        <div className="absolute inset-0 z-10 flex items-end bg-[#0c0c0c]/55 px-5 pb-10 backdrop-blur-[2px]">
          <div className="sway-card w-full rounded-[1.15rem] px-5 py-5">
            <p className="font-sway text-[1.55rem] text-[#f3ebe3]">¿Cerrar sesión?</p>
            <p className="mt-2 text-sm text-[#f3ebe3]/55">Tendrás que entrar de nuevo con tu correo y contraseña.</p>
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={onLogout} className="h-11 flex-1 rounded-xl border border-[#e8a0a0]/45 bg-[#2a1218]/55 text-[#e8a0a0]">
                Cerrar sesión
              </button>
              <button type="button" onClick={() => setLogoutAsk(false)} className="sway-outline h-11 flex-1 rounded-xl">
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SecuritySettingsPanel({
  mode,
  onBack,
}: {
  mode: 'blocked' | 'security-activity';
  onBack: () => void;
}) {
  const [blocked, setBlocked] = useState<{ id: number; alias: string; photo: string; createdAt: string }[] | null>(null);
  const [activity, setActivity] = useState<{ id: number; event: string; label: string; createdAt: string }[] | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [note, setNote] = useState('');

  useEffect(() => {
    setNote('');
    if (mode === 'blocked') {
      swayApi
        .securityBlocked()
        .then((res) => setBlocked(res.blocked || []))
        .catch(() => {
          setBlocked([]);
          setNote('No se pudo cargar la lista de bloqueados.');
        });
    } else {
      swayApi
        .securityActivity()
        .then((res) => setActivity(res.activity || []))
        .catch(() => {
          setActivity([]);
          setNote('No se pudo cargar la actividad de seguridad.');
        });
    }
  }, [mode]);

  const unblock = async (id: number) => {
    setBusyId(id);
    setNote('');
    try {
      await swayApi.unblockUser(id);
      setBlocked((prev) => (prev || []).filter((item) => item.id !== id));
      setNote('Usuario desbloqueado.');
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo desbloquear.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-3">
      <div className="mb-1 flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 rounded-[0.55rem] border border-[#b0947a]/28 bg-[#161311]/70 px-3 py-1.5 text-xs text-[#f3ebe3]/78"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Volver
        </button>
        <p className="font-sway text-[1.25rem] text-[#f3ebe3]">
          {mode === 'blocked' ? 'Usuarios bloqueados' : 'Actividad de seguridad'}
        </p>
      </div>
      {note && <p className="text-xs text-[#e0b08a]">{note}</p>}

      {mode === 'blocked' ? (
        <div className="space-y-2">
          {blocked === null && <p className="py-4 text-center text-sm text-[#f3ebe3]/76">Cargando…</p>}
          {blocked && blocked.length === 0 && (
            <div className="sway-card rounded-[1rem] px-4 py-5 text-center text-sm text-[#f3ebe3]/60">
              No tienes usuarios bloqueados.
            </div>
          )}
          {blocked &&
            blocked.map((item) => (
              <div
                key={item.id}
                className="sway-card flex items-center justify-between gap-3 rounded-[0.95rem] px-3.5 py-2.5"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <Face person={{ alias: item.alias, photo: item.photo }} size="h-9 w-9" />
                  <p className="truncate font-sway text-[1rem] text-[#f3ebe3]">{item.alias}</p>
                </div>
                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => void unblock(item.id)}
                  className="shrink-0 rounded-lg border border-[#C17A4A]/45 bg-[#241c18]/75 px-3 py-1.5 text-xs text-[#f3ebe3] disabled:opacity-45"
                >
                  {busyId === item.id ? '…' : 'Desbloquear'}
                </button>
              </div>
            ))}
        </div>
      ) : (
        <div className="space-y-2">
          {activity === null && <p className="py-4 text-center text-sm text-[#f3ebe3]/76">Cargando…</p>}
          {activity && activity.length === 0 && (
            <div className="sway-card rounded-[1rem] px-4 py-5 text-center text-sm text-[#f3ebe3]/60">
              Aún no hay eventos recientes registrados.
            </div>
          )}
          {activity &&
            activity.map((item) => (
              <div
                key={item.id}
                className="sway-card flex items-center justify-between gap-3 rounded-[0.95rem] px-3.5 py-2.5"
              >
                <p className="text-xs text-[#f3ebe3]/85">{item.label}</p>
                <span className="shrink-0 text-[0.68rem] text-[#f3ebe3]/74">
                  {new Date(item.createdAt).toLocaleDateString('es-CO', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
