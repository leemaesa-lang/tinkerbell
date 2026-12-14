import { PageHeading, Panel } from "@/components/dashboard/Primitives";

export default function ProductionModuleUnavailablePage() {
  return <>
    <PageHeading title="운영 연동 준비 중" />
    <Panel title="운영 API 연결이 준비되지 않았습니다.">
      <p className="max-w-3xl text-[15px] font-bold leading-7 text-slate-600">이 메뉴의 실운영 MariaDB API는 아직 연결되지 않았습니다. 운영 데이터를 예시 데이터로 대체하거나 변경하지 않습니다. 연결이 완료될 때까지 이 화면에서는 조회·수정 작업을 사용할 수 없습니다.</p>
    </Panel>
  </>;
}
