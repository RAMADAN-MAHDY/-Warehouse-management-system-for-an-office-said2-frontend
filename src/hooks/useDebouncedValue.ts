import { useEffect, useState } from 'react';

// يرجّع القيمة بعد ما تثبت المدة المحددة (ms)، عشان ما نبعتش طلب للسيرفر مع كل حرف
export function useDebouncedValue<T>(value: T, delay = 400): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
