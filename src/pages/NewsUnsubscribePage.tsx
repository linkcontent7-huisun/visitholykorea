import { useState, type FormEvent } from 'react';
import { unsubscribeNews } from '@/features/greeting-card/news.repository';
import { Button } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { PageContainer } from '@/shared/components/ui/PageContainer';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { fillPlaceholders } from '@/shared/i18n/dictionary';
import { useSettings } from '@/shared/i18n/use-settings';

/**
 * `/news/unsubscribe` — 소식 메일 그만 받기 (2026-12-27).
 * 정보통신망법 제50조 제5항: 수신 거부에 로그인·본인인증을 요구하지 않는다. 이메일만 적으면 명단에서 지운다.
 * 명단에 없는 주소여도 같은 답을 보인다 — 다른 사람이 신청했는지 떠볼 수 없게.
 */
export default function NewsUnsubscribePage() {
  const { t, language } = useSettings();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || !email.trim()) return;
    setBusy(true);
    const ok = await unsubscribeNews(email);
    setBusy(false);
    if (!ok) {
      setResult({ ok: false, text: t('unsubError') });
      return;
    }
    const date = new Date().toLocaleDateString(language === 'ko' ? 'ko-KR' : language, {
      timeZone: 'Asia/Seoul',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    setResult({ ok: true, text: fillPlaceholders(t('unsubDone'), { date }) });
    setEmail('');
  };

  return (
    <PageContainer width="narrow" className="min-h-page pb-16">
      <PageHeader back title={t('unsubTitle')} />
      <Card>
        <form className="flex flex-col gap-3" onSubmit={(e) => void submit(e)} noValidate>
          <p className="text-base leading-relaxed text-app-text-muted">{t('unsubBody')}</p>
          <label htmlFor="unsub-email" className="text-sm font-bold text-app-text">
            {t('newsEmailLabel')}
          </label>
          <input
            id="unsub-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            maxLength={254}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-12 rounded-lg border border-app-border px-3 text-base"
          />
          <Button type="submit" block disabled={busy || !email.trim()}>
            {t('unsubSubmit')}
          </Button>
          {result && (
            <p
              role="status"
              className={`text-sm leading-relaxed ${result.ok ? 'text-app-text' : 'text-red-700'}`}
            >
              {result.text}
            </p>
          )}
        </form>
      </Card>
    </PageContainer>
  );
}
