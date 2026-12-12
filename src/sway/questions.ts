export type ProfilePick = 'hombre' | 'mujer' | 'pareja';

export interface AffinityQuestion {
  id: string;
  prompt: string;
  options: [string, string, string, string];
}

const HOMBRE: AffinityQuestion[] = [
  {
    id: 'h1',
    prompt: 'En un encuentro, ¿qué energía sientes que aportas más?',
    options: ['Calma y seguridad', 'Juego y ligereza', 'Intensidad y presencia', 'Cuidado y atención a los detalles'],
  },
  {
    id: 'h2',
    prompt: '¿Cómo prefieres que se desarrolle la conexión?',
    options: ['Lenta y con confianza', 'Directa y clara', 'Juguetona y espontánea', 'Intensa y presente'],
  },
  {
    id: 'h3',
    prompt: '¿Qué valoras más en la otra persona?',
    options: ['Seguridad y claridad', 'Libertad y ligereza', 'Presencia y deseo', 'Atención y cuidado'],
  },
  {
    id: 'h4',
    prompt: '¿Cómo te gusta que se sienta el espacio?',
    options: ['Tranquilo y seguro', 'Divertido y abierto', 'Intenso y cargado', 'Cuidado y detallado'],
  },
  {
    id: 'h5',
    prompt: '¿Cómo prefieres comunicar lo que deseas?',
    options: ['Con calma y claridad', 'Directamente', 'Con juego y sugerencia', 'Con atención a las señales'],
  },
  {
    id: 'h6',
    prompt: '¿Qué te hace sentir más cómodo en un encuentro?',
    options: ['Sentir control y seguridad', 'Sentir libertad', 'Sentir intensidad', 'Sentir que cuidas y eres cuidado'],
  },
  {
    id: 'h7',
    prompt: '¿Cómo te gusta que avance la noche?',
    options: ['Con ritmo pausado', 'Con fluidez y ligereza', 'Con intensidad creciente', 'Con atención a cada momento'],
  },
  {
    id: 'h8',
    prompt: '¿Qué buscas dejar en la otra persona?',
    options: ['Seguridad', 'Diversión', 'Deseo', 'Cuidado'],
  },
];

const MUJER: AffinityQuestion[] = [
  {
    id: 'm1',
    prompt: 'En un encuentro, ¿qué energía buscas sentir?',
    options: ['Calma y seguridad', 'Juego y ligereza', 'Intensidad y presencia', 'Cuidado y atención a los detalles'],
  },
  {
    id: 'm2',
    prompt: '¿Cómo prefieres que se acerque la otra persona?',
    options: ['Con respeto y paciencia', 'Con claridad y deseo', 'Con juego y ligereza', 'Con atención y cuidado'],
  },
  {
    id: 'm3',
    prompt: '¿Qué te hace sentir más cómoda?',
    options: ['Sentirte segura', 'Sentirte libre', 'Sentirte deseada', 'Sentirte cuidada'],
  },
  {
    id: 'm4',
    prompt: '¿Cómo te gusta que se desarrolle la conexión?',
    options: ['Lenta y con confianza', 'Directa y clara', 'Juguetona y espontánea', 'Intensa y presente'],
  },
  {
    id: 'm5',
    prompt: '¿Cómo prefieres que se comunique el deseo?',
    options: ['Con claridad y respeto', 'Directamente', 'Con juego y sugerencia', 'Con atención a tus señales'],
  },
  {
    id: 'm6',
    prompt: '¿Qué valoras más en el encuentro?',
    options: ['Seguridad', 'Libertad', 'Intensidad', 'Cuidado'],
  },
  {
    id: 'm7',
    prompt: '¿Cómo te gusta que avance la noche?',
    options: ['Con ritmo pausado', 'Con fluidez y ligereza', 'Con intensidad creciente', 'Con atención a cada momento'],
  },
  {
    id: 'm8',
    prompt: '¿Qué buscas sentir al final?',
    options: ['Tranquilidad', 'Diversión', 'Deseo', 'Cuidado'],
  },
];

const PAREJA: AffinityQuestion[] = [
  {
    id: 'p1',
    prompt: 'Como pareja, ¿qué energía aportan más juntos?',
    options: ['Calma y seguridad', 'Juego y ligereza', 'Intensidad y presencia', 'Cuidado y atención a los detalles'],
  },
  {
    id: 'p2',
    prompt: '¿Cómo prefieren que se desarrolle un encuentro?',
    options: ['Con calma y claridad', 'Con juego y apertura', 'Con intensidad y presencia', 'Con atención y cuidado'],
  },
  {
    id: 'p3',
    prompt: '¿Qué valoran más en la otra pareja o persona?',
    options: ['Respeto y claridad', 'Libertad y ligereza', 'Deseo y presencia', 'Cuidado y atención'],
  },
  {
    id: 'p4',
    prompt: '¿Cómo les gusta que se sienta el espacio?',
    options: ['Seguro y tranquilo', 'Divertido y abierto', 'Intenso y cargado', 'Cuidado y detallado'],
  },
  {
    id: 'p5',
    prompt: '¿Cómo prefieren comunicar lo que desean?',
    options: ['Con claridad y respeto', 'Directamente', 'Con juego y sugerencia', 'Con atención a las señales'],
  },
  {
    id: 'p6',
    prompt: '¿Qué les hace sentir más cómodos en un encuentro?',
    options: ['Sentir control y seguridad', 'Sentir libertad', 'Sentir intensidad', 'Sentir cuidado mutuo'],
  },
  {
    id: 'p7',
    prompt: '¿Cómo les gusta que avance la noche?',
    options: ['Con ritmo pausado', 'Con fluidez y ligereza', 'Con intensidad creciente', 'Con atención a cada momento'],
  },
  {
    id: 'p8',
    prompt: '¿Qué buscan dejar en la otra pareja o persona?',
    options: ['Seguridad', 'Diversión', 'Deseo', 'Cuidado'],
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
