import { createTheme, alpha } from "@mui/material/styles";
import type { PaletteMode } from "@mui/material";

export const tokens = {
  primary: "#1557A5", secondary: "#3984D6", navy: "#0B2A5B", background: "#F4F7FC", surface: "#FFFFFF",
  text: "#172B4D", border: "#E4EAF2", success: "#16A34A", warning: "#F59E0B", error: "#DC2626",
};

export function createAppTheme(mode: PaletteMode) {
  const dark = mode === "dark";
  const border = dark ? "#22324A" : tokens.border;
  return createTheme({
    palette: {
      mode,
      primary: { main: dark ? "#4C8FE0" : tokens.primary, contrastText: "#fff" },
      secondary: { main: tokens.secondary },
      success: { main: tokens.success }, warning: { main: tokens.warning }, error: { main: tokens.error },
      background: { default: dark ? "#0B1424" : tokens.background, paper: dark ? "#111D31" : tokens.surface },
      text: { primary: dark ? "#E6EDF7" : tokens.text, secondary: dark ? "#9FB0C8" : "#5E6C84" },
      divider: border,
    },
    shape: { borderRadius: 12 },
    typography: {
      fontFamily: "var(--font-body), 'Segoe UI', system-ui, sans-serif",
      h4: { fontWeight: 700, letterSpacing: "-0.02em" },
      h5: { fontWeight: 700, letterSpacing: "-0.01em" },
      h6: { fontWeight: 700 },
      subtitle2: { fontWeight: 600 },
      button: { textTransform: "none", fontWeight: 600 },
    },
    components: {
      MuiCssBaseline: { styleOverrides: { body: { WebkitFontSmoothing: "antialiased" } } },
      MuiPaper: { defaultProps: { elevation: 0 }, styleOverrides: { root: { backgroundImage: "none", border: `1px solid ${border}` } } },
      MuiAppBar: { styleOverrides: { root: { border: 0 } } },
      MuiDrawer: { styleOverrides: { paper: { border: 0 } } },
      MuiMenu: { styleOverrides: { paper: { border: `1px solid ${border}` } } },
      MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: { root: { borderRadius: 10, paddingInline: 16 } } },
      MuiTextField: { defaultProps: { size: "small", fullWidth: true } },
      MuiSelect: { defaultProps: { size: "small" } },
      MuiChip: { styleOverrides: { root: { fontWeight: 600, borderRadius: 8 } } },
      MuiTableCell: { styleOverrides: { head: { fontWeight: 700, fontSize: 12.5, color: dark ? "#9FB0C8" : "#5E6C84", background: dark ? "#0F1A2C" : "#F8FAFD" }, root: { borderColor: border } } },
      MuiTableRow: { styleOverrides: { root: { "&.MuiTableRow-hover:hover": { backgroundColor: alpha(tokens.secondary, dark ? 0.08 : 0.05) } } } },
      MuiDialog: { styleOverrides: { paper: { borderRadius: 16 } } },
      MuiTab: { styleOverrides: { root: { textTransform: "none", fontWeight: 600, minHeight: 44 } } },
      MuiTabs: { styleOverrides: { root: { minHeight: 44 } } },
    },
  });
}
