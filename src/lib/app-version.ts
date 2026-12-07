import pkg from "../../package.json";

/**
 * Single source of app version for Settings / PWA / About surfaces.
 * The value changes on every release build when package.json is bumped.
 */
export const APP_VERSION: string = process.env.NEXT_PUBLIC_APP_VERSION?.trim() || pkg.version;

export const APP_NAME = "Daynest";
