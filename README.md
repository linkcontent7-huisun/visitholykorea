# 비지트홀리코리아 (Visit Holy Korea)

한국 가톨릭 성지순례 웹앱입니다. 전국 성지·성당 정보를 찾고, 순례 코스를 따라가고, 다녀온 성지에 순례 기록을 남길 수 있습니다.

- **배포 주소**: <https://www.visitholykorea.com> (Vercel)
- **소스 코드**: <https://github.com/linkcontent7-huisun/visitholykorea>
- 이 저장소는 코디세이 «1-2 · 버튼 누르면 화면이 스르륵 바뀌는 요즘 웹사이트 만들기» 과제 제출물이기도 합니다. 과제 요구와 이 저장소의 대응은 아래 [과제 요구사항 대응](#과제-요구사항-대응)에 정리했습니다.

> 3D 가상 순례(`/visit`)는 «실측 복제가 아닌 시범 모델»이며 공식 콘텐츠가 아닙니다. 별도 Vercel 프로젝트(`visit-3d/`)로 배포되고, 이 앱은 주소만 연결합니다. 과제 평가 범위는 React 앱(`src/`)입니다.

## 핵심 기능

| 기능                           | 설명                                                                                                   |
| ------------------------------ | ------------------------------------------------------------------------------------------------------ |
| 성지 찾기                      | 이름·지역 검색, 내 위치 기준 정렬, 지도(교구 영역), 시·도별 목록                                       |
| 성지 상세                      | 사진, 성지 이야기, 오디오 가이드, 미사 시간·연락처·길찾기 링크, 주변 정보(한국관광공사 TourAPI)        |
| 순례 코스                      | 20여 개 코스 목록/상세                                                                                 |
| **순례 기록 (핵심 CRUD)**      | 성지에 방문 기록·한 줄 메모를 남기고(등록), 모아 보고(조회), 고치고(수정), 지웁니다(삭제). 로그인 필요 |
| 마음 나침반 · 미카엘 AI 가이드 | 질문에 답해 성지를 추천 / 성지 자료 기반 대화형 안내                                                   |
| 6개 언어                       | 한국어·영어·스페인어·프랑스어·포르투갈어·이탈리아어                                                    |
| 관리자 화면                    | 성지 정보·사진 관리(권한자만)                                                                          |

## 기술 스택

`package.json` 기준입니다.

| 영역        | 사용                                                    |
| ----------- | ------------------------------------------------------- |
| UI          | React 19, TypeScript 5.8                                |
| 라우팅      | React Router 7 (`react-router-dom`)                     |
| 서버 상태   | TanStack Query 5 (`useQuery` / `useMutation`)           |
| 스타일      | Tailwind CSS 4                                          |
| 빌드        | Vite 6                                                  |
| 백엔드      | Supabase (PostgreSQL · Auth · Storage · Edge Functions) |
| 외부 데이터 | 한국관광공사 TourAPI (서버 함수로 중계, 실시간 호출)    |
| 배포        | Vercel (`main` 에 합쳐지면 자동 배포)                   |
| 시험·검사   | Vitest, ESLint, Prettier, `tsc`                         |
| 선택        | PWA(홈 화면 추가), Capacitor(네이티브 앱 패키징 설정)   |

Node.js 20.19 이상이 필요합니다.

## 로컬 설치·실행

```bash
git clone https://github.com/linkcontent7-huisun/visitholykorea.git
cd visitholykorea
npm install
cp .env.example .env.local     # 값은 직접 채웁니다 (아래 환경변수)
npm run dev                    # http://localhost:3000
```

| 명령              | 하는 일                                          |
| ----------------- | ------------------------------------------------ |
| `npm run dev`     | 개발 서버                                        |
| `npm run build`   | 타입 검사 → 프로덕션 빌드 → SEO 정적 페이지 생성 |
| `npm run preview` | 빌드 결과 미리보기                               |
| `npm run verify`  | 타입 검사 + 린트 + 테스트 (커밋 전에 실행)       |
| `npm run test`    | 단위 테스트(Vitest)                              |

### 환경변수

`.env.example` 에 이름만 있고 값은 없습니다. 실제 값은 `.env.local` 에 넣으며, `.gitignore` 가 `.env`, `.env.local`, `.env.*.local` 을 제외하므로 저장소에 올라가지 않습니다(`!.env.example` 만 예외). 배포(Vercel)에서는 대시보드의 Environment Variables 에 따로 등록합니다.

| 이름                     | 용도                                                       |
| ------------------------ | ---------------------------------------------------------- |
| `VITE_SUPABASE_URL`      | Supabase 프로젝트 주소                                     |
| `VITE_SUPABASE_ANON_KEY` | Supabase 공개(anon) 키. 접근 제한은 DB의 RLS 정책이 합니다 |
| `VITE_TOUR_PROXY_URL`    | TourAPI 중계 주소                                          |
| `VITE_KAKAO_JS_KEY`      | 카카오 SDK(공유 등)                                        |
| `VITE_APP_URL`           | 앱 자신의 주소                                             |
| `VITE_DOCENT_AUDIO_BASE` | 오디오 가이드 파일 위치                                    |
| `VITE_SUBMISSION_MODE`   | 제출용 화면 모드 스위치(켜면 일부 화면이 달라짐)           |

서버 비밀 키(AI·TourAPI 등)는 브라우저 코드에 넣지 않고 Supabase Edge Function / Vercel 서버 함수의 환경변수로만 둡니다.

### 데이터베이스(Supabase) 준비

```bash
supabase db push                                   # supabase/migrations 적용
psql "$DATABASE_URL" -f supabase/seed/01_holy_sites.sql
supabase functions deploy ai-guide
```

## 폴더 구조

```
src/
├─ app/        앱 틀: 라우터(routes/), 공통 레이아웃(layouts/), 프로바이더(providers/)
├─ pages/      라우트 하나 = 페이지 하나. 기능 조각을 조립만 함
│  └─ site-detail/   성지 상세 페이지 전용 조각
├─ features/   도메인 기능. 기능마다 api/(Supabase 접근) · hooks/(데이터 훅) · components/(UI)
│  ├─ passport/  순례 기록(핵심 CRUD)       ├─ sites/   성지 조회
│  ├─ routes/    순례 코스                  ├─ auth/    로그인·세션
│  ├─ admin/     관리자                     └─ ai-guide/ 미카엘 AI 가이드 …
└─ shared/     어디서나 쓰는 것
   ├─ components/ui/  재사용 UI (Button, Card, Chip, EmptyState, LoadingSpinner, PageHeader …)
   ├─ hooks/          공용 훅 (use-debounced-value 등)
   ├─ lib/ · api/ · i18n/ · types/ · config/
supabase/      migrations(DB 구조) · seed · functions(Edge Function)
api/           Vercel 서버 함수 (TourAPI 중계, 공유 카드 등)
visit-3d/      3D 가상 순례(별도 배포)
docs/          기획·구조·운영 문서
```

의존 방향은 `pages → features → shared` 한쪽입니다.

## 주요 라우트

정의: `src/app/routes/router.tsx`, 주소 이름: `src/app/routes/paths.ts`. 페이지는 모두 `lazy` + `Suspense` 로 필요할 때 내려받습니다.

| 주소                                      | 페이지                             | 설명                                    |
| ----------------------------------------- | ---------------------------------- | --------------------------------------- |
| `/`                                       | `HomePage`                         | 홈                                      |
| `/search`                                 | `SearchPage`                       | **성지 목록**(검색·지도)                |
| `/sites/:siteId`                          | `SiteDetailPage`                   | **성지 상세** (`useParams`)             |
| `/routes` · `/routes/:routeSlug`          | `RoutesPage` · `RouteDetailPage`   | **코스 목록 · 상세**                    |
| `/region/:region`                         | `RegionLandingPage`                | 시·도별 목록                            |
| `/nearby`                                 | `NearbyPage`                       | 가까운 성지                             |
| `/records` · `/records/:stampId`          | `RecordsPage` · `RecordDetailPage` | **내 순례 기록 목록 · 상세**(수정·삭제) |
| `/compass`                                | `CompassPage`                      | 마음 나침반                             |
| `/login` · `/reset-password`              | `LoginPage` · `ResetPasswordPage`  | 로그인                                  |
| `/account` · `/menu`                      | `AccountPage` · `MenuPage`         | 계정 · 더보기                           |
| `/faq` · `/guide` · `/terms` · `/privacy` | 안내 페이지                        |                                         |
| `/admin` · `/admin/sites/:siteId`         | `AdminPage` · `AdminSitePage`      | 관리자(`AdminGate` 로 보호)             |
| `*`                                       | `NotFoundPage`                     | **없는 주소**                           |

화면 위쪽(`TopNav`)과 아래쪽(`BottomNav`) 메뉴는 `AppLayout` 한 곳에서 모든 일반 페이지에 붙습니다.

## 핵심 데이터 CRUD: 순례 기록

Supabase 테이블 `pilgrimage_stamps` 를 데이터로 합니다. 접근은 `src/features/passport/api/stamps.repository.ts`, 화면용 훅은 `src/features/passport/hooks/use-stamps.ts` 입니다. **로그인한 사용자 본인의 기록만** 다룹니다(DB의 RLS 정책).

| 동작         | 어디서                                                   | 코드                                         |
| ------------ | -------------------------------------------------------- | -------------------------------------------- |
| 등록         | 성지 상세 → 한 줄 남기기 (`NoteComposer`)                | `useAddStamp` → `addStamp` (`insert`)        |
| 조회(목록)   | `/records` (`RecordsPage`)                               | `useMyStamps` → `getMyStamps`                |
| 조회(성지별) | 성지 상세                                                | `useMyStamp(siteId)`, `useSiteNotes(siteId)` |
| 조회(상세)   | `/records/:stampId` (`RecordDetailPage`)                 | `useMyStampById`                             |
| 수정         | 성지 상세의 내 기록(`MyNoteEditor`), `/records/:stampId` | `useUpdateStamp` → `updateStamp` (`update`)  |
| 삭제         | `/records`·`/records/:stampId` 의 삭제 단추 (확인창 후)  | `useDeleteStamp` → `deleteStamp` (`delete`)  |

- 로그아웃 상태에서 등록하면 «로그인이 필요합니다» 안내가 나옵니다.
- 기록 상세(`/records/:stampId`, `RecordDetailPage`)는 목록에서 기록을 눌러 들어갑니다. 한 건 조회·수정·삭제를 하고, 없는 id 이거나 불러오기에 실패하면 `EmptyState`/`ErrorState` 로 알립니다. 삭제하면 목록으로 돌아갑니다.
- 성지별 이야기 화면은 `/sites/:siteId` 가 맡습니다.
- 성지 정보·사진 수정/삭제는 관리자 화면(`/admin`)에서만 되며, 일반 사용자 CRUD 가 아닙니다.

### 폼 입력과 검증

- 입력값은 `useState` 로 관리하는 controlled input 입니다(`NoteComposer.tsx`의 `noteDraft`, `visitedOnDraft`).
- `normalizeNote()`(`src/features/passport/lib/stamp-note.ts`)가 공백을 정리하고 빈 내용이면 `null` 을 돌려줍니다. 길이는 `NOTE_MAX_LENGTH`(1000자)로 제한합니다.
- **필수값 검증**: 빈 내용으로 등록하면 입력칸이 `aria-invalid` 가 되고, 입력칸 바로 아래에 «한 줄을 적어 주세요.» 문구(`ErrorState`)가 뜹니다. 글을 입력하면 문구가 사라집니다(`NoteComposer.tsx`의 `formError`). 수정 화면에서 내용을 모두 지우면 같은 방식으로 안내합니다(`MyNoteEditor.tsx`).
- 제출 중에는 단추가 비활성화되고 문구가 «저장 중»으로 바뀝니다(`addStamp.isPending`).
- 저장·사진 올리기가 실패하면 `ErrorState`(inline) 로 입력칸 옆에 실패 문구를 보여 줍니다.

## 로딩 · 에러 · 빈 상태

| 상태    | 처리                                                                                                                                                                                                                                                                                                                                                                                                              |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 로딩    | 공통 컴포넌트 `LoadingSpinner` (`shared/components/ui/`). 훅의 `isLoading` 이면 보여 줌                                                                                                                                                                                                                                                                                                                           |
| 빈 상태 | 공통 컴포넌트 `EmptyState` (아이콘·제목·설명·행동 단추를 prop 으로 받음). `RecordsPage`·`SiteDetailPage` 등에서 사용                                                                                                                                                                                                                                                                                              |
| 에러    | 공통 컴포넌트 `ErrorState` (`shared/components/ui/ErrorState.tsx`): 기본 모양은 화면 가운데에 «다시 시도» 단추(`onRetry`)와 함께, `inline` 모양은 저장·삭제 실패처럼 폼 옆 한 줄로. 항상 `role="alert"`. 현재 순례 기록 화면(`RecordsPage`·`RecordDetailPage`·`NoteComposer`·`MyNoteEditor`)에 적용했고, 다른 화면은 아직 화면별 문구를 씁니다. 앱 전체 예외는 `RouteErrorPage`(라우터 `errorElement`)가 받습니다 |

## 커스텀 훅 예시

| 훅                                                               | 파일                                    | 하는 일                                                                           |
| ---------------------------------------------------------------- | --------------------------------------- | --------------------------------------------------------------------------------- |
| `useMyStamps`, `useAddStamp`, `useUpdateStamp`, `useDeleteStamp` | `features/passport/hooks/use-stamps.ts` | 순례 기록 조회·등록·수정·삭제. 성공하면 `invalidateQueries` 로 목록을 다시 불러옴 |
| `useSite` 등                                                     | `features/sites/hooks/use-sites.ts`     | 성지 조회                                                                         |
| `useDebouncedValue`                                              | `shared/hooks/use-debounced-value.ts`   | 입력이 멈춘 뒤 값을 넘김(`useEffect` + 정리 함수)                                 |
| `useSession`                                                     | `features/auth/hooks/use-session.ts`    | 로그인 세션 구독                                                                  |

## 상태가 바뀌면 화면이 바뀌는 곳

1. **검색**: 검색어 입력 → 250ms 뒤 `debouncedQuery` 변경 → `useMemo` 로 결과 목록 다시 계산 (`src/pages/SearchPage.tsx`).
2. **순례 기록 저장**: 한 줄 저장 성공 → 쿼리 캐시 무효화 → `/records` 와 성지 상세의 목록이 다시 그려짐 (`use-stamps.ts`).
3. **입력 → 단추**: 글 입력/삭제 → `normalizeNote` 결과에 따라 제출 단추 활성·비활성, 저장 중 문구 전환 (`NoteComposer.tsx`).
4. **삭제**: 삭제 확인 → 목록에서 해당 기록이 사라짐 (`RecordsPage.tsx`).

## 과제 요구사항 대응

| 요구                                               | 상태                 | 어디                                                                      |
| -------------------------------------------------- | -------------------- | ------------------------------------------------------------------------- |
| React 18 이상                                      | 충족                 | React 19                                                                  |
| 라우트 5개 이상, 목록/상세, Not Found, 네비게이션  | 충족                 | 위 «주요 라우트»                                                          |
| pages / components / hooks·lib 분리, 공통 레이아웃 | 충족                 | `src/pages`, `src/shared/components`, `src/features/*/hooks`, `AppLayout` |
| 재사용 컴포넌트 8개 이상                           | 충족                 | `src/shared/components/ui/` 20여 개                                       |
| 로딩·빈 상태 공통 컴포넌트                         | 충족                 | `LoadingSpinner`, `EmptyState`                                            |
| 에러 상태 공통 컴포넌트                            | 충족(순례 기록 화면) | `ErrorState`(다른 화면 적용은 아직 일부)                                  |
| 커스텀 훅으로 분리한 조회                          | 충족                 | 위 «커스텀 훅 예시»                                                       |
| Supabase 원격 CRUD                                 | 충족                 | 순례 기록(등록·조회·수정·삭제, 로그인 필요)                               |
| 폼 검증·제출 중·실패 표시                          | 충족                 | 위 «폼 입력과 검증»                                                       |
| 보너스: 전역 상태                                  | 충족                 | `src/shared/i18n/settings-context.ts`(언어·글자 크기), 로그인 세션        |
| 보너스: 메모이제이션                               | 충족                 | `useMemo` · `useCallback` 등 (`SearchPage.tsx`, `RecordsPage.tsx`)        |
| 보너스: 인증 + 보호 라우트                         | **부분**             | Supabase Auth 로그인. 보호 라우트는 관리자 화면 `AdminGate` 만            |

## 시험

```bash
npm run verify    # 타입 검사 + 린트 + 단위 테스트(Vitest)
```

## 데이터 출처와 규정

- 한국관광공사 OpenAPI(TourAPI)는 캐시하지 않고 요청마다 실시간으로 호출합니다.
- 성지 콘텐츠(`holy_sites`)는 자체 수집·정리한 내용이며, 성지 상세에 출처 링크를 표시합니다.

## License

MIT
