export type ParseMode = 'auto' | 'credelec' | 'texto';

export type ActiveTab = 'editor' | 'historico' | 'impressora' | 'configuracoes';

export interface CredelecData {
  contador: string;
  valor: string;
  token: string;
  tokenGroups: string[];
  tokenLine1: string;
  tokenLine2: string;
  kwh?: string;
  dataHora: string;
}

export interface ReceiptLine {
  text: string;
  align?: 'left' | 'center' | 'right';
  bold?: boolean;
  doubleSize?: boolean;
  divider?: boolean;
}

export interface FormattedReceipt {
  type: 'credelec' | 'texto';
  lines: ReceiptLine[];
  plainText: string;
  credelec?: CredelecData;
}

export interface StoreSettings {
  storeName: string;
  credelecSubtitle: string;
  footerNote: string;
  city: string;
  paperCols: number;
  includeHeaderOnFreeText: boolean;
  includeFooterOnFreeText: boolean;
  emphasizeToken: boolean;
  stripAccentsEscPos: boolean;
  rawBtBaudFeed: number;
}

export interface ReceiptRecord {
  id: string;
  createdAt: string;
  type: 'credelec' | 'texto';
  rawInput: string;
  plainText: string;
  credelec?: CredelecData;
  printedVia: string;
}

export interface PrinterConnectionState {
  status: 'disconnected' | 'connecting' | 'connected' | 'error';
  transport: 'bluetooth' | 'serial' | null;
  deviceName?: string;
  errorMessage?: string;
}
