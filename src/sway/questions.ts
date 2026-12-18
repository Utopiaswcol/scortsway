export type ProfilePick = 'hombre' | 'mujer' | 'pareja';

export interface AffinityQuestion {
  id: string;
  prompt: string;
  options: [string, string, string, string];
}

const HOMBRE: AffinityQuestion[] = [
  {
    id: 'h1',
    prompt: '¿Qué plan te resulta mejor para conocer a alguien por primera vez?',
    options: ['Cena o vino tranquilo', 'Bar o fiesta con buena música', 'Encuentro privado sin rodeos', 'Café y charla sin prisa'],
  },
  {
    id: 'h2',
    prompt: '¿Qué ritmo prefieres cuando hay química?',
    options: ['Paso a paso y con confianza', 'Espontáneo y divertido', 'Directo al grano', 'Cuidando cada detalle del momento'],
  },
  {
    id: 'h3',
    prompt: 'Antes de verse en persona, ¿cómo prefieres el chat?',
    options: ['Hablar bien antes para estar seguros', 'Un par de mensajes y cuadrar plan', 'Ir rápido si hay atracción mutua', 'Conectar desde la curiosidad y el trato'],
  },
  {
    id: 'h4',
    prompt: '¿Qué tipo de dinámica te atrae más?',
    options: ['Suave, relajada y sin presión', 'Abierta, juguetona y social', 'Intensa, pasional y directa', 'Íntima, sensual y muy atenta'],
  },
  {
    id: 'h5',
    prompt: '¿Cómo prefieres hablar de límites y acuerdos?',
    options: ['Claros desde el principio', 'Con naturalidad sobre la marcha', 'Directos y sin tabúes', 'Escuchando cómo se siente la otra persona'],
  },
  {
    id: 'h6',
    prompt: '¿En qué ambiente te sientes más a gusto?',
    options: ['Un espacio privado y tranquilo', 'Un lugar animado con gente y música', 'Un sitio discreto con tensión', 'Un lugar acogedor y bien preparado'],
  },
  {
    id: 'h7',
    prompt: '¿Qué es lo que más te enciende en alguien?',
    options: ['Que transmita calma y respeto', 'Que tenga humor y buena energía', 'Que muestre deseo y seguridad', 'Que sea detallista y atento a las señales'],
  },
  {
    id: 'h8',
    prompt: 'Después de un buen encuentro, ¿qué esperas?',
    options: ['Mantener una conexión respetuosa', 'Seguir compartiendo planes divertidos', 'Repetir cuando haya ganas e intensidad', 'Quedarse con una gran experiencia y buen trato'],
  },
];

const MUJER: AffinityQuestion[] = [
  {
    id: 'm1',
    prompt: '¿Qué plan te resulta mejor para conocer a alguien por primera vez?',
    options: ['Cena o vino tranquilo', 'Bar o fiesta con buena música', 'Encuentro privado sin rodeos', 'Café y charla sin prisa'],
  },
  {
    id: 'm2',
    prompt: '¿Cómo prefieres que se acerque alguien que te interesa?',
    options: ['Con respeto y paciencia', 'Con humor y ligereza', 'Con deseo y seguridad', 'Con atención y buen trato'],
  },
  {
    id: 'm3',
    prompt: 'Antes de verse en persona, ¿cómo prefieres el chat?',
    options: ['Conversar bien para sentir confianza', 'Algo ágil y divertido antes de vernos', 'Directo si la atracción es mutua', 'Cálido, respetuoso y con interés real'],
  },
  {
    id: 'm4',
    prompt: '¿Qué tipo de dinámica te atrae más?',
    options: ['Suave, relajada y sin presión', 'Abierta, juguetona y social', 'Intensa, pasional y directa', 'Íntima, sensual y muy cuidada'],
  },
  {
    id: 'm5',
    prompt: '¿Cómo prefieres hablar de límites y acuerdos?',
    options: ['Claros desde el principio', 'Con naturalidad sobre la marcha', 'Directos y sin rodeos', 'Cuidando siempre cómo te sientes'],
  },
  {
    id: 'm6',
    prompt: '¿En qué ambiente te sientes más cómoda?',
    options: ['Un espacio privado y tranquilo', 'Un lugar animado con música y gente', 'Un sitio discreto con buena tensión', 'Un lugar acogedor y bien preparado'],
  },
  {
    id: 'm7',
    prompt: '¿Qué es lo que más te atrae de la otra persona?',
    options: ['Que te haga sentir segura', 'Que te haga reír y disfrutar', 'Que muestre deseo sin dudar', 'Que esté pendiente de tus señales'],
  },
  {
    id: 'm8',
    prompt: 'Después de un buen encuentro, ¿qué valoras más?',
    options: ['Tranquilidad y respeto mutuo', 'Buena onda para futuros planes', 'Química para repetir con intensidad', 'Sentirte cuidada de principio a fin'],
  },
];

