import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bluetooth,
  Check,
  ClipboardPaste,
  Copy,
  Download,
  Eraser,
  History,
  Printer,
  Settings,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { HistoryView } from './components/HistoryView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PrinterConsoleView } from './components/PrinterConsoleView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SettingsView } from './components/SettingsView';
import { ThermalReceiptPreview } from './components/ThermalReceiptPreview';
import {
  ActiveTab,
  CredelecData,
  ParseMode,
  PrinterConnectionState,
  ReceiptRecord,
  StoreSettings,
} from './types/printer';
import {
  DEFAULT_STORE_SETTINGS,
  QUICK_TEMPLATES,
  SAMPLE_CREDELEC_TEXT,
  formatarCredelec,
  renderReceiptToPngBlob,
} from './utils/credelecParser';
import {
  BluetoothPrinterSession,
  SerialPrinterSession,
  buildEscPosReceipt,
  buildRawBtUri,
  connectBluetoothPrinter,
  connectSerialPrinter,
  isWebBluetoothSupported,
  writeEscPosBluetooth,
  writeEscPosSerial,
} from './utils/escpos';

const SETTINGS_STORAGE_KEY = 'apk_multi_service_settings_v1';
const HISTORY_STORAGE_KEY = 'apk_multi_service_history_v1';

function loadStoredSettings(): StoreSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_STORE_SETTINGS;
    return { ...DEFAULT_STORE_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_STORE_SETTINGS;
  }
}

