/**
 * 순례길마다 정해진 선 색(2026-12-19 사장님). 서로 구별되고 옅은 회청색 지도 위에서 잘 보이는 8색.
 * 색은 «전체 길 목록 안에서의 순번» 으로 정해 지도 선과 아래 목록 표시가 항상 같은 색이다.
 */
export const ROUTE_COLORS = [
  '#D9480F',
  '#1C7ED6',
  '#2F9E44',
  '#AE3EC9',
  '#E8A100',
  '#0C8599',
  '#C2255C',
  '#5C7CFA',
] as const;

export function routeColor(index: number): string {
  return ROUTE_COLORS[((index % ROUTE_COLORS.length) + ROUTE_COLORS.length) % ROUTE_COLORS.length]!;
}
