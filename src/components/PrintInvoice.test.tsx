import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { PrintInvoice } from '@/components/PrintInvoice';
import { collectInvoiceLines, printClientName, printTotals, CASH_CLIENT_LABEL } from '@/lib/printInvoice';
import { SaleInvoice } from '@/types';

const buildSale = (overrides: Partial<SaleInvoice> = {}): SaleInvoice => ({
  _id: 'a1',
  invoiceNumber: 101,
  modelNumber: 'TST-001',
  name: 'قطعة اختبار',
  quantity: 1,
  price: 100,
  costPrice: 60,
  total: 100,
  paidAmount: 0,
  paymentStatus: 'unpaid',
  customerId: 'c1',
  createdAt: '2026-12-01T10:00:00.000Z',
  ...overrides,
});

describe('printClientName', () => {
  it('بيرجع اسم العميل المسجل', () => {
    const sale = buildSale({ clientId: { _id: 'c1', code: 'CL-1', name: 'أحمد علي', isActive: true }, sellerName: 'مندوب ١' });
    expect(printClientName(sale)).toBe('أحمد علي');
  });

  it('بيرجع الاسم اليدوي لو مفيش عميل مسجل', () => {
    expect(printClientName(buildSale({ clientId: null, clientName: 'عميل يدوي' }))).toBe('عميل يدوي');
  });

  it('بيرجع «عميل نقدي» لو مفيش عميل خالص', () => {
    expect(printClientName(buildSale({ clientId: null, clientName: '' }))).toBe(CASH_CLIENT_LABEL);
  });

  it('عمره ما بيرجع اسم المندوب مكان العميل', () => {
    const sale = buildSale({ clientId: null, clientName: '', sellerName: 'مندوب ١' });
    expect(printClientName(sale)).toBe(CASH_CLIENT_LABEL);
  });
});

describe('collectInvoiceLines', () => {
  it('السطر المفرد بيرجع لوحده', () => {
    const sale = buildSale();
    expect(collectInvoiceLines(sale, [sale])).toHaveLength(1);
  });

  it('بيجمع كل سطور نفس invoiceGroupId', () => {
    const a = buildSale({ _id: 'a', invoiceGroupId: 'g1', total: 100 });
    const b = buildSale({ _id: 'b', invoiceGroupId: 'g1', total: 200 });
    const c = buildSale({ _id: 'c', invoiceGroupId: 'g2', total: 300 });
    const lines = collectInvoiceLines(a, [a, b, c]);
    expect(lines.map((line) => line._id)).toEqual(['a', 'b']);
  });
});

describe('printTotals', () => {
  it('بيحسب الإجمالي والمتبقي على الفاتورة كلها', () => {
    const lines = [
      buildSale({ _id: 'a', total: 100, paidAmount: 50, quantity: 1 }),
      buildSale({ _id: 'b', total: 200, paidAmount: 50, quantity: 2 }),
      buildSale({ _id: 'c', total: 300, paidAmount: 0, quantity: 3 }),
    ];
    const totals = printTotals(lines);
    expect(totals.total).toBe(600);
    expect(totals.paid).toBe(100);
    expect(totals.remaining).toBe(500);
    expect(totals.quantity).toBe(6);
    expect(totals.paymentStatus).toBe('partial');
  });

  it('بيخصم المرتجع زي القايمة', () => {
    const totals = printTotals([buildSale({ total: 780, paidAmount: 500, returnedAmount: 0 })]);
    expect(totals.net).toBe(780);
    expect(totals.remaining).toBe(280);
  });
});

describe('PrintInvoice', () => {
  it('فاتورة سطر واحد بعميل مسجل: بتطبع اسم العميل والمندوب في مكانه', () => {
    const sale = buildSale({
      clientId: { _id: 'c1', code: 'CL-1', name: 'أحمد علي', isActive: true },
      sellerName: 'مندوب ١',
    });
    render(<PrintInvoice type="sale" invoice={sale} lines={[sale]} companyName="شركة اختبار" />);
    expect(screen.getByText('أحمد علي')).toBeInTheDocument();
    expect(screen.getByText(/المندوب: مندوب ١/)).toBeInTheDocument();
    expect(screen.queryByText('عميل نقدي')).not.toBeInTheDocument();
  });

  it('فاتورة 3 أصناف: بتطبع كل السطور وإجمالي الفاتورة', () => {
    const lines = [
      buildSale({ _id: 'a', name: 'صنف أول', total: 100, paidAmount: 100 }),
      buildSale({ _id: 'b', name: 'صنف ثاني', total: 200, paidAmount: 100 }),
      buildSale({ _id: 'c', name: 'صنف ثالث', total: 300, paidAmount: 0 }),
    ];
    render(<PrintInvoice type="sale" invoice={lines[0]} lines={lines} />);
    expect(screen.getByText('صنف أول')).toBeInTheDocument();
    expect(screen.getByText('صنف ثاني')).toBeInTheDocument();
    expect(screen.getByText('صنف ثالث')).toBeInTheDocument();
    expect(screen.getByText(/3 أصناف/)).toBeInTheDocument();
    // صف الهيدر + 3 أصناف
    expect(screen.getAllByRole('row')).toHaveLength(4);
  });

  it('فاتورة عميل يدوي: بتطبع الاسم اليدوي', () => {
    const sale = buildSale({ clientId: null, clientName: 'عميل يدوي' });
    render(<PrintInvoice type="sale" invoice={sale} lines={[sale]} />);
    expect(screen.getByText('عميل يدوي')).toBeInTheDocument();
  });

  it('فاتورة بدون عميل: بتطبع «عميل نقدي»', () => {
    const sale = buildSale({ clientId: null, clientName: '', sellerName: 'مندوب ١' });
    render(<PrintInvoice type="sale" invoice={sale} lines={[sale]} />);
    expect(screen.getByText('عميل نقدي')).toBeInTheDocument();
  });
});
