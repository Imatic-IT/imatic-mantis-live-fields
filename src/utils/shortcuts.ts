import type { KeyboardEvent as ReactKeyboardEvent } from "react";

// Ctrl+Enter or Cmd+Enter saves the field being edited. The global Ctrl+Enter
// of ImaticOther cannot do this for us: it submits the nearest <form> of the
// focused element, and the issue detail table on the view page has none, so
// the live-edit components handle the shortcut themselves.
//
// Both modifiers are accepted on every platform, like the Ctrl/Cmd+click that
// opens the editor and like ImaticOther's submit shortcut; the platform only
// picks the label shown in the tooltip.

function isMac(): boolean {
    const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
    const platform = nav.userAgentData?.platform || nav.platform || nav.userAgent || "";

    return /mac|iphone|ipad|ipod/i.test(platform);
}

export function isSaveShortcut(e: ReactKeyboardEvent | KeyboardEvent): boolean {
    // `repeat`: a held key must not fire one save per auto-repeat
    if (e.key !== "Enter" || e.repeat || e.shiftKey || e.altKey) return false;

    return e.ctrlKey || e.metaKey;
}

export function saveShortcutLabel(): string {
    return isMac() ? "⌘Enter" : "Ctrl+Enter";
}
