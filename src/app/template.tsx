import { PageTransition } from "@/components/PageTransition";

/** 모든 페이지를 감싼다: template은 주소가 바뀔 때마다 새로 그려지므로 전환 애니메이션이 여기서 일어난다 */
export default function Template({ children }: { children: React.ReactNode }) {
  return <PageTransition>{children}</PageTransition>;
}
