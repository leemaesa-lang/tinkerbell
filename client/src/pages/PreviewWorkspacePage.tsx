import { useState } from "react";
import { Building2, Code2, LayoutDashboard, RefreshCw, Smartphone, Store } from "lucide-react";

type PreviewTabId = "consumer" | "business" | "admin";
type DevicePresetId = "android" | "iphone";

type PreviewTab = {
  id: PreviewTabId;
  label: string;
  source: string;
  icon: typeof Building2;
};

type DevicePreset = {
  id: DevicePresetId;
  label: string;
  width: number;
  height: number;
};

const previewTabs: PreviewTab[] = [
  { id: "consumer", label: "소비자 웹", source: "consumer/client · :3001", icon: Building2 },
  { id: "business", label: "사업자 웹", source: "merchant/client · :3002", icon: Store },
  { id: "admin", label: "대시보드", source: "client · /overview", icon: LayoutDashboard },
];

const devicePresets: DevicePreset[] = [
  { id: "android", label: "Android", width: 412, height: 915 },
  { id: "iphone", label: "iPhone", width: 390, height: 844 },
];

function isEditablePreviewHost(): boolean {
  if (typeof window === "undefined") return false;
  const hostname = window.location.hostname;
  return hostname === "localhost"
    || hostname === "127.0.0.1"
    || (hostname.endsWith(".sg2.manus.computer") && /^\d+-/.test(hostname));
}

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

function localPreviewUrl(tabId: PreviewTabId): string | null {
  if (tabId === "consumer" || tabId === "business") {
    const origin = previewOrigin(tabId === "consumer" ? 3001 : 3002);
    return origin ? `${origin}/?demo=1` : null;
  }
  return isEditablePreviewHost() ? `${window.location.origin}/overview?preview=1` : null;
}

