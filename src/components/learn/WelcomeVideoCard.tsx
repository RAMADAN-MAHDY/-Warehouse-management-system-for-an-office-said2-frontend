'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSelector } from 'react-redux';
import { PlayCircle, X } from 'lucide-react';
import { RootState } from '@/store';
import { tutorialVideos } from '@/lib/tutorialVideos';

// كارت ترحيب يظهر مرة واحدة بس لكل مستخدم على نفس المتصفح
export default function WelcomeVideoCard() {
  const router = useRouter();
  const user = useSelector((state: RootState) => state.auth.user);
  const [show, setShow] = useState(false);
  const key = user ? `makhzangy_welcome_video_seen_${user._id}` : null;

  useEffect(() => {
    if (!key || tutorialVideos.length === 0) return;
    try {
      if (!localStorage.getItem(key)) setShow(true);
    } catch {}
  }, [key]);

  const dismiss = () => {
    try { if (key) localStorage.setItem(key, '1'); } catch {}
    setShow(false);
  };

  if (!show) return null;

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-black/40 p-4" dir="rtl">
      <div className="relative w-full max-w-md rounded-3xl border border-[#E4DED2] bg-[#F5F2EC] p-7 text-center text-[#2B3A3F] shadow-2xl">
        <button onClick={dismiss} aria-label="إغلاق" className="absolute left-4 top-4 text-[#9AA7A9] hover:text-[#2B3A3F]">
          <X size={20} />
        </button>
        <span className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-[#3E6B68]/10 text-[#3E6B68]">
          <PlayCircle size={30} />
        </span>
        <h2 className="mb-2 text-xl font-bold">أهلًا بيك في المخزنجي</h2>
        <p className="mb-6 text-sm leading-relaxed text-[#6B7C80]">
          جهّزنا لك شرح بالفيديو خطوة بخطوة. دقايق قليلة وتبقى ماشي على النظام بسهولة.
        </p>
        <button
          onClick={() => { dismiss(); router.push(`/learn?v=${tutorialVideos[0].id}`); }}
          className="w-full rounded-xl bg-[#3E6B68] px-4 py-3 font-medium text-white hover:bg-[#355C59]"
        >
          شاهد شرح النظام
        </button>
        <button onClick={dismiss} className="mt-3 text-sm text-[#6B7C80] hover:text-[#2B3A3F]">
          لاحقًا
        </button>
      </div>
    </div>
  );
}
