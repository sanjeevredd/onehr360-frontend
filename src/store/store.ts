import { configureStore } from "@reduxjs/toolkit";
import auth from "./authSlice";
import tenant from "./tenantSlice";
import ui from "./uiSlice";

export const makeStore = () => configureStore({ reducer: { auth, tenant, ui } });
export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