export default function PreviewWorkspacePage() {
  const [activeTab, setActiveTab] = useState<PreviewTabId>("consumer");
  const [activeDeviceId, setActiveDeviceId] = useState<DevicePresetId>("android");
  const [loadedTabs, setLoadedTabs] = useState<Record<PreviewTabId, boolean>>({ consumer: true, business: false, admin: false });
  const [reloadKeys, setReloadKeys] = useState<Record<PreviewTabId, number>>({ consumer: 0, business: 0, admin: 0 });
  const [frameLoaded, setFrameLoaded] = useState<Record<PreviewTabId, boolean>>({ consumer: false, business: false, admin: false });

  const activePreview = previewTabs.find(tab => tab.id === activeTab) ?? previewTabs[0];
  const activeDevice = devicePresets.find(device => device.id === activeDeviceId) ?? devicePresets[0];
  const frameWidth = activeDevice.width + 20;
  const frameHeight = activeDevice.height + 20;

  const activateTab = (tabId: PreviewTabId) => {
    setActiveTab(tabId);
    setLoadedTabs(current => ({ ...current, [tabId]: true }));
  };

  const reloadActiveTab = () => {
    setLoadedTabs(current => ({ ...current, [activeTab]: true }));
    setFrameLoaded(current => ({ ...current, [activeTab]: false }));
    setReloadKeys(current => ({ ...current, [activeTab]: current[activeTab] + 1 }));
  };

  const selectDevice = (deviceId: DevicePresetId) => {
    setActiveDeviceId(deviceId);
    setFrameLoaded(current => ({ ...current, [activeTab]: false }));
  };

  return (
    <div className="flex min-h-full w-full bg-[#F7F8FA]">
      <div className="mx-auto flex min-h-full w-full max-w-[1800px] flex-col px-0 py-0">
        <div role="tablist" aria-label="팅커벨 웹 화면 선택" className="flex shrink-0 items-end gap-1 overflow-x-auto border-b border-slate-300 px-1">
          {previewTabs.map(tab => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`preview-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`preview-panel-${tab.id}`}
                onClick={() => activateTab(tab.id)}
                className={`group flex shrink-0 items-center gap-2 whitespace-nowrap rounded-t-xl border border-b-0 px-3 py-2 text-left text-[13px] transition ${selected ? "z-10 -mb-px border-slate-300 bg-white font-extrabold text-slate-900" : "border-transparent bg-slate-200/70 font-semibold text-slate-600 hover:bg-slate-100"}`}
              >
                <Icon size={15} className={selected ? "text-[#E85D04]" : "text-slate-500"} />
                <span>{tab.label} · 로컬 소스</span>
              </button>
            );
          })}
        </div>

        <section className="flex min-h-0 flex-1 flex-col overflow-visible rounded-b-xl rounded-tr-xl border border-slate-300 bg-white shadow-sm" aria-label={`${activePreview.label} 로컬 소스 프리뷰`}>
          <div className="flex min-h-[36px] shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-1 sm:px-4">
            <div className="flex min-w-0 items-center gap-2">
              <Code2 size={14} className="shrink-0 text-emerald-700" />
              <span className="truncate text-[12px] font-semibold text-slate-700">{activePreview.source}</span>
              <span className="hidden text-[11px] text-slate-500 sm:inline">저장 후 자동 반영</span>
            </div>
            <button type="button" onClick={reloadActiveTab} aria-label={`${activePreview.label} 새로고침`} title="이 로컬 앱 새로고침" className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100">
              <RefreshCw size={15} />
            </button>
          </div>

          <div className="flex shrink-0 flex-wrap items-center justify-center gap-2 border-b border-slate-200 bg-white px-3 py-1" role="group" aria-label="휴대폰 화면 크기 선택">
            {devicePresets.map(device => {
              const selected = activeDeviceId === device.id;
              return (
                <button
                  key={device.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => selectDevice(device.id)}
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[12px] transition ${selected ? "border-slate-900 bg-slate-900 font-bold text-white" : "border-slate-200 bg-white font-semibold text-slate-600 hover:bg-slate-50"}`}
                >
                  <Smartphone size={15} />
                  <span>{device.label}</span>
                  <span className={selected ? "text-slate-300" : "text-slate-400"}>{device.width}×{device.height}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-1 items-start justify-center overflow-visible bg-[#EEF1F5] px-1 py-1" style={{ minHeight: frameHeight + 8 }}>
            <div className="relative shrink-0 overflow-visible" style={{ width: frameWidth, height: frameHeight }}>
              <div className="overflow-hidden rounded-[42px] border-[10px] border-slate-900 bg-slate-900 shadow-[0_18px_50px_rgba(15,23,42,0.22)]" style={{ width: frameWidth, height: frameHeight }}>
                <div className="h-full w-full overflow-hidden rounded-[30px] bg-white">
                  {previewTabs.map(tab => {
                    const visible = activeTab === tab.id;
                    const loaded = loadedTabs[tab.id];
                    const src = localPreviewUrl(tab.id);
                    return (
                      <div
                        key={tab.id}
                        id={`preview-panel-${tab.id}`}
                        role="tabpanel"
                        aria-labelledby={`preview-tab-${tab.id}`}
                        hidden={!visible}
                        className="relative h-full w-full"
                        style={{ width: activeDevice.width, height: activeDevice.height }}
                      >
                        {loaded && src ? (
                          <iframe
                            key={`${tab.id}-${reloadKeys[tab.id]}-${activeDeviceId}`}
                            title={`${tab.label} ${activeDevice.label} 로컬 소스 프리뷰`}
                            src={src}
                            loading="eager"
                            referrerPolicy="strict-origin-when-cross-origin"
                            allow="geolocation; clipboard-read; clipboard-write"
                            onLoad={() => setFrameLoaded(current => ({ ...current, [tab.id]: true }))}
                            className="block border-0 bg-white"
                            style={{ width: activeDevice.width, height: activeDevice.height }}
                          />
                        ) : null}
                        {loaded && src && !frameLoaded[tab.id] ? (
                          <div className="absolute inset-0 z-10 flex items-center justify-center bg-white" role="status" aria-label="로컬 앱 불러오는 중" aria-live="polite">
                            <RefreshCw size={24} className="animate-spin text-[#E85D04]" />
                          </div>
                        ) : null}
                        {loaded && !src ? (
                          <div className="flex h-full w-full items-center justify-center bg-white px-6 text-center text-sm font-medium text-slate-500" role="status">
                            편집 가능한 로컬 소스 프리뷰는 Manus Preview 또는 localhost에서 열어 주세요.
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
