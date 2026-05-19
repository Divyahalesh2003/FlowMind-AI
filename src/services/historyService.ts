import type { FlowHistory } from "../types/history";

const STORAGE_KEY = "flowmind-history";

export const saveFlowHistory = (
  flow: FlowHistory
) => {
  const existing = getFlowHistory();

  existing.unshift(flow);

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(existing)
  );
};

export const getFlowHistory = (): FlowHistory[] => {
  const data =
    localStorage.getItem(STORAGE_KEY);

  return data
    ? JSON.parse(data)
    : [];
};

export const deleteFlowHistory = (
  id: string
) => {
  const existing =
    getFlowHistory();

  const filtered =
    existing.filter(
      (item) => item.id !== id
    );

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(filtered)
  );
};