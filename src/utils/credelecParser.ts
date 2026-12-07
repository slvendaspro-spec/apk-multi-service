import {
  CredelecData,
  FormattedReceipt,
  ParseMode,
  ReceiptLine,
  StoreSettings,
} from '../types/printer';

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: 'APK MULTI SERVICE',
  credelecSubtitle: 'VENDA CREDELEC - EDM',
  footerNote: 'Obrigado pela preferência!',
  city: 'Nampula.',
  paperCols: 32,
  includeHeaderOnFreeText: true,
  includeFooterOnFreeText: true,
  emphasizeToken: true,
  stripAccentsEscPos: true,
  rawBtBaudFeed: 3,
};

export const SAMPLE_CREDELEC_TEXT =
  'Compra de 500.00MT, Contador 123456789, Token: 1234-5678-9012-3456-7890.';

export const QUICK_TEMPLATES = [
  {
    id: 'credelec_demo',
    label: 'Exemplo Credelec EDM',
    content: SAMPLE_CREDELEC_TEXT,
  },
  {
    id: 'venda_geral',
    label: 'Recibo de Venda',
    content:
      'RECIBO DE VENDA\nArtigo: Carregador USB-C 20W\nQtd: 1 x 450.00 MT\nTotal Pago: 450.00 MT\nPagamento: Numerario',
  },
  {
    id: 'recarga',
    label: 'Recarga / Serviços',
    content:
      'COMPROVATIVO DE SERVICO\nServico: Impressao e Plastificacao\nCliente: Balcao\nValor: 150.00 MT\nEstado: Pago',
  },
  {
    id: 'wifi',
    label: 'Senha Wi-Fi Loja',
    content:
      'ACESSO WI-FI CLIENTES\nRede: MULTI_SERVICE_5G\nSenha: Nampula2026\nValido para hoje.',
  },
];

export function formatCurrentDateTime(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const day = pad(date.getDate());
  const month = pad(date.getMonth() + 1);
  const year = date.getFullYear();
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  return `${day}/${month}/${year} ${hours}:${minutes}`;
}

export function extractCredelecData(
  textoColado: string,
  customDate?: string
): CredelecData | null {
  if (!textoColado.trim()) return null;

  // Match 20-digit Credelec token (grouped in 4s with hyphens or spaces, or contiguous 20 digits)
  const tokenMatch =
    textoColado.match(
      /(\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4})/
    ) || textoColado.match(/\b(\d{20})\b/);

  if (!tokenMatch) return null;

  const digitsOnly = tokenMatch[1].replace(/\D/g, '');
  if (digitsOnly.length !== 20) return null;

  const groups = digitsOnly.match(/\d{4}/g) || [];
  const tokenLine1 = groups.slice(0, 3).join(' ');
  const tokenLine2 = groups.slice(3, 5).join(' ');

  // Extract Contador / Cliente / Meter number
  const contadorMatch =
    textoColado.match(/(?:Contador|Cliente|Meter|Medidor|N[º°o]?)\D{0,6}(\d{6,13})/i) ||
    textoColado.match(/\b(\d{8,12})\b/);

  // Extract Valor in MT / MZN
  const valorMatch =
    textoColado.match(/(\d+(?:[.,]\d{1,2})?)\s*(?:MT|MZN)\b/i) ||
    textoColado.match(/(?:Valor|Compra|Total|Montante)\D{0,8}(\d+(?:[.,]\d{1,2})?)/i);

  let valorFormatted = '';
  if (valorMatch) {
    const normalizedNum = valorMatch[1].replace(',', '.');
    const parsed = parseFloat(normalizedNum);
    valorFormatted = Number.isFinite(parsed)
      ? `${parsed.toFixed(2)} MT`
      : `${valorMatch[1]} MT`;
  }

  // Optional kWh extraction if present in EDM SMS
  const kwhMatch = textoColado.match(/(\d+(?:[.,]\d{1,2})?)\s*kWh\b/i);

  return {
    contador: contadorMatch ? contadorMatch[1] : '',
    valor: valorFormatted,
    token: groups.join(' '),
    tokenGroups: groups,
    tokenLine1,
    tokenLine2,
    kwh: kwhMatch ? `${kwhMatch[1].replace(',', '.')} kWh` : undefined,
    dataHora: customDate || formatCurrentDateTime(),
  };
}

export function wrapLine(text: string, maxCols: number): string[] {
  const clean = text.replace(/\r/g, '');
  if (!clean.trim()) return [''];

  const words = clean.split(/\s+/);
  const result: string[] = [];
  let current = '';

  for (const word of words) {
    if (word.length > maxCols) {
      if (current) {
        result.push(current);
        current = '';
      }
      for (let i = 0; i < word.length; i += maxCols) {
        result.push(word.slice(i, i + maxCols));
      }
      continue;
    }

    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxCols) {
      current += ` ${word}`;
    } else {
      result.push(current);
      current = word;
    }
  }

  if (current) {
    result.push(current);
  }

  return result;
}

export function centerText(text: string, cols: number): string {
  const trimmed = text.trim();
  if (trimmed.length >= cols) return trimmed;
  const leftPad = Math.floor((cols - trimmed.length) / 2);
  return ' '.repeat(leftPad) + trimmed;
}

/**
 * FUNÇÃO CREDELEC - DETECTA E FORMATA AUTOMÁTICO PARA 58MM
 */
