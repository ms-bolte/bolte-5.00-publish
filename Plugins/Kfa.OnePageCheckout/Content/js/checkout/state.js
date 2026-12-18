/**
 * A very small observable store for the checkout.
 *
 * Deliberately tiny. The server owns the checkout state; this only tracks the handful of things the
 * client needs between round trips, such as whether a request is in flight so the confirm button can
 * be disabled. Anything that affects price or availability is read back from the server instead of
 * being mirrored here, because a mirrored copy is a copy that can go stale.
 */

const listeners = new Set();

const state = {
    busy: false,
    lastError: null
};

/**
 * Read the current state. Returned as a copy so callers cannot mutate it by accident.
 *
 * @returns {{busy: boolean, lastError: ?string}}
 */
export function get() {
    return { ...state };
}

/**
 * Merge a patch into the state and notify subscribers.
 *
 * @param {Object} patch
 */
export function set(patch) {
    Object.assign(state, patch);

    for (const listener of listeners) {
        try {
            listener(get());
        } catch (e) {
            // one bad subscriber must not stop the others, or the UI half updates
            console.error('[opc] state subscriber failed', e);
        }
    }
}

/**
 * Subscribe to state changes.
 *
 * @param {(state: {busy: boolean, lastError: ?string}) => void} listener
 * @returns {() => void} unsubscribe
 */
export function subscribe(listener) {
    listeners.add(listener);

    return () => listeners.delete(listener);
}

/**
 * Run work with the busy flag set, clearing it even if the work throws.
 *
 * @param {() => Promise<any>} work
 */
export async function withBusy(work) {
    if (state.busy) {
        return undefined;
    }

    set({ busy: true, lastError: null });

    try {
        return await work();
    } finally {
        set({ busy: false });
    }
}
