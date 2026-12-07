"use client";

// Kept as a stable import path; the install state now lives in a single provider
// so landing, Settings, sidebar/profile menu, and mobile settings agree.
export {
  PwaInstallProvider,
  usePwaInstall,
  detectInstallGuide,
  isIosDevice,
  isStandaloneMode,
  INSTALL_GUIDE_COPY,
  type InstallGuide,
  type InstallState,
} from "@/features/pwa/pwa-install-context";