export function formatarCredelec(
  textoColado: string,
  settings: StoreSettings = DEFAULT_STORE_SETTINGS,
  mode: ParseMode = 'auto',
  overrides?: Partial<CredelecData>
): FormattedReceipt {
  const cols = settings.paperCols || 32;
  const divider = '-'.repeat(cols);

  const detected = mode === 'texto' ? null : extractCredelecData(textoColado);
  const isCredelec =
    mode === 'credelec' ? true : mode === 'texto' ? false : detected !== null;

  if (isCredelec) {
    const baseData: CredelecData = detected || {
      contador: '',
      valor: '',
      token: '',
      tokenGroups: [],
      tokenLine1: '',
      tokenLine2: '',
      dataHora: formatCurrentDateTime(),
    };

    const merged: CredelecData = {
      ...baseData,
      ...overrides,
    };

    // Recompute token lines if token was manually edited in overrides
    if (overrides?.token !== undefined) {
      const digits = overrides.token.replace(/\D/g, '');
      const groups = digits.match(/\d{1,4}/g) || [];
      merged.tokenGroups = groups;
      merged.token = groups.join(' ');
      merged.tokenLine1 = groups.slice(0, 3).join(' ');
      merged.tokenLine2 = groups.slice(3, 5).join(' ');
    }

    const lines: ReceiptLine[] = [
      { text: settings.storeName || 'APK MULTI SERVICE', align: 'center', bold: true },
      { text: settings.credelecSubtitle || 'VENDA CREDELEC - EDM', align: 'center', bold: true },
      { text: divider, align: 'left', divider: true },
      { text: `Contador: ${merged.contador || '---'}`, align: 'left' },
      { text: `Valor: ${merged.valor || '---'}`, align: 'left', bold: true },
    ];

    if (merged.kwh) {
      lines.push({ text: `Energia: ${merged.kwh}`, align: 'left' });
    }

    lines.push(
      { text: divider, align: 'left', divider: true },
      { text: 'TOKEN / CÓDIGO:', align: 'left', bold: true },
      {
        text: merged.tokenLine1 || '---- ---- ----',
        align: 'center',
        bold: true,
        doubleSize: settings.emphasizeToken,
      }
    );

    if (merged.tokenLine2 || !merged.tokenLine1) {
      lines.push({
        text: merged.tokenLine2 || '---- ----',
        align: 'center',
        bold: true,
        doubleSize: settings.emphasizeToken,
      });
    }

    lines.push(
      { text: divider, align: 'left', divider: true },
      { text: `Data: ${merged.dataHora}`, align: 'left' },
      { text: settings.footerNote || 'Obrigado pela preferência!', align: 'center' },
      { text: settings.city || 'Nampula.', align: 'center', bold: true }
    );

    const plainText = lines
      .map((line) =>
        line.align === 'center' ? centerText(line.text, cols) : line.text
      )
      .join('\n');

    return {
      type: 'credelec',
      lines,
      plainText,
      credelec: merged,
    };
  }

  // Modo Texto Livre (58mm)
  const lines: ReceiptLine[] = [];

  if (settings.includeHeaderOnFreeText && settings.storeName.trim()) {
    lines.push({ text: settings.storeName.trim(), align: 'center', bold: true });
    lines.push({ text: divider, align: 'left', divider: true });
  }

  const rawParagraphs = textoColado.replace(/\r/g, '').split('\n');
  for (const para of rawParagraphs) {
    const wrapped = wrapLine(para, cols);
    for (const w of wrapped) {
      lines.push({ text: w, align: 'left' });
    }
  }

  if (settings.includeFooterOnFreeText) {
    lines.push({ text: divider, align: 'left', divider: true });
    lines.push({ text: `Data: ${formatCurrentDateTime()}`, align: 'left' });
    if (settings.footerNote.trim()) {
      lines.push({ text: settings.footerNote.trim(), align: 'center' });
    }
    if (settings.city.trim()) {
      lines.push({ text: settings.city.trim(), align: 'center', bold: true });
    }
  }

  const plainText = lines
    .map((line) =>
      line.align === 'center' ? centerText(line.text, cols) : line.text
    )
    .join('\n');

  return {
    type: 'texto',
    lines,
    plainText,
  };
}

/**
 * Renders the 58mm receipt onto a crisp 384px thermal-width PNG canvas
 */
export async function renderReceiptToPngBlob(
  receipt: FormattedReceipt
): Promise<Blob> {
  const width = 384; // Standard 58mm thermal printhead width (384 dots)
  const paddingX = 20;
  const paddingY = 24;
  const baseLineHeight = 26;

  const totalHeight =
    paddingY * 2 +
    receipt.lines.reduce((acc, l) => acc + (l.doubleSize ? 38 : baseLineHeight), 0);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = Math.max(180, totalHeight);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D indisponível');

  // Crisp thermal white background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#0A0A0A';
  ctx.textBaseline = 'top';

  let y = paddingY;
  for (const line of receipt.lines) {
    if (line.divider) {
      ctx.strokeStyle = '#333333';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(paddingX, y + 10);
      ctx.lineTo(width - paddingX, y + 10);
      ctx.stroke();
      ctx.setLineDash([]);
      y += baseLineHeight;
      continue;
    }

    const fontSize = line.doubleSize ? 24 : 16;
    const fontWeight = line.bold ? '700' : '400';
    ctx.font = `${fontWeight} ${fontSize}px "JetBrains Mono", monospace`;

    if (line.align === 'center') {
      ctx.textAlign = 'center';
      ctx.fillText(line.text, width / 2, y);
    } else if (line.align === 'right') {
      ctx.textAlign = 'right';
      ctx.fillText(line.text, width - paddingX, y);
    } else {
      ctx.textAlign = 'left';
      ctx.fillText(line.text, paddingX, y);
    }

    y += line.doubleSize ? 38 : baseLineHeight;
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Falha ao gerar imagem PNG do recibo'));
    }, 'image/png');
  });
}
