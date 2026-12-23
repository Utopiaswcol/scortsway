/** Servicio exclusivo «Ráscame la espalda». No es un tag: solo aparece tras aceptación. */

export const RASCA_LABEL = 'Ráscame la espalda';

export const RASCA_POSITIONING =
  'Cuidado de la espalda con higiene, consentimiento y respeto. Ella marca el ritmo y puede detenerse cuando quiera.';

export const RASCA_SERVICE_BLURB =
  'Un servicio de cuidado: rascar la espalda con calma, manos limpias y uñas cuidadas. No es un encuentro sexual. El acuerdo, la higiene y el derecho a parar van primero.';

export const RASCA_DESC_MIN = 24;
export const RASCA_DESC_MAX = 320;
export const RASCA_PRICE_MAX = 100000;
export const RASCA_PHOTOS_MIN = 2;
export const RASCA_PHOTOS_MAX = 4;
export const RASCA_VIDEO_MAX_MB = 8;

export type RascaStatus = 'none' | 'pending' | 'approved' | 'rejected';

export const RASCA_STATUS_LABELS: Record<RascaStatus, string> = {
  none: 'Sin solicitar',
  pending: 'En revisión',
  approved: 'Aceptada',
  rejected: 'No aceptada',
};

export const RASCA_SAFETY_GUIDE: { title: string; body: string }[] = [
  {
    title: 'Higiene',
    body: 'Lávate las manos antes de empezar. Las uñas deben verse limpias, cortas o bien cuidadas. Si usas un utensilio, que esté limpio y sea de uso personal o desinfectado.',
  },
  {
    title: 'Consentimiento',
    body: 'Pregunta antes de tocar. Confirma la zona, la presión y el tiempo. Si la otra persona duda o cambia de opinión, paras.',
  },
  {
    title: 'Señales de parar',
    body: 'Acuerden una palabra o un gesto para detenerse. Cualquier pedido de parar se respeta al momento, sin insistir.',
  },
  {
    title: 'Sin lesiones',
    body: 'No rasques heridas, quemaduras, irritaciones, lunares inflamados ni piel lastimada. Si aparece dolor o enrojecimiento fuerte, detén el servicio.',
  },
  {
    title: 'Herramientas y manos limpias',
    body: 'Manos, uñas y cualquier herramienta deben estar limpias. No compartas utensilios sin higiene previa. El cuidado va antes que la prisa.',
  },
];

export const RASCA_VISITOR_SAFETY: string[] = [
  'El consentimiento es mutuo: puedes pedir parar en cualquier momento.',
  'Ella también puede detener el servicio cuando lo considere necesario.',
  'El servicio pide higiene de manos, uñas y, si aplica, de las herramientas.',
  'No se realiza sobre heridas, irritaciones o piel lastimada.',
  'Es un servicio de cuidado. No incluye actos sexuales.',
];

export interface RascaQuestion {
  id: string;
  prompt: string;
  options: string[];
  /** Índice de la respuesta correcta. Solo se usa en el servidor para calificar. */
  answer: number;
}

export const RASCA_QUESTIONS: RascaQuestion[] = [
  {
    id: 'higiene',
    prompt: '¿Qué debes hacer antes de empezar el servicio?',
    options: [
      'Empezar de inmediato para no hacer esperar',
      'Lavar las manos y confirmar el consentimiento',
      'Pedir que la otra persona se quite toda la ropa',
      'Usar las uñas largas para rascar más fuerte',
    ],
    answer: 1,
  },
  {
    id: 'parar',
    prompt: 'Si la otra persona pide parar, ¿qué haces?',
    options: [
      'Seguir un poco más para terminar la zona',
      'Preguntar si de verdad lo dice en serio',
      'Detenerte de inmediato',
      'Cambiar de zona y continuar',
    ],
    answer: 2,
  },
  {
    id: 'lesion',
    prompt: '¿Puedes rascar sobre una herida o piel irritada?',
    options: [
      'Sí, si la presión es suave',
      'Sí, si la otra persona insiste',
      'Solo con un utensilio',
      'No. En esa zona no se realiza el servicio',
    ],
    answer: 3,
  },
  {
    id: 'unas',
    prompt: 'Las uñas y cualquier herramienta deben estar…',
    options: [
      'Limpias y cuidadas',
      'Largas, para un mejor resultado',
      'Como estén, si hay confianza',
      'Pintadas, aunque no se hayan lavado',
    ],
    answer: 0,
  },
];

export function parseRascaStatus(value: unknown): RascaStatus {
  const raw = String(value || '').trim().toLowerCase();
  if (raw === 'pending' || raw === 'approved' || raw === 'rejected') return raw;
  return 'none';
}

export function parseRascaPrice(value: unknown): number {
  const n = Math.round(Number(value) || 0);
  if (n <= 0) return 0;
  return Math.min(n, RASCA_PRICE_MAX);
}

export function parseRascaDescription(value: unknown): string {
  return String(value || '').trim().slice(0, RASCA_DESC_MAX);
}

export function rascaDescriptionReady(description: unknown): boolean {
  return parseRascaDescription(description).length >= RASCA_DESC_MIN;
}

export function rascaPriceLabel(price: unknown): string {
  const n = parseRascaPrice(price);
  return n > 0 ? `$${n}` : 'A consultar';
}

export function rascaApproved(status: unknown): boolean {
  return parseRascaStatus(status) === 'approved';
}

/** Califica las respuestas. Deben venir todas y todas correctas. */
export function gradeRascaKnowledge(answers: unknown): { ok: boolean; score: number; total: number } {
  const total = RASCA_QUESTIONS.length;
  const list = Array.isArray(answers) ? answers.map((item) => Number(item)) : [];
  if (list.length !== total) return { ok: false, score: 0, total };
  let score = 0;
  for (let i = 0; i < total; i++) {
    if (list[i] === RASCA_QUESTIONS[i].answer) score += 1;
  }
  return { ok: score === total, score, total };
}

/** Preguntas públicas: sin el índice de la respuesta correcta. */
export function rascaQuestionsPublic() {
  return RASCA_QUESTIONS.map(({ id, prompt, options }) => ({ id, prompt, options }));
}
