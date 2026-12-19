import { ArrowRight, Search } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { paths } from '@/app/routes/paths';
import { useSettings } from '@/shared/i18n/use-settings';

/**
 * 홈 히어로 사진 위 검색창(사장님 2026-12-19) — «성지 찾기»를 눌러 들어가지 않고 첫 화면에서 바로 입력한다.
 * 제출하면 `/search?q=` 로 간다(검색 화면이 이 값으로 시작한다). 9/16 회의에서 뺐던 것을 다시 둔다.
 */
export function HeroSearchBar() {
  const { t } = useSettings();
  const navigate = useNavigate();
  const [value, setValue] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const q = value.trim();
    navigate(q ? `${paths.search}?q=${encodeURIComponent(q)}` : paths.search);
  };

  return (
    <form
      onSubmit={submit}
      role="search"
      className="pointer-events-auto flex w-full max-w-[560px] items-center gap-2 rounded-full bg-white/95 py-1.5 pl-5 pr-1.5 shadow-lg"
    >
      <Search size={20} aria-hidden className="shrink-0 text-app-text-muted" />
      <input
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={t('searchInputPlaceholder')}
        aria-label={t('findShrines')}
        id="home-hero-search"
        className="min-h-11 min-w-0 flex-1 bg-transparent text-base text-app-text outline-none placeholder:text-app-text-muted"
      />
      <button
        type="submit"
        className="flex min-h-11 shrink-0 items-center justify-center rounded-full bg-brand-blue px-4 text-base font-bold text-white sm:px-5"
      >
        <span className="sr-only sm:not-sr-only">{t('findShrines')}</span>
        <ArrowRight size={20} aria-hidden className="sm:hidden" />
      </button>
    </form>
  );
}