function loadStoredHistory(): ReceiptRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('editor');
  const [rawInput, setRawInput] = useState<string>(SAMPLE_CREDELEC_TEXT);
  const [parseMode, setParseMode] = useState<ParseMode>('auto');
  const [credelecOverrides, setCredelecOverrides] = useState<
    Partial<CredelecData>
  >({});
  const [showMobileOptions, setShowMobileOptions] = useState(false);

  const [settings, setSettings] = useState<StoreSettings>(loadStoredSettings);
  const [history, setHistory] = useState<ReceiptRecord[]>(loadStoredHistory);

  const [connection, setConnection] = useState<PrinterConnectionState>({
    status: 'disconnected',
    transport: null,
  });
  const btSessionRef = useRef<BluetoothPrinterSession | null>(null);
  const serialSessionRef = useRef<SerialPrinterSession | null>(null);

  const [toast, setToast] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3400);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  const receipt = useMemo(
    () =>
      formatarCredelec(rawInput, settings, parseMode, credelecOverrides),
    [rawInput, settings, parseMode, credelecOverrides]
  );

  const handleInputChange = (value: string) => {
    setRawInput(value);
    setCredelecOverrides({});
  };

  const recordPrint = (
    targetReceipt: ReturnType<typeof formatarCredelec>,
    sourceText: string,
    via: string
  ) => {
    const entry: ReceiptRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
      type: targetReceipt.type,
      rawInput: sourceText,
      plainText: targetReceipt.plainText,
      credelec: targetReceipt.credelec,
      printedVia: via,
    };
    setHistory((prev) => [entry, ...prev].slice(0, 100));
  };

  const handlePasteClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        showToast('Área de transferência vazia.');
        return;
      }
      handleInputChange(text);
      showToast('Texto colado e analisado.');
    } catch {
      showToast(
        'Permissão negada ao ler área de transferência. Cole manualmente.'
      );
    }
  };

  const handleCopyFormatted = async () => {
    try {
      await navigator.clipboard.writeText(receipt.plainText);
      setCopied(true);
      showToast('Recibo formatado copiado.');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast('Não foi possível copiar o texto.');
    }
  };

  const handleDownloadPng = async () => {
    try {
      const blob = await renderReceiptToPngBlob(receipt);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download =
        receipt.type === 'credelec' && receipt.credelec?.contador
          ? `credelec_${receipt.credelec.contador}.png`
          : `recibo_58mm_${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('Imagem PNG 58mm descarregada.');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Erro ao gerar imagem PNG.'
      );
    }
  };

  const printWithActiveTransport = async (
    targetReceipt: ReturnType<typeof formatarCredelec>,
    sourceText: string
  ) => {
    if (!targetReceipt.lines.some((l) => l.text.trim())) {
      showToast('Escreva ou cole algum texto antes de imprimir.');
      return;
    }

    if (connection.status === 'connected' && btSessionRef.current) {
      try {
        const bytes = buildEscPosReceipt(targetReceipt.lines, {
          stripAccents: settings.stripAccentsEscPos,
          feedLines: settings.rawBtBaudFeed,
        });
        await writeEscPosBluetooth(btSessionRef.current, bytes);
        recordPrint(targetReceipt, sourceText, 'Bluetooth ESC/POS');
        showToast('Enviado para impressora Bluetooth 58mm.');
        return;
      } catch (err) {
        setConnection({
          status: 'error',
          transport: 'bluetooth',
          errorMessage:
            err instanceof Error
              ? err.message
              : 'Erro de envio Bluetooth',
        });
        showToast('Erro Bluetooth. A usar impressão do sistema...');
      }
    }

    if (connection.status === 'connected' && serialSessionRef.current) {
      try {
        const bytes = buildEscPosReceipt(targetReceipt.lines, {
          stripAccents: settings.stripAccentsEscPos,
          feedLines: settings.rawBtBaudFeed,
        });
        await writeEscPosSerial(serialSessionRef.current, bytes);
        recordPrint(targetReceipt, sourceText, 'USB Serial');
        showToast('Enviado para impressora USB 58mm.');
        return;
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Erro na porta USB.'
        );
      }
    }

    recordPrint(targetReceipt, sourceText, 'Sistema 58mm');
    window.print();
  };

  const handlePrintRawBt = () => {
    if (!receipt.lines.some((l) => l.text.trim())) {
      showToast('Escreva ou cole algum texto antes de enviar ao RawBT.');
      return;
    }
    const bytes = buildEscPosReceipt(receipt.lines, {
      stripAccents: settings.stripAccentsEscPos,
      feedLines: settings.rawBtBaudFeed,
    });
    const uri = buildRawBtUri(bytes);
    recordPrint(receipt, rawInput, 'RawBT Android');
    window.location.href = uri;
    showToast('A abrir RawBT para impressão Bluetooth...');
  };

  const handleConnectBluetooth = async () => {
    setConnection({ status: 'connecting', transport: 'bluetooth' });
    try {
      const session = await connectBluetoothPrinter();
      btSessionRef.current = session;
      serialSessionRef.current = null;
      setConnection({
        status: 'connected',
        transport: 'bluetooth',
        deviceName: session.device.name || 'MTP-II 58mm',
      });
      showToast(
        `Conectada a ${session.device.name || 'Impressora Bluetooth 58mm'}.`
      );
    } catch (err) {
      setConnection({
        status: 'error',
        transport: 'bluetooth',
        errorMessage:
          err instanceof Error ? err.message : 'Falha na ligação Bluetooth.',
      });
      showToast(
        err instanceof Error
          ? err.message
          : 'Não foi possível ligar via Bluetooth.'
      );
    }
  };

  const handleQuickConnectStep1 = () => {
    if (isWebBluetoothSupported()) {
      void handleConnectBluetooth();
    } else {
      setActiveTab('impressora');
      showToast('Escolha o método de ligação da impressora 58mm.');
    }
  };

  const handleConnectSerial = async (baudRate: number) => {
    setConnection({ status: 'connecting', transport: 'serial' });
    try {
      const session = await connectSerialPrinter(baudRate);
      serialSessionRef.current = session;
      btSessionRef.current = null;
      setConnection({
        status: 'connected',
        transport: 'serial',
        deviceName: `Porta USB (${baudRate} bps)`,
      });
      showToast('Impressora USB ligada.');
    } catch (err) {
      setConnection({
        status: 'error',
        transport: 'serial',
        errorMessage:
          err instanceof Error ? err.message : 'Falha na ligação USB.',
      });
    }
  };

  const handleDisconnect = () => {
    if (btSessionRef.current?.device.gatt?.connected) {
      btSessionRef.current.device.gatt.disconnect();
    }
    if (serialSessionRef.current) {
      void serialSessionRef.current.port.close().catch(() => undefined);
    }
    btSessionRef.current = null;
    serialSessionRef.current = null;
    setConnection({ status: 'disconnected', transport: null });
    showToast('Impressora desligada.');
  };

  const handleTestPrint = async () => {
    const testReceipt = formatarCredelec(
      SAMPLE_CREDELEC_TEXT,
      settings,
      'credelec'
    );
    await printWithActiveTransport(testReceipt, SAMPLE_CREDELEC_TEXT);
  };

  const handleReprintFromHistory = async (record: ReceiptRecord) => {
    setRawInput(record.rawInput);
    setParseMode(record.type);
    setCredelecOverrides(record.credelec || {});
    setActiveTab('editor');

    const rebuilt = formatarCredelec(
      record.rawInput,
      settings,
      record.type,
      record.credelec
    );
    setTimeout(() => {
      void printWithActiveTransport(rebuilt, record.rawInput);
    }, 80);
  };

  const navItems: { id: ActiveTab; label: string }[] = [
    { id: 'editor', label: 'Editor' },
    { id: 'historico', label: 'Histórico' },
    { id: 'impressora', label: 'Impressora' },
    { id: 'configuracoes', label: 'Configurações' },
  ];

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-[#050706] text-[#F4F7F5]">
      {/* Desktop/Tablet 3-Zone Top Bar (Hidden on mobile so the page starts cleanly with the main title) */}
      <header className="z-30 hidden w-full shrink-0 border-b border-[#18201C] bg-[#050706]/95 pt-[env(safe-area-inset-top)] md:block">
        <div className="flex h-13 w-full items-center justify-between gap-4 px-5 lg:px-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('editor')}
            className="font-display text-base font-bold tracking-wide text-[#52FF00] uppercase whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#52FF00] md:text-xl"
          >
            APK MULTI SERVICE
          </button>

          {/* Zone 2: 4 Single-line Navigation Links */}
          <nav
            aria-label="Navegação principal"
            className="hidden items-center gap-6 md:flex"
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-[#52FF00]'
                      : 'text-[#9AA8A0] hover:text-white'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[15px] h-0.5 bg-[#52FF00]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Contextual Action */}
          <div className="flex items-center shrink-0">
            <PWAInstallButton
              fallbackAction={() =>
                void printWithActiveTransport(receipt, rawInput)
              }
              fallbackLabel="Imprimir"
            />
          </div>
        </div>
      </header>

      {/* Main Content Container - Zero-Scroll Full Screen Workspace */}
      <main className="flex min-h-0 w-full flex-1 flex-col overflow-hidden px-3 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 sm:px-5 sm:py-3 lg:px-8 lg:py-4">
        {activeTab === 'editor' && (
          <div className="flex min-h-0 w-full flex-1 flex-col gap-2 md:grid md:grid-cols-12 md:items-stretch md:gap-4 lg:gap-6">
            {/* Left Column (Mobile Top Flow + Tablet/Laptop Left Panel) */}
            <section className="flex min-h-0 flex-1 flex-col gap-2 md:col-span-7 md:flex-initial md:gap-3">
              {/* Condensed Neon Lime Headline + Real Printer Telemetry */}
              <div className="shrink-0 text-center md:text-left">
                <h1 className="font-display text-[21px] leading-none font-bold tracking-tight text-[#52FF00] uppercase sm:text-2xl lg:text-3xl">
                  APK MULTI SERVICE - PRINT 58MM
                </h1>
                <div className="mt-0.5 flex flex-wrap items-center justify-center gap-x-2 text-[10px] font-medium sm:text-xs md:mt-1 md:justify-start">
                  {connection.status === 'connected' ? (
                    <span className="inline-flex items-center gap-1 text-[#52FF00]">
                      <span
                        className="h-2 w-2 rounded-full bg-[#52FF00]"
                        aria-hidden="true"
                      />
                      Conectado - {connection.deviceName || 'MTP-II'}
                    </span>
                  ) : (
                    <span className="text-[#9AA8A0]">
                      {connection.status === 'connecting'
                        ? 'A ligar impressora 58mm...'
                        : 'Desconectado · 58mm Offline'}
                    </span>
                  )}
                  <span className="text-[#4B5B53]" aria-hidden="true">
                    ·
                  </span>
                  <span
                    className={
                      receipt.type === 'credelec'
                        ? 'font-semibold text-[#52FF00]'
                        : 'text-[#C2CCC6]'
                    }
                  >
                    {receipt.type === 'credelec'
                      ? 'Credelec EDM Detetado'
                      : 'Modo Texto Livre'}
                  </span>
                </div>
              </div>

              {/* Step 1: Cobalt Blue Connect Button */}
              <button
                type="button"
                onClick={handleQuickConnectStep1}
                className="flex h-10 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[#1565E8] px-4 font-display text-sm font-bold tracking-wide text-white uppercase shadow-md transition-colors duration-150 hover:bg-[#1E72FA] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1565E8] md:h-11 md:text-base"
              >
                <Bluetooth className="h-4 w-4 shrink-0" aria-hidden="true" />
                {connection.status === 'connected'
                  ? `1. IMPRESSORA LIGADA (${connection.deviceName || 'MTP-II'})`
                  : '1. CONECTAR IMPRESSORA 58MM'}
              </button>

              {/* White High-Contrast Paper Input Card (flex-1 so it fills available screen height cleanly) */}
              <div className="flex min-h-[96px] flex-1 flex-col rounded-xl bg-white p-2.5 text-[#111827] shadow-lg md:rounded-2xl md:p-4">
                <div className="flex shrink-0 items-center justify-between gap-2">
                  <label
                    htmlFor="receipt-raw-input"
                    className="truncate text-[10px] font-bold tracking-wider text-[#475569] uppercase md:text-[11px]"
                  >
                    COLE AQUI QUALQUER INFORMAÇÃO...
                  </label>

                  {/* Compact inline quick-actions inside card */}
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void handlePasteClipboard()}
                      title="Colar"
                      className="inline-flex h-7 items-center gap-1 rounded-md border border-[#CBD5E1] bg-[#F1F5F9] px-2 text-[11px] font-semibold text-[#0F172A] hover:bg-[#E2E8F0]"
                    >
                      <ClipboardPaste
                        className="h-3 w-3 shrink-0"
                        aria-hidden="true"
                      />
                      <span>Colar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleInputChange(SAMPLE_CREDELEC_TEXT);
                        setParseMode('auto');
                      }}
                      title="Exemplo Credelec"
                      className="inline-flex h-7 items-center gap-1 rounded-md border border-[#CBD5E1] bg-[#F1F5F9] px-2 text-[11px] font-semibold text-[#0F172A] hover:bg-[#E2E8F0]"
                    >
                      <Sparkles
                        className="h-3 w-3 shrink-0"
                        aria-hidden="true"
                      />
                      <span className="hidden sm:inline">Credelec</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowMobileOptions(true)}
                      title="Modelos e editar campos"
                      className="inline-flex h-7 items-center gap-1 rounded-md border border-[#CBD5E1] bg-[#F1F5F9] px-2 text-[11px] font-semibold text-[#1565E8] hover:bg-[#E2E8F0] md:hidden"
                    >
                      <SlidersHorizontal
                        className="h-3 w-3 shrink-0"
                        aria-hidden="true"
                      />
                      <span>Opções</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleInputChange('')}
                      aria-label="Limpar texto"
                      title="Limpar"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#CBD5E1] bg-[#F1F5F9] text-[#64748B] hover:text-red-600"
                    >
                      <Eraser className="h-3 w-3 shrink-0" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <textarea
                  id="receipt-raw-input"
                  value={rawInput}
                  onChange={(e) => handleInputChange(e.target.value)}
                  placeholder="COLE AQUI QUALQUER INFORMAÇÃO QUE QUERES IMPRIMIR..."
                  className="mt-1.5 min-h-[46px] w-full flex-1 resize-none rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-2.5 font-mono text-xs leading-snug text-[#0F172A] placeholder-[#64748B] focus:border-[#1565E8] focus:bg-white focus:outline-none md:mt-2 md:rounded-xl md:p-3 md:text-sm md:leading-relaxed"
                />

                {/* Tablet / Laptop Mode & Templates Strip (always visible >= md, zero scroll) */}
                <div className="mt-2.5 hidden shrink-0 flex-wrap items-center gap-1.5 border-t border-[#E2E8F0] pt-2.5 md:flex">
                  {(
                    [
                      { id: 'auto', label: 'Automático' },
                      { id: 'credelec', label: 'Credelec EDM' },
                      { id: 'texto', label: 'Texto Livre' },
                    ] as const
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setParseMode(mode.id)}
                      className={`min-h-[28px] rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                        parseMode === mode.id
                          ? 'bg-[#0B2239] text-white'
                          : 'bg-[#F1F5F9] text-[#475569] hover:text-[#0F172A]'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                  <span className="mx-0.5 text-[#CBD5E1]" aria-hidden="true">
                    |
                  </span>
                  {QUICK_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => {
                        handleInputChange(tpl.content);
                        setParseMode('auto');
                      }}
                      className="min-h-[28px] rounded-md border border-[#CBD5E1] bg-[#F8FAFC] px-2 py-1 text-[11px] font-medium text-[#0F172A] transition-colors hover:border-[#1565E8] whitespace-nowrap"
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tablet / Laptop Extracted Credelec Fields (Compact 4-column bar so laptop screens fit 100% without scrolling) */}
              {receipt.type === 'credelec' && receipt.credelec && (
                <div className="hidden shrink-0 rounded-xl border border-[#1E2623] bg-[#0F1412] p-3 md:block">
                  <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
                    <div>
                      <label
                        htmlFor="field-contador"
                        className="block text-[10px] font-medium text-[#9AA8A0]"
                      >
                        Contador
                      </label>
                      <input
                        id="field-contador"
                        type="text"
                        value={receipt.credelec.contador}
                        onChange={(e) =>
                          setCredelecOverrides((prev) => ({
                            ...prev,
                            contador: e.target.value,
                          }))
                        }
                        placeholder="123456789"
                        className="mt-1 h-8 w-full rounded-md border border-[#232D28] bg-[#080B0A] px-2.5 font-mono text-xs text-white focus:border-[#52FF00] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="field-valor"
                        className="block text-[10px] font-medium text-[#9AA8A0]"
                      >
                        Valor (MT)
                      </label>
                      <input
                        id="field-valor"
                        type="text"
                        value={receipt.credelec.valor}
                        onChange={(e) =>
                          setCredelecOverrides((prev) => ({
                            ...prev,
                            valor: e.target.value,
                          }))
                        }
                        placeholder="500.00 MT"
                        className="mt-1 h-8 w-full rounded-md border border-[#232D28] bg-[#080B0A] px-2.5 font-mono text-xs text-[#52FF00] focus:border-[#52FF00] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="field-token"
                        className="block text-[10px] font-medium text-[#9AA8A0]"
                      >
                        Token (20 dígitos)
                      </label>
                      <input
                        id="field-token"
                        type="text"
                        value={receipt.credelec.token}
                        onChange={(e) =>
                          setCredelecOverrides((prev) => ({
                            ...prev,
                            token: e.target.value,
                          }))
                        }
                        placeholder="1234 5678 9012 3456 7890"
                        className="mt-1 h-8 w-full rounded-md border border-[#232D28] bg-[#080B0A] px-2.5 font-mono text-xs text-white focus:border-[#52FF00] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="field-data"
                        className="block text-[10px] font-medium text-[#9AA8A0]"
                      >
                        Data e Hora
                      </label>
                      <input
                        id="field-data"
                        type="text"
                        value={receipt.credelec.dataHora}
                        onChange={(e) =>
                          setCredelecOverrides((prev) => ({
                            ...prev,
                            dataHora: e.target.value,
                          }))
                        }
                        className="mt-1 h-8 w-full rounded-md border border-[#232D28] bg-[#080B0A] px-2.5 font-mono text-xs text-white focus:border-[#52FF00] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}
            </section>

            {/* Right Column: Live 58mm Preview + Step 2 Print CTA */}
            <aside className="flex min-h-0 flex-[1.15] flex-col justify-between gap-2 rounded-xl border border-[#1E2623] bg-[#0F1412] p-2.5 sm:p-4 md:col-span-5 md:flex-initial md:gap-3 md:rounded-2xl md:p-5">
              <ThermalReceiptPreview receipt={receipt} settings={settings} />

              {/* Step 2: Electric Lime Green Print CTA + Quick Export */}
              <div className="shrink-0 space-y-1.5 border-t border-[#1E2623] pt-2 md:space-y-2.5 md:pt-3">
                <button
                  type="button"
                  onClick={() =>
                    void printWithActiveTransport(receipt, rawInput)
                  }
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#52FF00] px-4 font-display text-base font-bold tracking-wide text-[#051400] uppercase shadow-lg transition-transform duration-150 hover:bg-[#6DFF2B] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#52FF00] md:h-12 md:text-lg"
                >
                  <Printer
                    className="h-4 w-4 shrink-0 md:h-5 md:w-5"
                    aria-hidden="true"
                  />
                  2. IMPRIMIR AGORA NA TÉRMICA
                </button>

                <div className="grid grid-cols-2 gap-1.5 md:gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopyFormatted()}
                    className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-[#25302B] bg-[#141C18] px-2 text-[11px] font-medium text-[#E4EBE7] transition-colors hover:border-[#52FF00]/60 hover:text-white whitespace-nowrap md:h-9 md:text-xs"
                  >
                    {copied ? (
                      <Check
                        className="h-3.5 w-3.5 shrink-0 text-[#52FF00]"
                        aria-hidden="true"
                      />
                    ) : (
                      <Copy
                        className="h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    {copied ? 'Copiado' : 'Copiar'}
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleDownloadPng()}
                    className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-[#25302B] bg-[#141C18] px-2 text-[11px] font-medium text-[#E4EBE7] transition-colors hover:border-[#52FF00]/60 hover:text-white whitespace-nowrap md:h-9 md:text-xs"
                  >
                    <Download
                      className="h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    PNG 58mm
                  </button>
                </div>
              </div>
            </aside>
          </div>
        )}

        {activeTab === 'historico' && (
          <div className="min-h-0 flex-1 overflow-y-auto pr-1">
            <HistoryView
              records={history}
              onLoadRecord={(rec) => {
                setRawInput(rec.rawInput);
                setParseMode(rec.type);
                setCredelecOverrides(rec.credelec || {});
                setActiveTab('editor');
                showToast('Recibo carregado no editor.');
              }}
              onReprintRecord={(rec) => void handleReprintFromHistory(rec)}
              onDeleteRecord={(id) => {
                setHistory((prev) => prev.filter((item) => item.id !== id));
                showToast('Registo removido.');
              }}
              onClearHistory={() => {
                setHistory([]);
                showToast('Histórico limpo.');
              }}
              onGoToEditor={() => setActiveTab('editor')}
            />
          </div>
        )}

        {activeTab === 'impressora' && (
          <div className="min-h-0 flex-1 overflow-y-auto pr-1">
            <PrinterConsoleView
              connection={connection}
              onConnectBluetooth={handleConnectBluetooth}
              onConnectSerial={handleConnectSerial}
              onDisconnect={handleDisconnect}
              onTestPrint={handleTestPrint}
              onSystemPrintTest={() => {
                setRawInput(SAMPLE_CREDELEC_TEXT);
                setParseMode('credelec');
                setActiveTab('editor');
                setTimeout(() => window.print(), 100);
              }}
              onRawBtTest={handlePrintRawBt}
            />
          </div>
        )}

        {activeTab === 'configuracoes' && (
          <div className="min-h-0 flex-1 overflow-y-auto pr-1">
            <SettingsView
              settings={settings}
              onChange={setSettings}
              onReset={() => {
                setSettings(DEFAULT_STORE_SETTINGS);
                showToast('Configurações padrão restauradas.');
              }}
            />
          </div>
        )}
      </main>

      {/* Mobile Options Sheet (keeps main screen 100% locked inside 100dvh with zero scroll) */}
      {showMobileOptions && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="mobile-options-title"
          className="fixed inset-0 z-50 flex items-end bg-black/70 backdrop-blur-xs md:hidden"
        >
          <div className="max-h-[82dvh] w-full overflow-y-auto rounded-t-2xl border-t border-[#1E2623] bg-[#0F1412] p-4 text-[#F4F7F5]">
            <div className="flex items-center justify-between gap-4 border-b border-[#1E2623] pb-3">
              <h2
                id="mobile-options-title"
                className="font-display text-lg font-bold text-white uppercase"
              >
                Modo, Modelos e Edição
              </h2>
              <button
                type="button"
                onClick={() => setShowMobileOptions(false)}
                aria-label="Fechar opções"
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#18201C] text-[#9AA8A0] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <div className="text-xs font-medium text-[#9AA8A0]">
                  Modo de formatação
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'auto', label: 'Automático' },
                      { id: 'credelec', label: 'Credelec' },
                      { id: 'texto', label: 'Texto Livre' },
                    ] as const
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setParseMode(mode.id)}
                      className={`min-h-[38px] rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors ${
                        parseMode === mode.id
                          ? 'bg-[#52FF00] text-[#051400]'
                          : 'border border-[#232D28] bg-[#080B0A] text-[#C2CCC6]'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-medium text-[#9AA8A0]">
                  Modelos rápidos
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {QUICK_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => {
                        handleInputChange(tpl.content);
                        setParseMode('auto');
                        setShowMobileOptions(false);
                      }}
                      className="min-h-[36px] rounded-lg border border-[#232D28] bg-[#080B0A] px-3 py-1.5 text-xs font-medium text-white"
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
              </div>

              {receipt.type === 'credelec' && receipt.credelec && (
                <div className="space-y-3 border-t border-[#1E2623] pt-3">
                  <div className="text-xs font-semibold text-[#52FF00] uppercase">
                    Editar Dados Credelec
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label
                        htmlFor="m-field-contador"
                        className="block text-[11px] text-[#9AA8A0]"
                      >
                        Contador
                      </label>
                      <input
                        id="m-field-contador"
                        type="text"
                        value={receipt.credelec.contador}
                        onChange={(e) =>
                          setCredelecOverrides((prev) => ({
                            ...prev,
                            contador: e.target.value,
                          }))
                        }
                        className="mt-1 min-h-[38px] w-full rounded-lg border border-[#232D28] bg-[#080B0A] px-2.5 font-mono text-xs text-white"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="m-field-valor"
                        className="block text-[11px] text-[#9AA8A0]"
                      >
                        Valor (MT)
                      </label>
                      <input
                        id="m-field-valor"
                        type="text"
                        value={receipt.credelec.valor}
                        onChange={(e) =>
                          setCredelecOverrides((prev) => ({
                            ...prev,
                            valor: e.target.value,
                          }))
                        }
                        className="mt-1 min-h-[38px] w-full rounded-lg border border-[#232D28] bg-[#080B0A] px-2.5 font-mono text-xs text-[#52FF00]"
                      />
                    </div>
                    <div className="col-span-2">
                      <label
                        htmlFor="m-field-token"
                        className="block text-[11px] text-[#9AA8A0]"
                      >
                        Token (20 dígitos)
                      </label>
                      <input
                        id="m-field-token"
                        type="text"
                        value={receipt.credelec.token}
                        onChange={(e) =>
                          setCredelecOverrides((prev) => ({
                            ...prev,
                            token: e.target.value,
                          }))
                        }
                        className="mt-1 min-h-[38px] w-full rounded-lg border border-[#232D28] bg-[#080B0A] px-2.5 font-mono text-xs text-white"
                      />
                    </div>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowMobileOptions(false)}
                className="min-h-[44px] w-full rounded-xl bg-[#52FF00] py-2.5 font-display text-sm font-bold text-[#051400] uppercase"
              >
                Aplicar e Voltar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar (shrink-0 inside h-dvh flex column = exact 100% viewport fit) */}
      <nav
        aria-label="Navegação móvel"
        className="z-30 grid h-12 shrink-0 grid-cols-4 border-t border-[#18201C] bg-[#050706] pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {[
          { id: 'editor' as const, label: 'Editor', icon: Printer },
          { id: 'historico' as const, label: 'Histórico', icon: History },
          { id: 'impressora' as const, label: 'Impressora', icon: Bluetooth },
          { id: 'configuracoes' as const, label: 'Ajustes', icon: Settings },
        ].map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                isActive ? 'text-[#52FF00]' : 'text-[#8C9B93]'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Real Offline Indicator */}
      <OfflineIndicator />

      {/* Action Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-14 right-3 z-50 rounded-lg border border-[#52FF00]/40 bg-[#0F1713] px-3.5 py-2 text-xs font-medium text-white shadow-xl md:bottom-5 md:right-5"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
