import React, { useState } from 'react';
import {
  Bluetooth,
  CheckCircle2,
  Printer,
  Smartphone,
  Unplug,
  Usb,
  AlertTriangle,
} from 'lucide-react';
import { PrinterConnectionState } from '../types/printer';
import {
  isWebBluetoothSupported,
  isWebSerialSupported,
} from '../utils/escpos';

interface PrinterConsoleViewProps {
  connection: PrinterConnectionState;
  onConnectBluetooth: () => Promise<void>;
  onConnectSerial: (baudRate: number) => Promise<void>;
  onDisconnect: () => void;
  onTestPrint: () => Promise<void>;
  onSystemPrintTest: () => void;
  onRawBtTest: () => void;
}

export const PrinterConsoleView: React.FC<PrinterConsoleViewProps> = ({
  connection,
  onConnectBluetooth,
  onConnectSerial,
  onDisconnect,
  onTestPrint,
  onSystemPrintTest,
  onRawBtTest,
}) => {
  const [baudRate, setBaudRate] = useState(9600);
  const btSupported = isWebBluetoothSupported();
  const serialSupported = isWebSerialSupported();

  return (
    <div className="w-full flex-1 space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-white">
          Impressora Térmica 58mm
        </h1>
        <p className="mt-1 text-sm text-[#9AA8A0]">
          Ligue a sua impressora portátil Bluetooth, cabo USB Serial ou utilize o
          RawBT e o diálogo de impressão do sistema.
        </p>
      </div>

      {/* Active Hardware Connection Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#1E2623] bg-[#101513] p-5 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <div className="text-xs text-[#8C9B93]">Estado da Ligação</div>
          <div className="flex items-center gap-2.5">
            {connection.status === 'connected' ? (
              <>
                <CheckCircle2
                  className="h-5 w-5 text-[#00FF88]"
                  aria-hidden="true"
                />
                <span className="font-display text-base font-semibold text-white">
                  Conectada: {connection.deviceName || 'Impressora 58mm'} (
                  {connection.transport === 'bluetooth' ? 'Bluetooth' : 'USB'})
                </span>
              </>
            ) : connection.status === 'error' ? (
              <>
                <AlertTriangle
                  className="h-5 w-5 text-red-400"
                  aria-hidden="true"
                />
                <span className="text-sm font-medium text-red-300">
                  {connection.errorMessage || 'Falha ao ligar impressora'}
                </span>
              </>
            ) : (
              <span className="font-display text-base font-semibold text-[#C2CCC6]">
                {connection.status === 'connecting'
                  ? 'A emparelhar impressora...'
                  : 'Nenhuma impressora ESC/POS ligada diretamente'}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {connection.status === 'connected' && (
            <>
              <button
                type="button"
                onClick={() => void onTestPrint()}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#00FF88] px-4 py-2 text-xs font-semibold text-[#04140C] transition-colors hover:bg-[#33FF9F] whitespace-nowrap shrink-0"
              >
                <Printer className="h-4 w-4" aria-hidden="true" />
                Imprimir Teste 58mm
              </button>
              <button
                type="button"
                onClick={onDisconnect}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#2A352F] bg-[#161E1A] px-4 py-2 text-xs font-medium text-[#E4EBE7] transition-colors hover:border-red-500/50 hover:text-red-300 whitespace-nowrap shrink-0"
              >
                <Unplug className="h-4 w-4" aria-hidden="true" />
                Desligar
              </button>
            </>
          )}
        </div>
      </div>

      {/* 3 Connection Channels */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {/* Channel 1: Web Bluetooth BLE */}
        <div className="flex flex-col justify-between rounded-xl border border-[#1E2623] bg-[#101513] p-5">
          <div>
            <div className="flex items-center gap-2.5 text-white">
              <Bluetooth className="h-5 w-5 text-[#00FF88]" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold">
                Bluetooth Direto (ESC/POS)
              </h2>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-[#9AA8A0]">
              Ligação direta sem instalar outras apps para impressoras 58mm BLE
              (Xprinter, Goojprt, Rongta, MTP-2) no Android ou computador.
            </p>
            <div className="mt-3 text-xs text-[#78877F]">
              {btSupported
                ? 'Suportado neste navegador'
                : 'Indisponível neste navegador (use RawBT ou Sistema)'}
            </div>
          </div>

          <button
            type="button"
            disabled={!btSupported || connection.status === 'connecting'}
            onClick={() => void onConnectBluetooth()}
            className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#00FF88] px-4 py-2.5 text-sm font-semibold text-[#04140C] transition-colors hover:bg-[#33FF9F] disabled:cursor-not-allowed disabled:bg-[#1E2623] disabled:text-[#6D7C74]"
          >
            <Bluetooth className="h-4 w-4" aria-hidden="true" />
            Procurar Impressora Bluetooth
          </button>
        </div>

        {/* Channel 2: Android RawBT / System Print */}
        <div className="flex flex-col justify-between rounded-xl border border-[#1E2623] bg-[#101513] p-5">
          <div>
            <div className="flex items-center gap-2.5 text-white">
              <Smartphone
                className="h-5 w-5 text-[#00FF88]"
                aria-hidden="true"
              />
              <h2 className="font-display text-base font-semibold">
                Android RawBT &amp; Sistema
              </h2>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-[#9AA8A0]">
              Para impressoras Bluetooth clássicas (SPP) em telemóveis Android,
              envie comandos ESC/POS via RawBT ou use o controlador de impressão
              do sistema.
            </p>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-2.5">
            <button
              type="button"
              onClick={onRawBtTest}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-[#27332D] bg-[#161E1A] px-4 py-2 text-xs font-semibold text-white transition-colors hover:border-[#00FF88]/60 hover:text-[#00FF88]"
            >
              Testar Envio RawBT (Android)
            </button>
            <button
              type="button"
              onClick={onSystemPrintTest}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-[#27332D] bg-[#161E1A] px-4 py-2 text-xs font-semibold text-white transition-colors hover:border-[#00FF88]/60 hover:text-[#00FF88]"
            >
              Testar Impressão Sistema (58mm)
            </button>
          </div>
        </div>

        {/* Channel 3: USB Serial POS */}
        <div className="flex flex-col justify-between rounded-xl border border-[#1E2623] bg-[#101513] p-5">
          <div>
            <div className="flex items-center gap-2.5 text-white">
              <Usb className="h-5 w-5 text-[#00FF88]" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold">
                Cabo USB / Serial (POS)
              </h2>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-[#9AA8A0]">
              Ligue impressoras térmicas de secretária 58mm via porta USB/COM no
              Chrome ou Edge Desktop.
            </p>

            <div className="mt-3">
              <label
                htmlFor="baud-rate-select"
                className="block text-xs text-[#8C9B93]"
              >
                Velocidade (Baud Rate)
              </label>
              <select
                id="baud-rate-select"
                value={baudRate}
                onChange={(e) => setBaudRate(Number(e.target.value))}
                className="mt-1 min-h-[38px] w-full rounded-lg border border-[#232D28] bg-[#0B0F0E] px-3 text-xs font-mono text-white focus:border-[#00FF88] focus:outline-none"
              >
                <option value={9600}>9600 bps (Padrão 58mm)</option>
                <option value={19200}>19200 bps</option>
                <option value={38400}>38400 bps</option>
                <option value={115200}>115200 bps</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            disabled={!serialSupported || connection.status === 'connecting'}
            onClick={() => void onConnectSerial(baudRate)}
            className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-[#27332D] bg-[#161E1A] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:border-[#00FF88]/60 hover:text-[#00FF88] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Usb className="h-4 w-4" aria-hidden="true" />
            Ligar Porta USB / Serial
          </button>
        </div>
      </div>
    </div>
  );
};
