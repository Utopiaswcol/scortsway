export type LegalDocId = 'terms' | 'privacy' | 'sensitive' | 'adult' | 'refunds';

export interface LegalDocSection {
  heading: string;
  body: string;
}

export interface LegalDocument {
  id: LegalDocId;
  title: string;
  shortLabel: string;
  updatedNote: string;
  sections: LegalDocSection[];
}

export const LEGAL_DOCUMENTS: LegalDocument[] = [
  {
    id: 'terms',
    title: 'Términos y Condiciones',
    shortLabel: 'Términos y Condiciones',
    updatedNote: 'Texto base en preparación para revisión legal definitiva.',
    sections: [
      {
        heading: '1. Edad mínima (18 años)',
        body: 'El acceso y uso de Scortsway está estrictamente reservado para personas mayores de 18 años. Al crear una cuenta declaras y garantizas que cumples con la mayoría de edad legal en tu lugar de residencia.',
      },
      {
        heading: '2. Reglas de contenido',
        body: 'Todo contenido publicado (fotos, videos, textos y mensajes) debe respetar el consentimiento mutuo. Está prohibido publicar material de terceros sin autorización, contenido ilegal, suplantación de identidad, acoso o cualquier contenido que involucre a menores.',
      },
      {
        heading: '3. Uso de tokens y Club de fans',
        body: 'Los tokens son unidades virtuales de uso interno dentro de Scortsway para acceder a contenido exclusivo, suscribirse a un Club de fans por periodos de 30 días o enviar apoyo voluntario a otros perfiles. Los tokens no equivalen a dinero en efectivo ni generan intereses.',
      },
      {
        heading: '4. Suspensión de cuentas',
        body: 'Scortsway podrá limitar, suspender o cancelar cuentas que incumplan estas normas, presenten reportes verificados de mala conducta, intenten defraudar el sistema de tokens o pongan en riesgo la seguridad de la comunidad.',
      },
    ],
  },
  {
    id: 'privacy',
    title: 'Política de Privacidad',
    shortLabel: 'Política de Privacidad',
    updatedNote: 'Texto base en preparación para revisión legal definitiva.',
    sections: [
      {
        heading: '1. Datos que se recolectan',
        body: 'Recolectamos la información que proporcionas al registrarte y usar la app: correo electrónico, alias, ciudad, rango de edad, tipo de perfil, preferencias de afinidad, fotografías, publicaciones y actividad básica de la cuenta.',
      },
      {
        heading: '2. Cómo se usan',
        body: 'Tus datos se utilizan para operar tu cuenta, calcular porcentajes de afinidad con otros perfiles, aplicar tus filtros de visibilidad, procesar movimientos de tokens y proteger la seguridad de la plataforma.',
      },
      {
        heading: '3. Compartición con terceros',
        body: 'No vendemos tus datos personales. Solo podríamos compartir información mínima necesaria con proveedores tecnológicos o de pagos cuando sea indispensable para operar el servicio, o cuando exista un requerimiento válido de una autoridad competente.',
      },
      {
        heading: '4. Derechos del usuario',
        body: 'Puedes consultar, actualizar o corregir la información de tu perfil en cualquier momento desde Configuración, ajustar quién puede verte y solicitar la eliminación de tu cuenta y sus datos asociados.',
      },
    ],
  },
  {
    id: 'sensitive',
    title: 'Consentimiento de datos sensibles',
    shortLabel: 'Datos sensibles',
    updatedNote: 'Texto base en preparación para revisión legal definitiva.',
    sections: [
      {
        heading: '1. Fotos de verificación',
        body: 'Si decides solicitar la verificación de tu perfil, autorizas el tratamiento temporal de las imágenes enviadas únicamente con el fin de confirmar que la cuenta corresponde a una persona o pareja real. Estas imágenes no se publican en tu galería.',
      },
      {
        heading: '2. Preferencias de afinidad',
        body: 'Autorizas voluntariamente el tratamiento de tus preferencias de estilo, prácticas, intereses, límites y tipo de conexión que selecciones dentro de la app, exclusivamente para mostrar perfiles compatibles y mejorar tu experiencia en Scortsway.',
      },
    ],
  },
  {
    id: 'adult',
    title: 'Aviso de contenido adulto',
    shortLabel: 'Aviso de contenido adulto',
    updatedNote: 'Texto base en preparación para revisión legal definitiva.',
    sections: [
      {
        heading: '1. Confirmación de mayoría de edad',
        body: 'Scortsway es una comunidad privada para adultos mayores de 18 años orientada a conexiones consensuadas. Al continuar confirmas que eres mayor de edad y que decides ingresar voluntariamente a un espacio donde otros adultos pueden compartir preferencias y contenido íntimo.',
      },
      {
        heading: '2. Responsabilidad y discreción',
        body: 'Te comprometes a respetar la privacidad de los demás miembros, no capturar ni redistribuir contenido privado, Solo Fans o exclusivo fuera de la plataforma, y mantener siempre un trato respetuoso.',
      },
    ],
  },
  {
    id: 'refunds',
    title: 'Política de reembolsos',
    shortLabel: 'Política de reembolsos',
    updatedNote: 'Texto base en preparación para revisión legal definitiva.',
    sections: [
      {
        heading: '1. Tokens comprados',
        body: 'Los paquetes de tokens acreditados en tu cuenta son bienes digitales de consumo inmediato dentro de la app y, por regla general, no son reembolsables una vez acreditados o utilizados, salvo errores técnicos comprobables en el cobro.',
      },
      {
        heading: '2. Club de fans y contenido exclusivo',
        body: 'Las suscripciones al Club de fans otorgan acceso por 30 días y no se renuevan automáticamente sin tu acción. Si un creador desactiva su Club de fans, los fans activos conservan su acceso hasta que finalice su periodo pagado. Los desbloqueos de contenido exclusivo son permanentes y no reembolsables.',
      },
    ],
  },
];

export function getLegalDocument(id: LegalDocId): LegalDocument {
  return LEGAL_DOCUMENTS.find((doc) => doc.id === id) || LEGAL_DOCUMENTS[0];
}
