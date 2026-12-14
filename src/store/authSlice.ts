import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { Session } from "@/types";

interface AuthState { session: Session | null; hydrated: boolean }
const initialState: AuthState = { session: null, hydrated: false };

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    hydrate(state, action: PayloadAction<Session | null>) { state.session = action.payload; state.hydrated = true; },
    loggedIn(state, action: PayloadAction<Session>) { state.session = action.payload; state.hydrated = true; },
    loggedOut(state) { state.session = null; },
  },
});
export const { hydrate, loggedIn, loggedOut } = authSlice.actions;
export default authSlice.reducer;
