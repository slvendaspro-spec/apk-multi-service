import React, { useMemo, useState } from 'react';
import {
  FileText,
  Printer,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { ReceiptRecord } from '../types/printer';

interface HistoryViewProps {
  records: ReceiptRecord[];
  onLoadRecord: (record: ReceiptRecord) => void;
  onReprintRecord: (record: ReceiptRecord) => void;
  onDeleteRecord: (id: string) => void;
  onClearHistory: () => void;
  onGoToEditor: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  records,
  onLoadRecord,
  onReprintRecord,
  onDeleteRecord,
  onClearHistory,
  onGoToEditor,
}) => {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'credelec' | 'texto'>('all');

  const stats = useMemo(() => {
    let credelecCount = 0;
    let totalMt = 0;

    for (const r of records) {
      if (r.type === 'credelec') {
        credelecCount += 1;
        if (r.credelec?.valor) {
          const num = parseFloat(r.credelec.valor.replace(/[^\d.]/g, ''));
          if (Number.isFinite(num)) totalMt += num;
        }
      }
    }

    return {
      totalCount: records.length,
      credelecCount,
      totalMt,
    };
  }, [records]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (filter !== 'all' && r.type !== filter) return false;
      if (!q) return true;
      return (
        r.plainText.toLowerCase().includes(q) ||
        r.rawInput.toLowerCase().includes(q) ||
        (r.credelec?.contador || '').toLowerCase().includes(q) ||
        (r.credelec?.token || '').toLowerCase().includes(q)
      );
    });
  }, [records, filter, search]);

  return (
    <div className="w-full flex-1 space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-white">
            Histórico Offline
          </h1>
          <p className="mt-1 text-sm text-[#9AA8A0]">
            Recibos guardados localmente neste dispositivo para consulta e
            reimpressão rápida.
          </p>
        </div>
        {records.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex min-h-[40px] items-center gap-2 self-start rounded-lg border border-[#2A352F] bg-[#131916] px-4 py-2 text-xs font-medium text-[#D6DFDA] transition-colors hover:border-red-500/50 hover:text-red-300 whitespace-nowrap shrink-0"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Limpar Histórico
          </button>
        )}
      </div>

      {/* Quantitative Summary Strip */}
      <div className="grid grid-cols-1 divide-y divide-[#1E2623] rounded-xl border border-[#1E2623] bg-[#101513] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="p-5">
          <div className="text-xs text-[#8C9B93]">Total de Impressões</div>
          <div className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
            {stats.totalCount}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-[#8C9B93]">Vendas Credelec EDM</div>
          <div className="mt-1 font-mono text-2xl font-bold text-[#00FF88] tabular-nums">
            {stats.credelecCount}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-[#8C9B93]">Volume Credelec Registado</div>
          <div className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
            {stats.totalMt.toFixed(2)} MT
          </div>
        </div>
      </div>

      {/* Search and Segmented Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78877F]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pesquisar contador, token ou texto..."
            aria-label="Pesquisar no histórico"
            className="min-h-[42px] w-full rounded-lg border border-[#1E2623] bg-[#101513] pl-9 pr-4 text-sm text-white placeholder-[#6D7C74] focus:border-[#00FF88] focus:outline-none"
          />
        </div>

        <div
          role="group"
          aria-label="Filtrar por tipo de recibo"
          className="inline-flex items-center gap-1 rounded-lg border border-[#1E2623] bg-[#101513] p-1 self-start"
        >
          {(
            [
              { id: 'all', label: 'Todos' },
              { id: 'credelec', label: 'Credelec' },
              { id: 'texto', label: 'Texto Livre' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`min-h-[34px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                filter === item.id
                  ? 'bg-[#00FF88] text-[#04140C]'
                  : 'text-[#9AA8A0] hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Empty or Populated List */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#1E2623] bg-[#101513] px-6 py-14 text-center">
          <FileText
            className="mx-auto h-9 w-9 text-[#4A5951]"
            aria-hidden="true"
          />
          <h2 className="mt-4 font-display text-base font-semibold text-white">
            {records.length === 0
              ? 'Ainda não existem recibos impressos'
              : 'Nenhum recibo corresponde à pesquisa'}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[#8C9B93]">
            {records.length === 0
              ? 'Quando imprimir um código Credelec ou texto livre, o comprovativo ficará guardado aqui automaticamente.'
              : 'Tente limpar o filtro ou pesquisar outro número de contador ou token.'}
          </p>
          {records.length === 0 && (
            <button
              type="button"
              onClick={onGoToEditor}
              className="mt-5 inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#00FF88] px-5 py-2 text-sm font-semibold text-[#04140C] transition-colors hover:bg-[#33FF9F]"
            >
              Ir para o Editor
            </button>
          )}
        </div>
      ) : (
        <div className="divide-y divide-[#1E2623] overflow-hidden rounded-xl border border-[#1E2623] bg-[#101513]">
          {filtered.map((record) => {
            const formattedDate = new Date(record.createdAt).toLocaleString(
              'pt-PT',
              {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              }
            );

            return (
              <div
                key={record.id}
                className="flex flex-col justify-between gap-4 p-4 transition-colors hover:bg-[#141B18] sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#8C9B93]">
                    <span
                      className={
                        record.type === 'credelec'
                          ? 'font-semibold text-[#00FF88]'
                          : 'font-semibold text-[#D6DFDA]'
                      }
                    >
                      {record.type === 'credelec'
                        ? 'Credelec EDM'
                        : 'Texto Livre 58mm'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {formattedDate}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>via {record.printedVia}</span>
                  </div>

                  {record.type === 'credelec' && record.credelec ? (
                    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                      <span className="font-mono text-sm font-semibold text-white tabular-nums">
                        Contador: {record.credelec.contador || '---'}
                      </span>
                      <span className="font-mono text-sm font-bold text-[#00FF88] tabular-nums">
                        {record.credelec.valor || '---'}
                      </span>
                      <span className="font-mono text-xs text-[#9AA8A0] tabular-nums">
                        Token: {record.credelec.token}
                      </span>
                    </div>
                  ) : (
                    <p className="truncate text-sm text-[#E4EBE7]">
                      {record.rawInput.replace(/\s+/g, ' ').trim() ||
                        'Documento sem texto'}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onLoadRecord(record)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#25302B] bg-[#161E1A] px-3 py-1.5 text-xs font-medium text-[#E4EBE7] transition-colors hover:border-[#00FF88]/50 hover:text-white whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Carregar
                  </button>
                  <button
                    type="button"
                    onClick={() => onReprintRecord(record)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#00FF88] px-3 py-1.5 text-xs font-semibold text-[#04140C] transition-colors hover:bg-[#33FF9F] whitespace-nowrap shrink-0"
                  >
                    <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                    Reimprimir
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteRecord(record.id)}
                    aria-label="Excluir recibo"
                    className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-[#25302B] text-[#8C9B93] transition-colors hover:border-red-500/40 hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
