/**
 * A branded stand-in for window.confirm(), built on the native <dialog> element rather than a UI
 * library - the checkout has no other JS dependency, and <dialog> already gives focus trapping,
 * Escape-to-close and a backdrop for free.
 */

/**
 * Ask the customer to confirm a destructive action.
 *
 * @param {string} message
 * @returns {Promise<boolean>} true if they confirmed, false if they cancelled (Cancel, Escape, or a
 *   backdrop click)
 */
export function confirmDialog(message) {
    const dialog = document.getElementById('opc-confirm-dialog');

    // Older browsers without <dialog>.showModal(): fall back to the native confirm rather than a
    // silent no-op, so declining to delete something is never the only reachable outcome.
    if (!dialog || typeof dialog.showModal !== 'function') {
        return Promise.resolve(window.confirm(message));
    }

    const messageEl = dialog.querySelector('[data-opc-confirm-dialog-message]');

    if (messageEl) {
        messageEl.textContent = message;
    }

    return new Promise((resolve) => {
        // A native <dialog> does not close on a backdrop click by itself - only a click landing on
        // the dialog element's own padding (outside the <form>) is the backdrop, since a click
        // anywhere inside the form would otherwise bubble here too. Not { once: true }: an ordinary
        // click inside the form must not use up a listener meant for the one that lands on the
        // backdrop, so it is removed explicitly once the dialog actually closes instead.
        function onBackdropClick(event) {
            if (event.target === dialog) {
                dialog.close();
            }
        }

        dialog.addEventListener('click', onBackdropClick);
        dialog.addEventListener('close', () => {
            dialog.removeEventListener('click', onBackdropClick);
            resolve(dialog.returnValue === 'confirm');
        }, { once: true });

        // Escape and a backdrop click both close the dialog without going through either <button>'s
        // value, so without resetting this first a leftover 'confirm' from the last time this same
        // dialog was used would otherwise be read as this call's answer too.
        dialog.returnValue = '';
        dialog.showModal();
    });
}
