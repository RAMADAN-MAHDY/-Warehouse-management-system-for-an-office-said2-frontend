import { clientService, representativeService, supplierService, itemService } from '@/services/api';
import type { SelectOption, SelectPage } from '@/components/ui/SearchableSelect';

// حجم الصفحة الصغير في قوائم الاختيار: نحمّل 20 بس وكل ما يسكرول نجيب 20 كمان
export const SELECT_PAGE_SIZE = 20;

const toPage = <T,>(
  res: { status?: boolean; data?: T[]; pagination?: { page: number; totalPages: number } },
  map: (row: T) => SelectOption<T>
): SelectPage<T> => {
  const rows = res?.status ? res.data || [] : [];
  const pg = res?.pagination;
  return { options: rows.map(map), hasMore: Boolean(pg && pg.page < pg.totalPages) };
};

export const fetchClientOptions = async (search: string, page: number) =>
  toPage(await clientService.getAll({ page, limit: SELECT_PAGE_SIZE, search, includeInactive: false }), (c: any) => ({
    value: c._id,
    label: c.name,
    raw: c,
  }));

export const fetchRepresentativeOptions = async (search: string, page: number) =>
  toPage(
    await representativeService.getAll({ page, limit: SELECT_PAGE_SIZE, search, includeInactive: false }),
    (r: any) => ({ value: r._id, label: r.name, raw: r })
  );

export const fetchSupplierOptions = async (search: string, page: number) =>
  toPage(await supplierService.getAll({ page, limit: SELECT_PAGE_SIZE, search }), (s: any) => ({
    value: s._id,
    label: s.name,
    raw: s,
  }));

export const fetchItemOptions = async (search: string, page: number) =>
  toPage(await itemService.getAll({ page, limit: SELECT_PAGE_SIZE, search }), (i: any) => ({
    value: i._id,
    label: `${i.name} (${i.modelNumber})`,
    hint: i.quantity !== undefined ? `المتاح: ${i.quantity}` : undefined,
    raw: i,
  }));
