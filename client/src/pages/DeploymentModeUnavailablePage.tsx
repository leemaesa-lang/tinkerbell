import { PageHeading, Panel } from "@/components/dashboard/Primitives";

export default function DeploymentModeUnavailablePage() {
  return <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
    <PageHeading title="운영 데이터 접근이 제한되어 있습니다" />
    <Panel title="이 배포 환경에서는 운영 API를 호출하지 않습니다.">
      <p className="text-base font-bold leading-7 text-slate-700">
        운영 자료의 조회와 변경은 확인된 운영 환경에서만 사용할 수 있습니다. 이 화면에서는 운영 데이터가 조회되거나 변경되지 않습니다.
      </p>
    </Panel>
  </main>;
}
