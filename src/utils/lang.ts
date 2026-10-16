import { getConfig } from "./utils";

// UI texts come translated from the plugin's lang/strings_*.txt through the
// `strings` key of the inline config (see ImaticLiveFieldsPlugin::frontendStrings()).
// The English texts below are only a fallback for a config without them.
const FALLBACK = {
    save: "Save",
    cancel: "Cancel",
    clear: "Clear",
    save_failed: "Saving failed: {message}",
    edit_hint: "Ctrl / Cmd + click to edit",
} as const satisfies Record<string, string>;

export type StringKey = keyof typeof FALLBACK;

let strings: Partial<Record<StringKey, string>> | undefined;

export function t(key: StringKey, params: Record<string, string> = {}): string {
    strings ??= (getConfig()?.strings ?? {}) as Partial<Record<StringKey, string>>;
    const text: string = strings[key] ?? FALLBACK[key];

    return text.replace(/\{(\w+)\}/g, (match, name) => params[name] ?? match);
}
