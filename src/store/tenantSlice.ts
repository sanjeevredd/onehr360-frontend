import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { ID, Organization, RolePermission } from "@/types";
import { DEFAULT_PERMISSIONS } from "@/config/app";

interface TenantState { orgs: Organization[]; currentOrgId: ID | null; permissions: RolePermission[]; dataVersion: number }
const initialState: TenantState = { orgs: [], currentOrgId: null, permissions: DEFAULT_PERMISSIONS, dataVersion: 0 };

const tenantSlice = createSlice({
  name: "tenant",
  initialState,
  reducers: {
    setOrgs(state, action: PayloadAction<Organization[]>) { state.orgs = action.payload; },
    switchOrg(state, action: PayloadAction<ID>) { state.currentOrgId = action.payload; state.dataVersion += 1; },
    setPermissions(state, action: PayloadAction<RolePermission[]>) { state.permissions = action.payload; },
    bumpData(state) { state.dataVersion += 1; },
  },
});
export const { setOrgs, switchOrg, setPermissions, bumpData } = tenantSlice.actions;
export default tenantSlice.reducer;
