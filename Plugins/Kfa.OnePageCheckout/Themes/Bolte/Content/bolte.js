/*
 * One page checkout, Bolte skin: the behaviour of the old SevenSpikes Bolte checkout that the plugin's
 * own client (main.js) doesn't have. Classic script, no imports from main.js/state.js; it only reads
 * the DOM, the #opc-config data attributes and the checkout:* DOM events.
 *
 *  1. Mobile (< 769px): tapping a .section-title opens/closes that section (.is-open on the .section,
 *     which swap.js never replaces). After a save, sections that now hold an error are opened.
 *  2. Quantity +/- steps by a whole box (data-colli), never below one box, as the old Angular cart did.
 *  3. Documentation & Traceability: the panel toggle (client side, kept across refreshes) and the four
 *     addon checkboxes, saved per cart line to /BolteTheme/SaveLineFlag; the cart and totals are then
 *     refreshed so the fee lines and the 3.1 certificate total update.
 *  4. "Read terms" opens the site's topic popup instead of a new tab, as before.
 *  5. The hidden shipping method is saved automatically, so "Fragt" and the total get a price.
 *
 * The click/change listeners for 2 and 3 run in the capture phase on window and stop the event, so
 * neither main.js's form handlers nor the site theme's own jQuery addon handler (custom.js, written
 * for the old Angular page) also act on it.
 */