const PAREJA: AffinityQuestion[] = [
  {
    id: 'p1',
    prompt: '¿Qué plan les funciona mejor para conocer a alguien o a otra pareja?',
    options: ['Cena o vino tranquilo', 'Bar o fiesta con buena música', 'Encuentro privado sin rodeos', 'Café y charla sin prisa'],
  },
  {
    id: 'p2',
    prompt: '¿Qué ritmo prefieren cuando hay química?',
    options: ['Paso a paso y con confianza', 'Espontáneo y divertido', 'Directo al grano', 'Cuidando cada detalle entre todos'],
  },
  {
    id: 'p3',
    prompt: 'Antes de verse en persona, ¿cómo prefieren el chat?',
    options: ['Hablar bien antes para estar seguros', 'Un par de mensajes y cuadrar plan', 'Ir rápido si hay atracción mutua', 'Conectar desde la curiosidad y el trato'],
  },
  {
    id: 'p4',
    prompt: '¿Qué tipo de dinámica les atrae más como pareja?',
    options: ['Suave, relajada y sin presión', 'Abierta, juguetona y social', 'Intensa, pasional y directa', 'Íntima, sensual y muy atenta'],
  },
  {
    id: 'p5',
    prompt: '¿Cómo prefieren hablar de límites y acuerdos?',
    options: ['Claros desde el principio', 'Con naturalidad sobre la marcha', 'Directos y sin tabúes', 'Escuchando cómo se siente cada quien'],
  },
  {
    id: 'p6',
    prompt: '¿En qué ambiente se sienten más a gusto juntos?',
    options: ['Un espacio privado y tranquilo', 'Un lugar animado con música y gente', 'Un sitio discreto con tensión', 'Un lugar acogedor y bien preparado'],
  },
  {
    id: 'p7',
    prompt: '¿Qué valoran más en la otra persona o pareja?',
    options: ['Respeto y claridad', 'Buen humor y libertad', 'Deseo y seguridad', 'Atención y cuidado mutuo'],
  },
  {
    id: 'p8',
    prompt: 'Después de un buen encuentro, ¿qué esperan?',
    options: ['Mantener una conexión respetuosa', 'Seguir compartiendo planes divertidos', 'Repetir cuando haya ganas e intensidad', 'Quedarse con una gran experiencia y buen trato'],
  },
];

export const QUIZ_BY_TYPE: Record<ProfilePick, AffinityQuestion[]> = {
  hombre: HOMBRE,
  mujer: MUJER,
  pareja: PAREJA,
};

export const QUIZ_BLOCK = 1;
export const QUIZ_BLOCK_LABEL = 'Afinidad de estilo';

export function questionsFor(type: string): AffinityQuestion[] {
  if (type === 'mujer') return MUJER;
  if (type === 'pareja') return PAREJA;
  return HOMBRE;
}

/** Maps the dominant energy axis (0–3) into taste fields the room already understands. */
export function tasteFromAnswers(type: ProfilePick, optionIndexes: number[]) {
  const counts = [0, 0, 0, 0];
  for (const index of optionIndexes) {
    if (index >= 0 && index <= 3) counts[index] += 1;
  }
  let dominant = 0;
  for (let i = 1; i < 4; i += 1) if (counts[i] > counts[dominant]) dominant = i;

  const role = type === 'mujer' ? 'solo_female' as const : type === 'pareja' ? 'couple' as const : 'solo_male' as const;
  if (dominant === 0) {
    return {
      role,
      seeks: type === 'hombre' ? ['Pareja', 'Mujer'] : type === 'mujer' ? ['Pareja', 'Hombre'] : ['Pareja', 'Hombre', 'Mujer'],
      styles: ['Soft Swap', 'Cena'],
      bond: type === 'pareja' ? 'pareja_que_juega' : 'solo_selectivo',
      limits: ['Preservativo', 'Derecho a parar', 'Misma habitación'],
      interests: ['Cena', 'Conversación', 'Casa'],
    };
  }
  if (dominant === 1) {
    return {
      role,
      seeks: type === 'hombre' ? ['Pareja', 'Mujer'] : type === 'mujer' ? ['Pareja', 'Hombre'] : ['Pareja', 'Mujer'],
      styles: ['Soft Swap', 'Tríos', 'Cena'],
      bond: type === 'pareja' ? 'pareja_que_juega' : type === 'mujer' ? 'unicornio' : 'social',
      limits: ['Preservativo', 'Derecho a parar'],
      interests: ['Cena', 'Música', 'Conversación'],
    };
  }
  if (dominant === 2) {
    return {
      role,
      seeks: type === 'hombre' ? ['Pareja', 'Mujer'] : type === 'mujer' ? ['Pareja', 'Hombre'] : ['Pareja'],
      styles: ['Full Swap', 'Soft Swap', 'BDSM'],
      bond: type === 'pareja' ? 'pareja_que_juega' : 'solo_selectivo',
      limits: ['Preservativo', 'Derecho a parar', 'Acuerdo escrito'],
      interests: ['Hotel', 'Música', 'Conversación'],
    };
  }
  return {
    role,
    seeks: type === 'hombre' ? ['Pareja', 'Mujer'] : type === 'mujer' ? ['Pareja', 'Hombre'] : ['Pareja', 'Mujer'],
    styles: ['Soft Swap', 'Cena', 'Voyeur'],
    bond: type === 'pareja' ? 'pareja_que_juega' : 'social',
    limits: ['Preservativo', 'Derecho a parar', 'Sin fotos', 'Acuerdo escrito'],
    interests: ['Arte', 'Casa', 'Conversación'],
  };
}
