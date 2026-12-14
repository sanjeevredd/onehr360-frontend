import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export interface Toast { id: number; message: string; severity: "success" | "error" | "info" | "warning" }
interface UiState { mode: "light" | "dark"; sidebarCollapsed: boolean; toasts: Toast[]; unread: number }
const initialState: UiState = { mode: "light", sidebarCollapsed: false, toasts: [], unread: 0 };

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    setMode(state, action: PayloadAction<"light" | "dark">) { state.mode = action.payload; },
    toggleSidebar(state) { state.sidebarCollapsed = !state.sidebarCollapsed; },
    pushToast(state, action: PayloadAction<Omit<Toast, "id">>) { state.toasts.push({ ...action.payload, id: Date.now() + Math.random() }); },
    dismissToast(state, action: PayloadAction<number>) { state.toasts = state.toasts.filter((t) => t.id !== action.payload); },
    setUnread(state, action: PayloadAction<number>) { state.unread = action.payload; },
  },
});
export const { setMode, toggleSidebar, pushToast, dismissToast, setUnread } = uiSlice.actions;
export default uiSlice.reducer;
