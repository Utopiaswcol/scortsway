import type { Taste } from './affinity';

export type AdaptivePick = 'hombre' | 'mujer' | 'pareja';

export interface AdaptiveAnswers {
  picks: string[];
  follow?: string;
  women?: string;
}

export interface AdaptiveQuestion {
  key: 'picks' | 'follow' | 'women';
  prompt: string;
  options: string[];
  max: number;
}

const MUJER_PICKS = ['Parejas', 'Mujeres', 'Hombres', 'Encuentros con más personas'];
const HOMBRE_PICKS = ['Parejas', 'Mujeres', 'Encuentros con más personas'];
const PAREJA_PICKS = ['Mujeres solas', 'Otras parejas', 'Encuentros con más personas'];

/** Up to 3 questions. Later ones appear only when the first answer calls for them. */
export function questionsForAdaptive(type: string, picks: string[] = []): AdaptiveQuestion[] {
  if (type === 'mujer') {
    const steps: AdaptiveQuestion[] = [{
      key: 'picks',
      prompt: '¿Qué tipo de encuentros te interesan en este momento?',
      options: MUJER_PICKS,
      max: 2,
    }];
    if (picks.includes('Parejas') || picks.includes('Encuentros con más personas')) {
      steps.push({
        key: 'follow',
        prompt: '¿Estarías abierta a que participen más de dos personas?',
        options: ['Sí', 'Depende del momento', 'Prefiero de a dos'],
        max: 1,
      });
    }
    if (picks.includes('Mujeres')) {
      steps.push({
        key: 'women',
        prompt: '¿Te interesa más el encuentro solo entre mujeres o también con parejas?',
        options: ['Solo mujeres', 'También con parejas'],
        max: 1,
      });
    }
    return steps.slice(0, 3);
  }
  if (type === 'pareja') {
    return [
      {
        key: 'picks',
        prompt: '¿Qué tipo de encuentros les interesan?',
        options: PAREJA_PICKS,
        max: 2,
      },
      {
        key: 'follow',
        prompt: '¿Prefieren que ambos participen o uno tiene un rol más activo?',
        options: ['Ambos', 'Uno más activo', 'Depende de la ocasión'],
        max: 1,
      },
    ];
  }
  const steps: AdaptiveQuestion[] = [{
    key: 'picks',
    prompt: '¿Qué estás buscando principalmente?',
    options: HOMBRE_PICKS,
    max: 2,
  }];
  if (picks.includes('Parejas')) {
    steps.push({
      key: 'follow',
      prompt: '¿Te interesa que la mujer de la pareja también interactúe contigo?',
      options: ['Sí', 'Prefiero un rol más de observador', 'Depende'],
      max: 1,
    });
  }
  return steps;
}

const PICK_PHRASE: Record<string, string> = {
  Parejas: 'Busca parejas',
  Mujeres: 'Busca mujeres',
  Hombres: 'Busca hombres',
  'Encuentros con más personas': 'Encuentros con más personas',
  'Mujeres solas': 'Mujeres solas',
  'Otras parejas': 'Otras parejas',
};

export function normalizeAdaptive(type: string, raw: Partial<AdaptiveAnswers>): { error: string } | AdaptiveAnswers {
  const allowed = questionsForAdaptive(type, [])[0]?.options || [];
  const picks = allowed.filter((item) => (raw.picks || []).includes(item)).slice(0, 2);
  if (picks.length < 1) return { error: 'Elige al menos un tipo de encuentro.' };
  const steps = questionsForAdaptive(type, picks);
  const followStep = steps.find((item) => item.key === 'follow');
  const womenStep = steps.find((item) => item.key === 'women');
  let follow = '';
  let women = '';
  if (followStep) {
    follow = String(raw.follow || '');
    if (!followStep.options.includes(follow)) return { error: 'Elige una opción para continuar.' };
  }
  if (womenStep) {
    women = String(raw.women || '');
    if (!womenStep.options.includes(women)) return { error: 'Elige una opción para continuar.' };
  }
  return {
    picks,
    ...(follow ? { follow } : {}),
    ...(women ? { women } : {}),
  };
}

