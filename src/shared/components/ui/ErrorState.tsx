import { TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';

import { useSettings } from '@/shared/i18n/use-settings';

import { Button } from './Button';
import { EmptyState } from './EmptyState';

/**
 * 오류 상태 — 로딩(`LoadingSpinner`)·빈 상태(`EmptyState`)와 짝을 이루는 공통 컴포넌트.
 *
 * 화면마다 `<p role="alert" className="text-red-600">` 를 따로 쓰던 것을 모은다.
 * - 기본(`inline=false`): 목록·상세를 불러오지 못했을 때 화면 가운데에 크게. `onRetry` 가 있으면 「다시 시도」 버튼.
 * - `inline`: 저장·삭제 실패처럼 폼 옆에 한 줄로.
 * 항상 `role="alert"` 라 스크린리더가 바로 읽는다.
 */
export function ErrorState({
  message,
  title,
  onRetry,
  inline = false,
  id,
}: {
  message: ReactNode;
  /** 큰 모양에서 메시지 위 제목. 없으면 message 만 제목 자리에 */
  title?: ReactNode;
  onRetry?: () => void;
  inline?: boolean;
  id?: string;
}) {
  const { t } = useSettings();

  if (inline) {
    return (
      <p className="mt-2 text-sm font-bold text-red-600" role="alert" id={id}>
        {message}
      </p>
    );
  }
  return (
    <EmptyState
      role="alert"
      id={id}
      compact
      icon={TriangleAlert}
      title={title ?? message}
      description={title ? message : undefined}
      action={
        onRetry ? (
          <Button variant="neutral" onClick={onRetry}>
            {t('retry')}
          </Button>
        ) : undefined
      }
    />
  );
}
