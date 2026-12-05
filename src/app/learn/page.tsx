'use client';

import React, { Suspense, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { GraduationCap, PlayCircle } from 'lucide-react';
import { tutorialVideos } from '@/lib/tutorialVideos';
import { cn } from '@/lib/utils';

function LearnContent() {
  const params = useSearchParams();
  const router = useRouter();
  const videos = tutorialVideos;
  const index = Math.max(0, videos.findIndex((v) => v.id === params.get('v')));
  const current = videos[index];

  // الـ layout المشترك فيه overflow-x: hidden وأنيميشن، وده بيكسر sticky. هنا بس (وبنرجعه بعد ما نسيب الصفحة)
  // بنخليه clip عشان sticky يشتغل من غير رعشة، من غير ما نعدل في ملف الـ layout.
  useEffect(() => {
    const main = document.querySelector('main') as HTMLElement | null;
    const wrap = main?.parentElement as HTMLElement | null;
    const saved = [main, wrap].map((el) => el && { o: el.style.overflowX, a: el.style.animation });
    [main, wrap].forEach((el) => { if (el) { el.style.overflowX = 'clip'; el.style.animation = 'none'; } });
    return () => {
      [main, wrap].forEach((el, i) => { if (el && saved[i]) { el.style.overflowX = saved[i]!.o; el.style.animation = saved[i]!.a; } });
    };
  }, []);

  if (!videos.length) {
    return (
      <div className="-m-4 lg:-m-8 min-h-screen bg-[#F5F2EC] text-[#2B3A3F] p-10 text-center">
        <GraduationCap className="mx-auto mb-4 text-[#3E6B68]" size={40} />
        <h1 className="text-xl font-bold mb-2">شرح النظام</h1>
        <p className="text-[#6B7C80]">فيديوهات الشرح هتتضاف هنا قريبًا.</p>
      </div>
    );
  }

  return (
    <div dir="rtl" className="-m-4 lg:-m-8 min-h-screen bg-[#F5F2EC] px-4 pb-6 pt-4 text-[#2B3A3F] lg:p-8 shadow-[0_0_0_100vmax_#F5F2EC] [clip-path:inset(0_-100vmax)]">
      <header className="relative z-40 mb-3 flex items-center gap-3 pt-12 lg:mb-6 lg:pt-0">
        <span className="grid place-items-center h-11 w-11 rounded-2xl bg-[#3E6B68]/10 text-[#3E6B68]">
          <GraduationCap size={24} />
        </span>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold">تعلّم النظام</h1>
          <p className="text-sm text-[#6B7C80]">{videos.length} فيديو، من البداية للنهاية بالترتيب</p>
        </div>
      </header>

      <div className="grid gap-3 lg:grid-cols-[35fr_65fr] lg:gap-6">
        <section className="min-w-0 max-lg:contents">
          <div className="max-lg:sticky max-lg:top-0 max-lg:z-30 max-lg:-mx-4 max-lg:-mt-14 max-lg:bg-[#F5F2EC] max-lg:pb-2 max-lg:pt-14">
          <div className="aspect-video w-full overflow-hidden max-lg:rounded-none lg:rounded-2xl bg-[#E9E4D9] shadow-md ring-1 ring-[#E4DED2]">
            <iframe
              key={current.youtubeId}
              className="h-full w-full"
              src={`https://www.youtube-nocookie.com/embed/${current.youtubeId}?rel=0`}
              title={current.title}
              allow="accelerometer; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
            />
          </div>
          </div>
          <h2 className="lg:mt-4 text-lg font-bold leading-relaxed">{current.title}</h2>
          <div className="lg:mt-4 flex gap-3">
            {index > 0 && (
              <Link href={`/learn?v=${videos[index - 1].id}`} className="rounded-xl border border-[#D9D2C3] bg-white/70 px-4 py-2 text-sm hover:bg-white">
                السابق
              </Link>
            )}
            {index < videos.length - 1 && (
              <Link href={`/learn?v=${videos[index + 1].id}`} className="rounded-xl bg-[#3E6B68] px-4 py-2 text-sm text-white hover:bg-[#355C59]">
                الفيديو التالي
              </Link>
            )}
          </div>
        </section>

        <aside className="lg:order-first rounded-2xl border border-[#E4DED2] bg-white/70 p-2 lg:max-h-[40rem] overflow-y-auto">
          {videos.map((v, i) => (
            <button
              key={v.id}
              onClick={() => router.replace(`/learn?v=${v.id}`)}
              className={cn(
                'flex w-full items-start gap-3 rounded-xl px-3 py-3 text-right transition-colors',
                i === index ? 'bg-[#3E6B68] text-white' : 'hover:bg-[#F0ECE2] text-[#2B3A3F]'
              )}
            >
              <span className={cn('mt-0.5 text-xs font-bold w-5 shrink-0', i === index ? 'text-white/80' : 'text-[#9AA7A9]')}>{i + 1}</span>
              <span className="flex-1 text-sm leading-relaxed">{v.title}</span>
              {i === index && <PlayCircle size={18} className="mt-0.5 shrink-0" />}
            </button>
          ))}
        </aside>
      </div>
    </div>
  );
}

export default function LearnPage() {
  return (
    <Suspense fallback={null}>
      <LearnContent />
    </Suspense>
  );
}
