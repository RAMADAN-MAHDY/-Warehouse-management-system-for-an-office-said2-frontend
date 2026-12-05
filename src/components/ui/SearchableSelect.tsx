'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';

export interface SelectOption<T = unknown> {
  value: string;
  label: string;
  hint?: string;
  raw: T;
}

export interface SelectPage<T = unknown> {
  options: SelectOption<T>[];
  hasMore: boolean;
}

interface SearchableSelectProps<T = unknown> {
  /** المعرّف المختار حاليًا ('' = لا شيء) */
  value: string;
  /** الاسم الظاهر للمختار (لأنه ممكن مايكونش ضمن الصفحة المحمّلة) */
  selectedLabel?: string;
  /** يجيب صفحة واحدة من الباك: البحث + رقم الصفحة */
  fetchPage: (search: string, page: number) => Promise<SelectPage<T>>;
  onChange: (value: string, option: SelectOption<T> | null) => void;
  placeholder: string;
  /** لو موجود، يظهر خيار أول لمسح الاختيار */
  clearLabel?: string;
  required?: boolean;
  disabled?: boolean;
  /** قائمة أعرض من الحقل (للحقول الضيقة زي سطور المنتجات) */
  wideMenu?: boolean;
}

const INPUT_CLASS =
  'w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-xl text-white focus:ring-2 focus:ring-blue-500 outline-none';

export default function SearchableSelect<T = unknown>({
  value,
  selectedLabel,
  fetchPage,
  onChange,
  placeholder,
  clearLabel,
  required,
  disabled,
  wideMenu,
}: SearchableSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 400);
  const [options, setOptions] = useState<SelectOption<T>[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const requestId = useRef(0);
  const fetchRef = useRef(fetchPage);
  fetchRef.current = fetchPage;

  const load = useCallback(async (q: string, pageNum: number) => {
    const id = ++requestId.current;
    setLoading(true);
    setFailed(false);
    try {
      const result = await fetchRef.current(q, pageNum);
      if (id !== requestId.current) return; // طلب أقدم: نتجاهله
      setOptions((prev) => (pageNum === 1 ? result.options : [...prev, ...result.options]));
      setHasMore(result.hasMore);
      setPage(pageNum);
    } catch {
      if (id !== requestId.current) return;
      setFailed(true);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);

  // أول صفحة عند الفتح، وعند تغيّر البحث (بعد الـdebounce)
  useEffect(() => {
    if (open) load(debouncedSearch.trim(), 1);
  }, [open, debouncedSearch, load]);

  // إغلاق عند الضغط برا
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const onScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    if (hasMore && !loading && el.scrollTop + el.clientHeight >= el.scrollHeight - 40) {
      load(debouncedSearch.trim(), page + 1);
    }
  };

  const choose = (opt: SelectOption<T> | null) => {
    onChange(opt ? opt.value : '', opt);
    setOpen(false);
    setSearch('');
  };

  const shownLabel = value ? selectedLabel || '...' : clearLabel || placeholder;

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        className={`${INPUT_CLASS} flex items-center justify-between text-right disabled:opacity-50`}
      >
        <span className={value ? 'truncate' : 'truncate text-gray-400'}>{shownLabel}</span>
        <ChevronDown size={16} className="text-gray-400 shrink-0" />
      </button>
      {required && (
        <input
          tabIndex={-1}
          aria-hidden="true"
          required
          value={value}
          onChange={() => {}}
          className="absolute inset-x-0 bottom-0 h-0 w-full opacity-0 pointer-events-none"
        />
      )}
      {open && (
        <div className={`absolute top-full mt-2 right-0 bg-gray-800 ${wideMenu ? 'w-72 max-w-[85vw]' : 'w-full'} border border-gray-700 rounded-xl shadow-2xl z-30`}>
          <div className="p-2 border-b border-gray-700 relative">
            <Search size={16} className="absolute right-5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            <input
              autoFocus
              type="text"
              maxLength={100}
              placeholder="ابحث..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pr-9 pl-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="max-h-60 overflow-y-auto" onScroll={onScroll}>
            {clearLabel && (
              <button
                type="button"
                onClick={() => choose(null)}
                className="w-full px-4 py-2.5 text-right text-gray-400 hover:bg-gray-700 transition"
              >
                {clearLabel}
              </button>
            )}
            {options.map((opt) => (
              <button
                type="button"
                key={opt.value}
                onClick={() => choose(opt)}
                className={`w-full px-4 py-2.5 text-right hover:bg-gray-700 transition flex justify-between items-center gap-3 ${
                  opt.value === value ? 'bg-gray-700/60' : ''
                }`}
              >
                <span className="text-white text-sm">{opt.label}</span>
                {opt.hint && <span className="text-xs text-gray-400 shrink-0 whitespace-nowrap">{opt.hint}</span>}
              </button>
            ))}
            {loading && <div className="px-4 py-3 text-center text-sm text-gray-400">جاري التحميل...</div>}
            {failed && !loading && (
              <button
                type="button"
                onClick={() => load(debouncedSearch.trim(), options.length ? page + 1 : 1)}
                className="w-full px-4 py-3 text-center text-sm text-red-400 hover:bg-gray-700"
              >
                تعذّر التحميل، اضغط للمحاولة مرة أخرى
              </button>
            )}
            {!loading && !failed && options.length === 0 && (
              <div className="px-4 py-3 text-center text-sm text-gray-500">لا توجد نتائج</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
