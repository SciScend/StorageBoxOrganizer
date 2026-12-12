import { useEffect } from 'react';

/**
 * A LIFO stack of "back" handlers (open overlays). The native hardware-back
 * button (wired in ./index.js) and the browser's Back button (the popstate
 * listener below) run the topmost handler first, so pressing Back closes the
 * frontmost modal/sheet before navigating or exiting the app.
 */
const stack = [];

export function pushBackHandler(handler) {
    // Each entry remembers the history entry it was opened on, so the browser
    // Back button can be put back there (see the popstate listener below).
    const entry = { handler, state: window.history.state, url: window.location.href };
    stack.push(entry);
    return () => {
        const i = stack.lastIndexOf(entry);
        if (i !== -1) stack.splice(i, 1);
    };
}

/** Run the topmost back handler. Returns true if one handled the event. */
export function runTopBackHandler() {
    const entry = stack[stack.length - 1];
    if (entry) {
        entry.handler();
        return true;
    }
    return false;
}

// Browser Back (and the mouse / swipe gesture) while an overlay is open: close
// the overlay instead of navigating. The browser has already moved to the
// previous entry by the time popstate fires, so put the page back on the entry
// the overlay was opened on - a pushState of the same state and URL, which
// leaves the history exactly as long as it was - and keep App's own popstate
// routing from seeing the event. Registered at module load, before App adds
// its listener, so stopImmediatePropagation reaches it. On Android the hardware
// button runs the handler before any history move, so this rarely fires there.
window.addEventListener('popstate', (event) => {
    const entry = stack[stack.length - 1];
    if (!entry) return;
    event.stopImmediatePropagation();
    window.history.pushState(entry.state, '', entry.url);
    entry.handler();
});

/**
 * Register `onBack` as the active back handler while `active` is true. Used by
 * overlays so the Android back button (and our logic) can dismiss them.
 */
export function useBackHandler(active, onBack) {
    useEffect(() => {
        if (!active) return undefined;
        return pushBackHandler(onBack);
    }, [active, onBack]);
}