(function () {
    'use strict';

    var root = document.getElementById('opc');
    var configEl = document.getElementById('opc-config');

    if (!root || !configEl) {
        return;
    }

    var MOBILE = window.matchMedia('(max-width: 768px)');
    var saveLineFlagUrl = configEl.dataset.urlSaveLineFlag;
    var openDocumentation = {};

    function toggleClasses(icon, onClass, offClass, on) {
        if (!icon) {
            return;
        }

        icon.classList.toggle(onClass, on);
        icon.classList.toggle(offClass, !on);
    }

    /* ---------- 1. mobile accordion ---------- */

    root.addEventListener('click', function (event) {
        if (!MOBILE.matches) {
            return;
        }

        var title = event.target.closest('.section-title');
        var section = title && title.closest('.section');

        if (section && root.contains(section)) {
            section.classList.toggle('is-open');
        }
    });

    document.addEventListener('checkout:after-save', function () {
        if (!MOBILE.matches) {
            return;
        }

        var first = null;

        root.querySelectorAll('.section').forEach(function (section) {
            if (section.hidden || !section.querySelector('[aria-invalid="true"], .input-validation-error, .field-validation-error, .message-error')) {
                return;
            }

            section.classList.add('is-open');
            first = first || section;
        });

        if (first && first.querySelector('[aria-invalid="true"]')) {
            first.scrollIntoView({ block: 'start' });
        }
    });

    /* ---------- 2. quantity by whole boxes ---------- */

    function refreshLine(itemId) {
        // re-posting the line's current quantity makes the plugin re-render the cart and the totals
        var field = root.querySelector('[data-opc-quantity-value="' + itemId + '"], [data-opc-quantity-select="' + itemId + '"]');

        if (field) {
            field.dispatchEvent(new Event('change', { bubbles: true }));
        }
    }

    window.addEventListener('click', function (event) {
        var button = event.target.closest && event.target.closest('[data-opc-increase-quantity][data-colli], [data-opc-decrease-quantity][data-colli]');

        if (!button || !root.contains(button)) {
            return;
        }

        event.preventDefault();
        event.stopImmediatePropagation();

        if (button.disabled) {
            return;
        }

        var increase = button.hasAttribute('data-opc-increase-quantity');
        var itemId = increase ? button.dataset.opcIncreaseQuantity : button.dataset.opcDecreaseQuantity;
        var colli = parseInt(button.dataset.colli, 10) || 1;
        var input = root.querySelector('[data-opc-quantity-value="' + itemId + '"]');

        if (!input) {
            return;
        }

        var quantity = (parseInt(input.value, 10) || colli) + (increase ? colli : -colli);

        if (quantity < colli) {
            return;
        }

        input.value = quantity;
        input.dispatchEvent(new Event('change', { bubbles: true }));
    }, true);

    /* ---------- 3. documentation & traceability ---------- */

    function showDocumentation(toggle, open) {
        var label = toggle.closest('.certificate-option');
        var addons = label && label.nextElementSibling;

        toggle.checked = open;

        if (addons && addons.classList.contains('certificate-addons')) {
            addons.hidden = !open;
        }

        toggleClasses(label && label.querySelector('.certificate-icon'), 'bi-folder-check', 'bi-folder', open);
        toggleClasses(label && label.querySelector('.certificate-arrow'), 'bi-chevron-up', 'bi-chevron-down', open);
    }

    window.addEventListener('change', function (event) {
        var target = event.target;

        if (!(target instanceof HTMLInputElement) || !root.contains(target)) {
            return;
        }

        if (target.hasAttribute('data-documentation-toggle')) {
            event.stopImmediatePropagation();
            openDocumentation[target.dataset.documentationToggle] = target.checked;
            showDocumentation(target, target.checked);
            return;
        }

        if (!target.hasAttribute('data-flag')) {
            return;
        }

        event.stopImmediatePropagation();

        var itemId = target.dataset.sciId;
        var check = target.closest('.addon-option');

        toggleClasses(check && check.querySelector('.addon-check i'), 'bi-check-square-fill', 'bi-square', target.checked);
        openDocumentation[itemId] = true;

        var body = new URLSearchParams();
        body.append('shoppingCartItemId', itemId);
        body.append('flag', target.dataset.flag);
        body.append('requested', target.checked ? 'true' : 'false');

        fetch(saveLineFlagUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
            body: body,
            credentials: 'same-origin'
        })
            .then(function (response) { return response.ok ? response.json() : null; })
            .then(function (result) {
                if (result && result.success) {
                    refreshLine(itemId);
                } else {
                    // not saved: put the box back the way the server has it
                    target.checked = !target.checked;
                    toggleClasses(check && check.querySelector('.addon-check i'), 'bi-check-square-fill', 'bi-square', target.checked);
                }
            })
            .catch(function () {
                target.checked = !target.checked;
                toggleClasses(check && check.querySelector('.addon-check i'), 'bi-check-square-fill', 'bi-square', target.checked);
            });
    }, true);

    // a cart refresh re-renders the panels from the server; keep the ones the customer had open
    document.addEventListener('checkout:section-swapped', function (event) {
        if (!event.detail || event.detail.name !== 'order-summary') {
            return;
        }

        root.querySelectorAll('[data-documentation-toggle]').forEach(function (toggle) {
            var id = toggle.dataset.documentationToggle;

            if (Object.prototype.hasOwnProperty.call(openDocumentation, id)) {
                showDocumentation(toggle, openDocumentation[id] || toggle.checked);
            }
        });
    });

    /* ---------- 5. hidden shipping method ---------- */

    // The shipping method panel is hidden (site theme CSS, as in the old quote flow), so nobody can pick
    // one, and the plugin only saves a method by itself when there are several options or
    // BypassShippingMethodSelectionIfOnlyOne is on. Without a saved method there is no shipping price
    // ("Fragt") and no order total. Like the old checkout, save the checked (or first) option whenever
    // the totals report it missing (_OrderTotals.cshtml: data-shipping-missing). main.js posts it.
    var lastShippingAttempt = null;

    function ensureShippingMethod() {
        if (root.querySelector('[data-checkout-section].is-loading')) {
            return; // a request is in flight; the next after-save runs this again
        }

        if (!root.querySelector('[data-shipping-missing="true"]')) {
            lastShippingAttempt = null;
            return;
        }

        var options = Array.prototype.slice.call(root.querySelectorAll('.shipping-method-panel input[name="shippingoption"]'));

        if (!options.length) {
            return; // no options yet, e.g. no address entered
        }

        var option = options.filter(function (o) { return o.checked; })[0] || options[0];
        var attempt = options.map(function (o) { return o.value; }).join('|') + '>' + option.value;

        // the same option for the same option list was already tried: don't loop on it
        if (attempt === lastShippingAttempt) {
            return;
        }

        lastShippingAttempt = attempt;
        option.checked = true;
        option.dispatchEvent(new Event('change', { bubbles: true }));
    }

    document.addEventListener('checkout:after-save', function () {
        setTimeout(ensureShippingMethod, 0);
    });

    // main.js is a module script and binds its handlers after this classic script has run
    window.addEventListener('load', function () {
        setTimeout(ensureShippingMethod, 0);
    });

    /* ---------- 4. terms popup ---------- */

    root.addEventListener('click', function (event) {
        var link = event.target.closest('#read-terms');

        if (!link || typeof window.displayPopupContentFromUrl !== 'function') {
            return;
        }

        event.preventDefault();
        window.displayPopupContentFromUrl(link.getAttribute('href'), link.textContent.trim());
    });
})();
