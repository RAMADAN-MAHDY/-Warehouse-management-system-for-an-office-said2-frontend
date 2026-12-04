'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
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

  // على الموبايل: الفيديو يثبت فوق أثناء السكرول (sticky و fixed مش بيشتغلوا هنا لأن الـ layout فيه overflow-x: hidden و animation، فبنحرك الفيديو بالسكرول)
  const slotRef = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      if (!slotRef.current) return;
      const top = slotRef.current.getBoundingClientRect().top;
      setOffset(window.innerWidth < 1024 && top < 56 ? 56 - top : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); };
  }, []);

  if (!videos.length) {
    return (
      <div className="rounded-3xl bg-[#F5F2EC] text-[#2B3A3F] p-10 text-center border border-[#E4DED2]">
        <GraduationCap className="mx-auto mb-4 text-[#3E6B68]" size={40} />
        <h1 className="text-xl font-bold mb-2">شرح النظام</h1>
        <p className="text-[#6B7C80]">فيديوهات الشرح هتتضاف هنا قريبًا.</p>
      </div>
    );
  }

  return (
    <div dir="rtl" className="mt-12 lg:mt-0 rounded-3xl bg-[#F5F2EC] text-[#2B3A3F] p-4 sm:p-8 shadow-xl border border-[#E4DED2]">
      <header className="flex items-center gap-3 mb-6">
        <span className="grid place-items-center h-11 w-11 rounded-2xl bg-[#3E6B68]/10 text-[#3E6B68]">
          <GraduationCap size={24} />
        </span>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold">تعلّم النظام</h1>
          <p className="text-sm text-[#6B7C80]">{videos.length} فيديو، من البداية للنهاية بالترتيب</p>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[20rem_1fr]">
        <section className="min-w-0 max-lg:contents">
          <div ref={slotRef} className="max-lg:h-[calc((100vw-4rem-2px)*9/16)] lg:h-auto">
          <div style={offset ? { position: 'relative', top: offset, zIndex: 30 } : undefined} className={cn(offset > 0 && 'max-lg:rounded-2xl max-lg:bg-[#F5F2EC] max-lg:pb-2 max-lg:shadow-lg')}>
          <div className="aspect-video w-full overflow-hidden rounded-2xl bg-[#E9E4D9] shadow-md ring-1 ring-[#E4DED2]">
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

        <aside className="lg:order-first rounded-2xl border border-[#E4DED2] bg-white/70 p-2 max-h-[34rem] overflow-y-auto">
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
