import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  fallbackAction?: () => void;
  fallbackLabel?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  fallbackAction,
  fallbackLabel = 'Imprimir 58mm',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (!isInstalled && isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#52FF00] px-4 py-2 text-xs font-semibold text-[#051400] transition-colors duration-150 hover:bg-[#6DFF2B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#52FF00] whitespace-nowrap shrink-0"
      >
        <Download className="h-4 w-4" aria-hidden="true" />
        Instalar App
      </button>
    );
  }

  if (!isInstalled && isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#27332D] bg-[#131916] px-4 py-2 text-xs font-semibold text-[#F4F7F5] transition-colors duration-150 hover:border-[#00FF88]/60 hover:text-[#00FF88] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00FF88] whitespace-nowrap shrink-0"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Instalar no iOS
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          >
            <div className="w-full max-w-sm rounded-2xl border border-[#232D28] bg-[#111614] p-6 text-[#F4F7F5]">
              <div className="flex items-center justify-between gap-4">
                <h3
                  id="ios-install-title"
                  className="font-display text-lg font-semibold text-white"
                >
                  Instalar no iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Fechar instruções"
                  className="flex h-10 w-10 items-center justify-center rounded-lg text-[#9AA8A0] hover:bg-[#1B231F] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-4 space-y-3 text-sm leading-relaxed text-[#C2CCC6]">
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-bold text-[#00FF88]">
                    01.
                  </span>
                  <span>
                    Toque no botão{' '}
                    <strong className="inline-flex items-center gap-1 text-white">
                      Partilhar <Share className="h-3.5 w-3.5" />
                    </strong>{' '}
                    na barra do Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-bold text-[#00FF88]">
                    02.
                  </span>
                  <span>
                    Deslize para baixo e selecione{' '}
                    <strong className="text-white">
                      Adicionar ao Ecrã Principal
                    </strong>
                    .
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-6 w-full min-h-[44px] rounded-xl bg-[#00FF88] py-2.5 text-sm font-semibold text-[#04140C] transition-colors hover:bg-[#33FF9F]"
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  if (fallbackAction) {
    return (
      <button
        type="button"
        onClick={fallbackAction}
        className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#52FF00] px-4 py-2 text-xs font-semibold text-[#051400] transition-colors duration-150 hover:bg-[#6DFF2B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#52FF00] whitespace-nowrap shrink-0"
      >
        {fallbackLabel}
      </button>
    );
  }

  return null;
};
