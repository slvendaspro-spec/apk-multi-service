import React from 'react';
import { RotateCcw } from 'lucide-react';
import { StoreSettings } from '../types/printer';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  settings: StoreSettings;
  onChange: (next: StoreSettings) => void;
  onReset: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onChange,
  onReset,
}) => {
  const update = <K extends keyof StoreSettings>(
    key: K,
    value: StoreSettings[K]
  ) => {
    onChange({ ...settings, [key]: value });
  };

  return (
    <div className="w-full flex-1 space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-white">
            Configurações do Recibo
          </h1>
          <p className="mt-1 text-sm text-[#9AA8A0]">
            Personalize os dados da loja, largura do rolo 58mm e regras
            ESC/POS. Todas as alterações são guardadas offline.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start">
          <PWAInstallButton />
          <button
            type="button"
            onClick={onReset}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#27332D] bg-[#131916] px-4 py-2 text-xs font-medium text-[#D6DFDA] transition-colors hover:border-[#00FF88]/50 hover:text-white whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Restaurar Padrões
          </button>
        </div>
      </div>

      {/* Store Identity Section */}
      <div className="space-y-4 rounded-xl border border-[#1E2623] bg-[#101513] p-5">
        <h2 className="font-display text-base font-semibold text-white">
          Identidade da Loja
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="setting-store-name"
              className="block text-xs font-medium text-[#9AA8A0]"
            >
              Nome no Cabeçalho
            </label>
            <input
              id="setting-store-name"
              type="text"
              value={settings.storeName}
              onChange={(e) => update('storeName', e.target.value)}
              className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#232D28] bg-[#0B0F0E] px-3 text-sm text-white focus:border-[#00FF88] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="setting-subtitle"
              className="block text-xs font-medium text-[#9AA8A0]"
            >
              Subtítulo Credelec
            </label>
            <input
              id="setting-subtitle"
              type="text"
              value={settings.credelecSubtitle}
              onChange={(e) => update('credelecSubtitle', e.target.value)}
              className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#232D28] bg-[#0B0F0E] px-3 text-sm text-white focus:border-[#00FF88] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="setting-footer"
              className="block text-xs font-medium text-[#9AA8A0]"
            >
              Mensagem de Rodapé
            </label>
            <input
              id="setting-footer"
              type="text"
              value={settings.footerNote}
              onChange={(e) => update('footerNote', e.target.value)}
              className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#232D28] bg-[#0B0F0E] px-3 text-sm text-white focus:border-[#00FF88] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="setting-city"
              className="block text-xs font-medium text-[#9AA8A0]"
            >
              Cidade / Localização
            </label>
            <input
              id="setting-city"
              type="text"
              value={settings.city}
              onChange={(e) => update('city', e.target.value)}
              className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#232D28] bg-[#0B0F0E] px-3 text-sm text-white focus:border-[#00FF88] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Paper & ESC/POS Behavior */}
      <div className="space-y-4 rounded-xl border border-[#1E2623] bg-[#101513] p-5">
        <h2 className="font-display text-base font-semibold text-white">
          Papel 58mm &amp; Formatação ESC/POS
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="setting-cols"
              className="block text-xs font-medium text-[#9AA8A0]"
            >
              Largura em Caracteres
            </label>
            <select
              id="setting-cols"
              value={settings.paperCols}
              onChange={(e) => update('paperCols', Number(e.target.value))}
              className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#232D28] bg-[#0B0F0E] px-3 text-sm text-white focus:border-[#00FF88] focus:outline-none"
            >
              <option value={32}>32 colunas (58mm Padrão)</option>
              <option value={30}>30 colunas (58mm Compacto)</option>
              <option value={28}>28 colunas (Margem Larga)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="setting-feed"
              className="block text-xs font-medium text-[#9AA8A0]"
            >
              Avanço de Papel ao Terminar
            </label>
            <select
              id="setting-feed"
              value={settings.rawBtBaudFeed}
              onChange={(e) =>
                update('rawBtBaudFeed', Number(e.target.value))
              }
              className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#232D28] bg-[#0B0F0E] px-3 text-sm text-white focus:border-[#00FF88] focus:outline-none"
            >
              <option value={2}>2 linhas</option>
              <option value={3}>3 linhas (Recomendado)</option>
              <option value={4}>4 linhas</option>
              <option value={5}>5 linhas</option>
            </select>
          </div>
        </div>

        <div className="divide-y divide-[#1E2623] pt-2">
          {[
            {
              key: 'emphasizeToken' as const,
              title: 'Destacar Token Credelec com letra ampliada',
              desc: 'Aumenta a altura dos 20 dígitos do token na impressora térmica e na pré-visualização.',
            },
            {
              key: 'includeHeaderOnFreeText' as const,
              title: 'Incluir nome da loja no Modo Texto Livre',
              desc: 'Adiciona automaticamente o cabeçalho APK MULTI SERVICE em textos gerais.',
            },
            {
              key: 'includeFooterOnFreeText' as const,
              title: 'Incluir data e rodapé no Modo Texto Livre',
              desc: 'Adiciona data/hora, agradecimento e cidade no fim de textos gerais.',
            },
            {
              key: 'stripAccentsEscPos' as const,
              title: 'Converter acentos para ESC/POS compatível',
              desc: 'Evita caracteres estranhos em impressoras Bluetooth 58mm sem suporte UTF-8 nativo.',
            },
          ].map((item) => (
            <label
              key={item.key}
              className="flex cursor-pointer items-center justify-between gap-4 py-3.5"
            >
              <div className="min-w-0">
                <div className="text-sm font-medium text-white">
                  {item.title}
                </div>
                <div className="mt-0.5 text-xs text-[#8C9B93]">{item.desc}</div>
              </div>
              <input
                type="checkbox"
                checked={settings[item.key]}
                onChange={(e) => update(item.key, e.target.checked)}
                className="h-5 w-5 shrink-0 accent-[#00FF88]"
              />
            </label>
          ))}
        </div>
      </div>
    </div>
  );
};
