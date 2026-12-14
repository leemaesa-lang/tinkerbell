import { createContext, useContext, type ReactNode } from "react";

export type ConsumerStagingMode = "consumer_adult" | "consumer_minor";

const ConsumerStagingModeContext = createContext<ConsumerStagingMode | null>(null);

export function ConsumerStagingModeProvider({
  mode,
  children,
}: {
  mode: ConsumerStagingMode | null;
  children: ReactNode;
}) {
  return (
    <ConsumerStagingModeContext.Provider value={mode}>
      {children}
    </ConsumerStagingModeContext.Provider>
  );
}

export function useConsumerStagingMode(): ConsumerStagingMode | null {
  return useContext(ConsumerStagingModeContext);
}
