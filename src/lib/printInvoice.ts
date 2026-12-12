import { Client, SaleInvoice } from '@/types';

/** الاسم الافتراضي لما الفاتورة مفيهاش عميل */
export const CASH_CLIENT_LABEL = 'عميل نقدي';

/**
 * اسم العميل اللي بيتطبع في خانة «تفاصيل العميل»:
 * العميل المسجل (clientId.name)، وإلا الاسم اليدوي (clientName)، وإلا «عميل نقدي».
 * ملحوظة: sellerName هو اسم المندوب، ومينفعش يتحط مكان العميل.
 */
export function printClientName(sale?: Partial<SaleInvoice> | null): string {
  if (!sale) return CASH_CLIENT_LABEL;

  const client = sale.clientId as Client | string | null | undefined;
  if (client && typeof client === 'object' && typeof client.name === 'string' && client.name.trim()) {
    return client.name.trim();
  }

  const manual = (sale.clientName || '').trim();
  return manual || CASH_CLIENT_LABEL;
}

/** اسم المندوب لو موجود في أي سطر (بيتعرض في مكانه، مش بديل عن العميل) */
export function printSellerName(lines: Array<Partial<SaleInvoice>>): string {
  const name = (lines || []).map((line) => (line.sellerName || '').trim()).find(Boolean);
  return name || '';
}

/**
 * سطور الفاتورة اللي بتتطبع مع بعض:
 * لو السطر جزء من فاتورة متعددة الأصناف بنجمع كل سطور نفس invoiceGroupId، وإلا السطر لوحده.
 */
export function collectInvoiceLines(sale: SaleInvoice, allSales: SaleInvoice[]): SaleInvoice[] {
  if (!sale) return [];
  if (!sale.invoiceGroupId) return [sale];

  const lines = (allSales || []).filter((item) => item.invoiceGroupId === sale.invoiceGroupId);
  if (lines.length <= 1) return [sale];

  // ترتيب ثابت حسب تاريخ الإنشاء
  return [...lines].sort((a, b) => String(a.createdAt || '').localeCompare(String(b.createdAt || '')));
}

export interface PrintTotals {
  quantity: number;
  total: number;
  returned: number;
  net: number;
  paid: number;
  remaining: number;
  paymentStatus: 'paid' | 'partial' | 'unpaid';
}

/** إجماليات الفاتورة كلها (كل السطور)، والمرتجع مخصوم زي ما هو في القايمة */
export function printTotals(lines: SaleInvoice[]): PrintTotals {
  const sum = (pick: (line: SaleInvoice) => number | undefined) =>
    (lines || []).reduce((acc, line) => acc + Number(pick(line) || 0), 0);

  const total = sum((line) => line.total);
  const returned = sum((line) => line.returnedAmount);
  const net = total - returned;
  const paid = sum((line) => line.paidAmount);
  const remaining = net - paid;
  const quantity = sum((line) => line.quantity);

  const paymentStatus: PrintTotals['paymentStatus'] =
    remaining <= 0.005 ? 'paid' : paid > 0.005 ? 'partial' : 'unpaid';

  return { quantity, total, returned, net, paid, remaining, paymentStatus };
}
