'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  className?: string;
}

/**
 * شريط ترقيم الصفحات الموحّد
 * - الأرقام تصاعدية من ١ لآخر صفحة، وباتجاه RTL صحيح (١ على اليمين)
 * - بيلف على أكتر من سطر على الموبايل بدل ما يتقص من الجناب
 * - الصفحة الحالية واضحة بلون وإطار مميزين
 * - فيه «الأولى» و«السابق» و«التالي» و«الأخيرة»
 */
export default function Pagination({ page, totalPages, onChange, className = '' }: PaginationProps) {
  if (!totalPages || totalPages <= 1) return null;

  const goTo = (target: number) => {
    const next = Math.min(Math.max(1, target), totalPages);
    if (next !== page) onChange(next);
  };

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
  const navBtn =
    'flex h-8 shrink-0 items-center justify-center gap-1 rounded-lg border border-gray-700 px-2 text-sm font-medium text-gray-300 transition-colors hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-40';
  const numBtn =
    'flex h-8 min-w-8 shrink-0 items-center justify-center rounded-lg px-2 text-sm font-medium transition-colors';

  return (
    <nav aria-label="ترقيم الصفحات" className={`mt-6 w-full ${className}`}>
      <div dir="rtl" className="flex flex-col items-center gap-3">
        {/* الأرقام: تصاعدية من ١ لآخر صفحة، وبتلف على أكتر من سطر بدل ما تتقص */}
        <div className="flex w-full flex-wrap items-center justify-center gap-2">
          {pages.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => goTo(p)}
              aria-current={p === page ? 'page' : undefined}
              aria-label={`صفحة ${p}`}
              className={`${numBtn} ${
                p === page
                  ? 'bg-blue-600 font-bold text-white ring-2 ring-blue-400'
                  : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
              }`}
            >
              {p}
            </button>
          ))}
        </div>

        {/* التنقل: الأولى/السابق، الصفحة الحالية، التالي/الأخيرة */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => goTo(1)}
            disabled={page === 1}
            aria-label="الصفحة الأولى"
            className={`${navBtn} hidden sm:flex`}
          >
            الأولى
          </button>

          <button
            type="button"
            onClick={() => goTo(page - 1)}
            disabled={page === 1}
            aria-label="الصفحة السابقة"
            className={navBtn}
          >
            <ChevronRight size={18} />
            <span className="hidden sm:inline">السابق</span>
          </button>

          <span className="px-1 text-xs text-gray-400">
            صفحة {page} من {totalPages}
          </span>

          <button
            type="button"
            onClick={() => goTo(page + 1)}
            disabled={page === totalPages}
            aria-label="الصفحة التالية"
            className={navBtn}
          >
            <span className="hidden sm:inline">التالي</span>
            <ChevronLeft size={18} />
          </button>

          <button
            type="button"
            onClick={() => goTo(totalPages)}
            disabled={page === totalPages}
            aria-label="الصفحة الأخيرة"
            className={`${navBtn} hidden sm:flex`}
          >
            الأخيرة
          </button>
        </div>
      </div>
    </nav>
  );
}
