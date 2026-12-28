'use client';

import { useState } from 'react';
import Image from 'next/image';
import LazyAutoPlayVideo from '@/components/ui/LazyAutoPlayVideo';
import type { StaffMedia } from '@/lib/staff-publication';

export default function StaffMediaView({ media, description, playable = true, autoPlay = false, landscape = false }: { media: StaffMedia; description: string; playable?: boolean; autoPlay?: boolean; landscape?: boolean }) {
  const [playing, setPlaying] = useState(false);
  return <div className={`relative overflow-hidden bg-stone-100 ${landscape ? 'aspect-video' : 'aspect-[3/4]'}`}>
    {media.media_type === 'image' ? <Image src={media.media_url} alt={media.alt || description} fill sizes="(max-width: 640px) 90vw, 460px" className={landscape ? 'object-contain' : 'object-cover'} />
      : autoPlay && playable ? <LazyAutoPlayVideo src={media.media_url} controls ariaLabel={media.alt || description} className="absolute inset-0 h-full w-full object-cover" />
      : playing && playable ? <video src={media.media_url} controls playsInline autoPlay preload="none" aria-label={media.alt || description} className="absolute inset-0 h-full w-full object-contain" />
        : playable ? <button type="button" onClick={() => setPlaying(true)} className="flex h-full min-h-44 w-full flex-col items-center justify-center gap-3 p-5 text-sm text-stone-700 hover:bg-stone-200 focus-visible:outline-2 focus-visible:outline-offset-2" aria-label={`${description}の動画を再生`}>
          <span aria-hidden="true" className="text-3xl text-[#C9A96E]">▷</span><span>施術動画を見る</span>
        </button> : <div className="flex h-full items-center justify-center gap-2 text-sm text-stone-600"><span aria-hidden="true">▷</span>施術動画</div>}
  </div>;
}
