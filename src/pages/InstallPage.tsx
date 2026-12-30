// 🔒 2026-12-27 사장님 지시: 「홈 화면 추가」 코드는 사장님 허락 없이 고치지 않는다. 이유·지킴이 시험은 docs/40-knowledge/보호-목록.md
import { Share2 } from 'lucide-react';
import { useState } from 'react';
import { paths } from '@/app/routes/paths';
import { Button, ButtonLink } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { InstallGuide } from '@/shared/components/ui/InstallGuide';
import { PageContainer } from '@/shared/components/ui/PageContainer';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { useSettings } from '@/shared/i18n/use-settings';
import { shareApp, type ShareResult } from '@/shared/lib/share-app';

/**
 * `/install` — 홈 화면에 추가하는 방법 (2026-12-26 사장님 요청).
 *
 * 카톡·문자로 이 주소를 받은 사람이 누르면, 그 사람의 브라우저에 맞는 방법이 바로 뜬다
 * (크롬·삼성 인터넷은 설치 단추 한 번, 아이폰은 그림 안내, 카톡·네이버 앱 안이면 다른 브라우저로 여는 단추).
 * 앱 안 브라우저에서 「크롬에서 열기」를 누르면 이 화면이 크롬에서 다시 열려 설치를 이어 간다.
 * 메신저 미리보기 그림·제목은 scripts/seo-prerender.ts 의 installMeta 가 구워 둔다.
 */
export default function InstallPage() {
  const { t } = useSettings();
  const [shareResult, setShareResult] = useState<ShareResult | null>(null);

  return (
    <PageContainer width="narrow" className="min-h-page pb-16">
      <PageHeader title={t('installApp')} sub={t('installPageSub')} />
      <Card>
        <InstallGuide />
      </Card>
      <div className="mt-4 flex flex-col gap-3">
        <Button
          variant="secondary"
          block
          id="install-page-share"
          onClick={() =>
            void shareApp({ path: paths.install, text: t('installShareText') }).then(setShareResult)
          }
        >
          <Share2 size={20} aria-hidden />
          {t('installShareGuide')}
        </Button>
        <p className="text-center text-sm text-app-text-muted" role="status">
          {shareResult === 'copied'
            ? t('copied')
            : shareResult === 'error'
              ? t('copyFailed')
              : t('installShareGuideSub')}
        </p>
        <ButtonLink to={paths.home} variant="ghost" block>
          {t('installGoHome')}
        </ButtonLink>
      </div>
    </PageContainer>
  );
}
