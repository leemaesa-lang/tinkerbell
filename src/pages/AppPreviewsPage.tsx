import { useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";

function previewOrigin(port: number): string | null {
  if (typeof window === "undefined") return null;
  const current = new URL(window.location.origin);

  if (current.hostname.endsWith(".sg2.manus.computer") && /^\d+-/.test(current.hostname)) {
    current.hostname = `${port}-${current.hostname.replace(/^\d+-/, "")}`;
    current.port = "";
    return current.origin;
  }

  if (current.hostname === "localhost" || current.hostname === "127.0.0.1") {
    current.port = String(port);
    return current.origin;
  }

  return null;
}

function PreviewCard({
  title,
  description,
  src,
  heightClass,
}: {
  title: string;
  description: string;
  src: string | null;
  heightClass: string;
}) {
  const [reloadKey, setReloadKey] = useState(0);

  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <header className="flex min-h-[74px] items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-extrabold text-slate-900">{title}</h2>
          <p className="mt-1 text-[11px] leading-4 text-slate-500">{description}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setReloadKey(key => key + 1)}
            disabled={!src}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            aria-label={`${title} 새로고침`}
            title="미리보기 새로고침"
          >
            <RefreshCw size={15} />
          </button>
        </div>
      </header>
      {src ? (
        <iframe
          key={reloadKey}
          title={title}
          src={src}
          loading="eager"
          referrerPolicy="strict-origin-when-cross-origin"
          className={`${heightClass} w-full bg-white`}
        />
      ) : (
        <div className={`flex ${heightClass} items-center justify-center bg-slate-50 px-6 text-center text-sm text-slate-500`}>
          현재 주소에서는 샌드박스 앱 미리보기를 연결할 수 없습니다. WebDev Preview에서 이 화면을 열어 주세요.
        </div>
      )}
    </section>
  );
}

export default function AppPreviewsPage({ embedded = false }: { embedded?: boolean }) {
  const previews = useMemo(() => {
    const consumerOrigin = previewOrigin(3001);
    const partnerOrigin = previewOrigin(3002);
    return {
      consumer: consumerOrigin ? `${consumerOrigin}/?demo=1` : null,
      partner: partnerOrigin ? `${partnerOrigin}/?demo=1` : null,
    };
  }, []);
  const heightClass = embedded ? "h-[52vh] min-h-[360px]" : "h-[68vh] min-h-[520px]";

  return (
    <div className="space-y-5">
      {embedded ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#E85D04]">LIVE APP PREVIEW</p>
            <h2 className="mt-1 text-lg font-black tracking-tight text-slate-900">소비자·사업자 앱을 이 화면에서 함께 확인</h2>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border border-orange-100 bg-orange-50 px-3 py-1.5 text-[11px] font-bold text-[#C74F09]">
            <span className="h-2 w-2 rounded-full bg-[#FF6F0F]" /> 동시 미리보기
          </span>
        </div>
      ) : (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#E85D04]">SIDE-BY-SIDE PREVIEW</p>
            <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-900">소비자·사업자 앱 미리보기</h1>
            <p className="mt-2 text-sm text-slate-500">두 앱을 이 화면 안에서 나란히 비교할 수 있습니다.</p>
          </div>
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-orange-100 bg-orange-50 px-3 py-1.5 text-[11px] font-bold text-[#C74F09]">
            <span className="h-2 w-2 rounded-full bg-[#FF6F0F]" /> 개발 Preview
          </span>
        </div>
      )}

      <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">
        사업자 화면은 `?demo=1` 개발 전용 샘플 모드입니다. 변경 내용은 해당 브라우저에만 저장되며 실제 계정·운영 데이터에는 반영되지 않습니다.
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <PreviewCard title="소비자 앱" description="소비자 화면 · 중앙 Mock REST 주소 설정" src={previews.consumer} heightClass={heightClass} />
        <PreviewCard title="사업자 앱" description="사업자 운영 화면 · 개발 전용 데모" src={previews.partner} heightClass={heightClass} />
      </div>
    </div>
  );
}