function followPhrase(type: string, follow: string) {
  if (follow === 'Sí' && type === 'mujer') return 'Abierta a más de dos';
  if (follow === 'Sí' && type === 'hombre') return 'Ella también participa';
  const map: Record<string, string> = {
    'Depende del momento': 'Más de dos, según el momento',
    'Prefiero de a dos': 'Prefiere de a dos',
    'Prefiero un rol más de observador': 'Rol de observador',
    Depende: 'Con ella, según el momento',
    Ambos: 'Ambos participan',
    'Uno más activo': 'Uno con rol más activo',
    'Depende de la ocasión': 'Según la ocasión',
  };
  return map[follow] || '';
}

function echoPhrase(pick: string) {
  if (pick === 'Hombres') return 'El encuentro es con él';
  if (pick === 'Mujeres' || pick === 'Mujeres solas') return 'El encuentro es con ella';
  if (pick === 'Parejas' || pick === 'Otras parejas') return 'El encuentro es con una pareja';
  if (pick === 'Encuentros con más personas') return 'La noche puede abrirse';
  return 'Con calma y acuerdo claro';
}

/** Two or three short lines. The person does not edit them. */
export function phrasesFrom(type: string, answers: AdaptiveAnswers) {
  const picks = answers.picks.filter((item) => PICK_PHRASE[item]);
  const extras = [
    answers.follow ? followPhrase(type, answers.follow) : '',
    answers.women === 'Solo mujeres' ? 'Solo entre mujeres' : answers.women === 'También con parejas' ? 'También con parejas' : '',
  ].filter(Boolean);
  let lines = picks.map((item) => PICK_PHRASE[item]);
  if (lines.length + extras.length > 3 && picks.length > 1) {
    const joined = picks.map((item) => item.toLowerCase()).join(' y ');
    lines = [type === 'pareja' ? joined.charAt(0).toUpperCase() + joined.slice(1) : `Busca ${joined}`];
  }
  const out = [...lines, ...extras].filter(Boolean).slice(0, 3);
  if (out.length === 1) out.push(echoPhrase(picks[0] || ''));
  return out.slice(0, 3);
}

function addStyle(styles: string[], style: string) {
  return styles.includes(style) ? styles : [...styles, style];
}

function dropStyle(styles: string[], style: string) {
  return styles.filter((item) => item !== style);
}

/** Fold adaptive choices into the taste the affinity math already understands. */
export function applyAdaptive(base: Taste, type: string, answers: AdaptiveAnswers): Taste {
  const seek = new Set<string>();
  let styles = [...base.styles];
  let bond = base.bond;
  for (const pick of answers.picks) {
    if (pick === 'Parejas' || pick === 'Otras parejas') seek.add('Pareja');
    if (pick === 'Mujeres' || pick === 'Mujeres solas') seek.add('Mujer');
    if (pick === 'Hombres') seek.add('Hombre');
    if (pick === 'Encuentros con más personas') styles = addStyle(styles, 'Tríos');
  }
  if (answers.women === 'Solo mujeres') {
    seek.delete('Pareja');
    seek.add('Mujer');
    styles = dropStyle(styles, 'Tríos');
  }
  if (answers.women === 'También con parejas') {
    seek.add('Mujer');
    seek.add('Pareja');
  }
  if (answers.follow === 'Sí' || answers.follow === 'Depende del momento') {
    styles = addStyle(styles, 'Tríos');
  }
  if (answers.follow === 'Prefiero de a dos') {
    styles = dropStyle(dropStyle(styles, 'Tríos'), 'Full Swap');
    styles = addStyle(styles, 'Soft Swap');
  }
  if (type === 'hombre' && answers.follow === 'Sí') {
    styles = dropStyle(styles, 'Voyeur');
    styles = addStyle(styles, 'Soft Swap');
  }
  if (type === 'hombre' && answers.follow === 'Depende') {
    styles = addStyle(styles, 'Soft Swap');
  }
  if (type === 'hombre' && answers.follow === 'Prefiero un rol más de observador') {
    styles = dropStyle(styles, 'Full Swap');
    styles = addStyle(styles, 'Voyeur');
  }
  if (type === 'pareja' && (answers.follow === 'Ambos' || answers.follow === 'Depende de la ocasión')) {
    bond = 'pareja_que_juega';
    if (answers.follow === 'Ambos') styles = dropStyle(styles, 'Voyeur');
  }
  if (type === 'pareja' && answers.follow === 'Uno más activo') {
    bond = 'pareja_que_juega';
    styles = addStyle(styles, 'Voyeur');
  }
  return {
    ...base,
    seeks: seek.size > 0 ? [...seek] : base.seeks,
    styles,
    bond,
  };
}
