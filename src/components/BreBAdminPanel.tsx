import React, { useEffect, useState } from 'react';
import { swayApi } from '../sway/client';

type BreBRow = {
  id: number;
  userId: number;
  alias: string;
  tokens: number;
  amountUsd: number;
  amountCop: number;
  reference: string;
  note: string;
  reportedAt: string;
  status: string;
};

export function BreBAdminPanel() {
  const [rows, setRows] = useState<BreBRow[]>([]);
  const [note, setNote] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = () => {
    swayApi
      .adminBreBQueue()
      .then((data) => setRows(data.payments))
      .catch(() => setNote('No se pudo cargar la cola Bre-B.'));
  };

  useEffect(() => {
    load();
  }, []);

  const approve = async (id: number) => {
    if (busyId) return;
    setBusyId(id);
    setNote('');
    try {
      await swayApi.adminApproveBreB(id);
      setNote(`Pago Bre-B #${id} aprobado. Tokens cargados.`);
      load();
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'No se pudo aprobar.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="mt-4 rounded-[0.9rem] border border-[#C17A4A]/25 bg-[#16120f] px-4 py-3.5">
      <p className="text-[0.68rem] tracking-[0.14em] text-[#C17A4A]">PAGOS BRE-B</p>
      <p className="mt-1 text-[0.8rem] leading-snug text-[#f3ebe3]/68">
        Aprueba solo cuando el pago ya llegó a la llave. Al aprobar, los tokens se cargan solos.
      </p>
      {note && <p className="mt-2 text-[0.78rem] text-[#e0b08a]">{note}</p>}
      <div className="mt-3 space-y-2">
        {rows.length === 0 && <p className="text-[0.8rem] text-[#f3ebe3]/55">No hay pagos Bre-B pendientes.</p>}
        {rows.map((row) => (
          <div key={row.id} className="rounded-[0.7rem] border border-[#b0947a]/18 px-3 py-2.5">
            <p className="text-[0.9rem] text-[#f3ebe3]">
              {row.alias} · {row.tokens} tokens · ${row.amountCop.toLocaleString('es-CO')} COP
            </p>
            <p className="mt-0.5 text-[0.74rem] text-[#f3ebe3]/60">
              Ref. {row.reference}
              {row.reportedAt ? ` · reportado ${row.reportedAt}` : ' · aún sin reporte'}
            </p>
            {row.note && <p className="mt-1 text-[0.76rem] text-[#f3ebe3]/72">{row.note}</p>}
            <button
              type="button"
              disabled={busyId === row.id}
              onClick={() => void approve(row.id)}
              className="mt-2 rounded-[0.55rem] bg-[#C17A4A] px-3 py-1.5 text-[0.78rem] font-medium text-[#16110d] disabled:opacity-50"
            >
              Aprobar
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
