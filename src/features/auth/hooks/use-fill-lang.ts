import { useEffect, useRef } from 'react';
import { supabase } from '@/shared/api/supabase';
import { useSettings } from '@/shared/i18n/use-settings';
import { mailLanguage } from '../api/auth';
import { shouldFillLang } from '../lib/fill-lang';
import { useSession } from './use-session';

/** 가입 직후 소셜 계정의 `lang` 을 화면 언어로 한 번 채운다(실패해도 조용히 넘어간다) */
export function useFillSignupLanguage() {
  const { session } = useSession();
  const { language } = useSettings();
  const done = useRef(false);
  useEffect(() => {
    const user = session?.user;
    if (!user || done.current || !shouldFillLang(user)) return;
    done.current = true;
    void supabase.auth.updateUser({ data: { lang: mailLanguage(language) } }).catch(() => {});
  }, [session, language]);
}
