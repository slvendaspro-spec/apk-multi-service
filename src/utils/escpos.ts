import { ReceiptLine } from '../types/printer';

// Standard ESC/POS GATT service UUIDs for 58mm BLE thermal printers
const PRINTER_SERVICE_UUIDS = [
  '000018f0-0000-1000-8000-00805f9b34fb',
  '49535343-fe7d-4ae5-8fa9-9fafd205e455',
  'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
  '0000ff00-0000-1000-8000-00805f9b34fb',
  '0000fee7-0000-1000-8000-00805f9b34fb',
];

export interface BluetoothPrinterSession {
  device: BluetoothDevice;
  characteristic: BluetoothRemoteGATTCharacteristic;
}

export interface SerialPrinterSession {
  port: SerialPort;
}

function stripDiacritics(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[º°]/g, 'o');
}

function encodeAsciiBytes(text: string): number[] {
  const bytes: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    bytes.push(code <= 0xff ? code : 0x3f);
  }
  return bytes;
}

export function buildEscPosReceipt(
  lines: ReceiptLine[],
  options: { stripAccents?: boolean; feedLines?: number } = {}
): Uint8Array {
  const { stripAccents = true, feedLines = 3 } = options;
  const bytes: number[] = [];

  // ESC @ - Initialize printer
  bytes.push(0x1b, 0x40);
  // Select international character set / PC850 if available (ESC t 2)
  bytes.push(0x1b, 0x74, 0x02);

  for (const line of lines) {
    // Alignment: ESC a n (0=left, 1=center, 2=right)
    const alignByte = line.align === 'center' ? 1 : line.align === 'right' ? 2 : 0;
    bytes.push(0x1b, 0x61, alignByte);

    // Emphasis / Bold: ESC E n
    bytes.push(0x1b, 0x45, line.bold ? 1 : 0);

    // Character size: GS ! n (0x00 normal, 0x01 double height, 0x11 double width+height)
    bytes.push(0x1d, 0x21, line.doubleSize ? 0x01 : 0x00);

    const safeText = stripAccents ? stripDiacritics(line.text) : line.text;
    bytes.push(...encodeAsciiBytes(safeText));
    bytes.push(0x0a); // LF
  }

  // Reset formatting
  bytes.push(0x1d, 0x21, 0x00);
  bytes.push(0x1b, 0x45, 0x00);
  bytes.push(0x1b, 0x61, 0x00);

  // Feed paper: ESC d n
  bytes.push(0x1b, 0x64, Math.max(1, Math.min(8, feedLines)));

  // Partial cut command (ignored harmlessly by printers without cutter): GS V 66 0
  bytes.push(0x1d, 0x56, 0x42, 0x00);

  return new Uint8Array(bytes);
}

export function isWebBluetoothSupported(): boolean {
  return typeof navigator !== 'undefined' && 'bluetooth' in navigator;
}

export function isWebSerialSupported(): boolean {
  return typeof navigator !== 'undefined' && 'serial' in navigator;
}

export async function connectBluetoothPrinter(): Promise<BluetoothPrinterSession> {
  const bluetooth =
    typeof navigator !== 'undefined' ? navigator.bluetooth : undefined;
  if (!bluetooth) {
    throw new Error(
      'Web Bluetooth não está disponível neste navegador. Use Chrome/Edge no Android ou Desktop, ou use RawBT / Impressão do Sistema.'
    );
  }

  const device = await bluetooth.requestDevice({
    acceptAllDevices: true,
    optionalServices: PRINTER_SERVICE_UUIDS,
  });

  if (!device.gatt) {
    throw new Error('Dispositivo Bluetooth sem suporte GATT.');
  }

  const server = await device.gatt.connect();
  const services = await server.getPrimaryServices();

  let writeChar: BluetoothRemoteGATTCharacteristic | null = null;
  for (const service of services) {
    const chars = await service.getCharacteristics();
    for (const c of chars) {
      if (c.properties.write || c.properties.writeWithoutResponse) {
        writeChar = c;
        break;
      }
    }
    if (writeChar) break;
  }

  if (!writeChar) {
    throw new Error(
      'Impressora conectada, mas nenhuma característica de escrita ESC/POS foi encontrada.'
    );
  }

  return { device, characteristic: writeChar };
}

export async function writeEscPosBluetooth(
  session: BluetoothPrinterSession,
  payload: Uint8Array
): Promise<void> {
  if (!session.device.gatt?.connected) {
    await session.device.gatt?.connect();
  }

  const chunkSize = 100; // Safe BLE chunk size
  for (let offset = 0; offset < payload.length; offset += chunkSize) {
    const chunk = payload.slice(offset, offset + chunkSize);
    if (session.characteristic.properties.writeWithoutResponse) {
      await session.characteristic.writeValueWithoutResponse(chunk);
    } else {
      await session.characteristic.writeValueWithResponse(chunk);
    }
    await new Promise((r) => setTimeout(r, 20));
  }
}

export async function connectSerialPrinter(
  baudRate: number = 9600
): Promise<SerialPrinterSession> {
  const serial =
    typeof navigator !== 'undefined' ? navigator.serial : undefined;
  if (!serial) {
    throw new Error('Web Serial (USB) não é suportado neste navegador.');
  }

  const port = await serial.requestPort();
  await port.open({ baudRate });
  return { port };
}

export async function writeEscPosSerial(
  session: SerialPrinterSession,
  payload: Uint8Array
): Promise<void> {
  if (!session.port.writable) {
    throw new Error('Porta Serial da impressora não está pronta para escrita.');
  }
  const writer = session.port.writable.getWriter();
  try {
    await writer.write(payload);
  } finally {
    writer.releaseLock();
  }
}

export function buildRawBtUri(payload: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < payload.length; i++) {
    binary += String.fromCharCode(payload[i]);
  }
  const base64 = btoa(binary);
  return `rawbt:base64,${base64}`;
}
