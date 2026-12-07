import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { FormattedReceipt, StoreSettings } from '../types/printer';

interface ThermalReceiptPreviewProps {
  receipt: FormattedReceipt;
  settings: StoreSettings;
}

export const ThermalReceiptPreview: React.FC<ThermalReceiptPreviewProps> = ({
  receipt,
  settings,
}) => {
  const [viewStyle, setViewStyle] = useState<'digital' | 'rolo'>('digital');
  const hasContent = receipt.lines.some((l) => l.text.trim().length > 0);
  const isCredelecDigital =
    receipt.type === 'credelec' && receipt.credelec && viewStyle === 'digital';

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col justify-center">
      {/* Preview Top Metadata & Style Toggle */}
      <div className="mb-1 flex shrink-0 items-center justify-between gap-2 md:mb-2">
        <div className="truncate text-[11px] font-medium text-[#9AA8A0] md:text-xs">
          Preview 58mm (384px) ·{' '}
          <span className="font-mono tabular-nums">
            {settings.paperCols} col
          </span>
        </div>

        <div
          role="group"
          aria-label="Estilo da pré-visualização"
          className="inline-flex shrink-0 items-center gap-0.5 rounded-lg border border-[#1E2623] bg-[#0B0F0D] p-0.5"
        >
          <button
            type="button"
            onClick={() => setViewStyle('digital')}
            className={`min-h-[24px] rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
              viewStyle === 'digital'
                ? 'bg-[#1D2823] text-white'
                : 'text-[#8C9B93] hover:text-white'
            }`}
          >
            Cartão
          </button>
          <button
            type="button"
            onClick={() => setViewStyle('rolo')}
            className={`min-h-[24px] rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
              viewStyle === 'rolo'
                ? 'bg-[#1D2823] text-white'
                : 'text-[#8C9B93] hover:text-white'
            }`}
          >
            Rolo 58mm
          </button>
        </div>
      </div>

      {/* Photo 2 Navy-Top Credelec Receipt Card OR Photo 1 White 384px Card */}
      {isCredelecDigital && receipt.credelec ? (
        <div className="flex min-h-0 w-full flex-col overflow-hidden rounded-xl bg-white text-[#0F172A] shadow-[0_12px_28px_rgba(0,0,0,0.5)] md:rounded-2xl">
          {/* Deep Navy Header matching Photo 2 */}
          <div className="shrink-0 bg-[#0B2239] px-3 py-1.5 text-center text-white md:px-5 md:py-3">
            <div className="font-display text-sm font-bold tracking-wide uppercase md:text-lg">
              {settings.storeName || 'APK MULTI SERVICE'}
            </div>
            <div className="text-[10px] font-semibold tracking-wide text-[#52FF00] md:mt-0.5 md:text-xs">
              {settings.credelecSubtitle || 'VENDA CREDELEC - EDM'}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto space-y-1.5 px-3 py-2 font-mono text-[#111827] md:space-y-3 md:px-5 md:py-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 border-b border-dashed border-[#CBD5E1] pb-1.5 text-[11px] md:block md:space-y-1.5 md:pb-2.5 md:text-sm">
              <div className="flex items-baseline gap-1 md:justify-between">
                <span className="text-[#475569]">Contador:</span>
                <span className="font-bold text-[#0F172A] tabular-nums">
                  {receipt.credelec.contador || '---'}
                </span>
              </div>
              <div className="flex items-baseline gap-1 md:justify-between">
                <span className="text-[#475569]">Valor:</span>
                <span className="font-bold text-[#0B2239] tabular-nums md:text-base">
                  {receipt.credelec.valor || '---'}
                </span>
              </div>
              {receipt.credelec.kwh && (
                <div className="flex w-full items-baseline justify-between gap-2">
                  <span className="text-[#475569]">Energia:</span>
                  <span className="font-semibold text-[#0F172A] tabular-nums">
                    {receipt.credelec.kwh}
                  </span>
                </div>
              )}
            </div>

            <div className="text-center">
              <div className="text-[9px] font-bold tracking-wider text-[#334155] uppercase md:text-xs">
                TOKEN / CÓDIGO:
              </div>
              <div className="mt-0.5 space-y-0 text-[16px] leading-[1.2] font-bold tracking-[0.05em] text-[#050A0E] tabular-nums sm:text-[18px] md:mt-1.5 md:space-y-0.5 md:text-[22px]">
                <div>{receipt.credelec.tokenLine1 || '---- ---- ----'}</div>
                {(receipt.credelec.tokenLine2 ||
                  !receipt.credelec.tokenLine1) && (
                  <div>{receipt.credelec.tokenLine2 || '---- ----'}</div>
                )}
              </div>
            </div>

            <div className="border-t border-dashed border-[#CBD5E1] pt-1.5 text-center md:pt-2.5">
              <div className="text-[10px] font-medium text-[#334155] tabular-nums md:text-xs">
                Emitido: {receipt.credelec.dataHora}
              </div>
              <div className="mt-0.5 inline-flex max-w-full items-center justify-center gap-1 font-sans text-[10px] font-semibold text-[#0D7A4D] md:mt-1.5 md:text-xs">
                <CheckCircle2
                  className="h-3 w-3 shrink-0 md:h-3.5 md:w-3.5"
                  aria-hidden="true"
                />
                <span className="truncate">
                  {settings.footerNote || 'Obrigado pela preferência!'} ·{' '}
                  {settings.city || 'Nampula'}
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="mx-auto flex min-h-0 w-full max-w-[384px] flex-1 flex-col overflow-hidden rounded-xl bg-white text-[#111312] shadow-[0_12px_28px_rgba(0,0,0,0.5)] md:flex-initial md:rounded-2xl">
          <div className="shrink-0 border-b border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 text-[10px] font-semibold text-[#475569] md:px-4 md:py-1.5 md:text-xs">
            Preview 58mm (384px)
          </div>
          <div className="flex-1 overflow-y-auto px-3 py-2 font-mono md:max-h-[380px] md:px-4 md:py-3.5">
            {!hasContent ? (
              <div className="py-4 text-center text-xs text-[#64748B]">
                Cole ou escreva qualquer informação para visualizar no rolo de
                58mm.
              </div>
            ) : (
              <div className="space-y-0.5 leading-[1.3]">
                {receipt.lines.map((line, index) => {
                  if (line.divider) {
                    return (
                      <div
                        key={index}
                        className="my-1 border-b border-dashed border-[#94A3B8]"
                        aria-hidden="true"
                      />
                    );
                  }

                  const alignClass =
                    line.align === 'center'
                      ? 'text-center'
                      : line.align === 'right'
                      ? 'text-right'
                      : 'text-left';

                  const sizeClass = line.doubleSize
                    ? 'text-[15px] tracking-[0.05em] py-0.5 md:text-[18px]'
                    : 'text-[11px] md:text-[12.5px]';

                  const weightClass = line.bold ? 'font-bold' : 'font-normal';

                  return (
                    <div
                      key={index}
                      className={`${alignClass} ${sizeClass} ${weightClass} whitespace-pre-wrap break-words`}
                    >
                      {line.text || '\u00A0'}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Hidden dedicated 58mm Thermal OS Print Node (always exact ESC/POS 58mm roll format) */}
      <div id="thermal-print-area" className="hidden print:block">
        {receipt.lines.map((line, index) =>
          line.divider ? (
            <div
              key={index}
              style={{
                borderBottom: '1px dashed #000',
                margin: '4px 0',
              }}
            />
          ) : (
            <div
              key={index}
              style={{
                textAlign: line.align || 'left',
                fontWeight: line.bold ? 700 : 400,
                fontSize: line.doubleSize ? '14pt' : '10pt',
                letterSpacing: line.doubleSize ? '0.06em' : 'normal',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}
            >
              {line.text || '\u00A0'}
            </div>
          )
        )}
      </div>
    </div>
  );
};
