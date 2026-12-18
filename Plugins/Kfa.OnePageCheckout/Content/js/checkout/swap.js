/**
 * Swaps server rendered section fragments into the page.
 *
 * This module is small but it is where hand rolled fragment swapping usually goes wrong. Replacing
 * innerHTML throws away the DOM that jquery-validate-unobtrusive and nopCommerce's countrySelect
 * plugin had bound to, and neither of them notices. The symptom is the nastiest kind: the page looks
 * right, and validation silently stops running. Every swap therefore has to re-parse and re-bind.
 */

const SECTION_ATTRIBUTE = 'data-checkout-section';

/**
 * Apply the sections returned by the server.
 *
 * @param {Array<{name: string, html: string}>} sections
 */
export function applySections(sections) {
    for (const section of sections || []) {
        const element = document.querySelector(`[${SECTION_ATTRIBUTE}="${section.name}"]`);

        // a section the current page does not render, for example shipping on a digital only cart
        if (!element) {
            continue;
        }

        element.innerHTML = section.html;

        rebind(element);

        element.dispatchEvent(new CustomEvent('checkout:section-swapped', {
            bubbles: true,
            detail: { name: section.name }
        }));
    }
}

/**
 * Re-attach the jQuery based behaviour that innerHTML just discarded.
 *
 * Guarded rather than assumed: if a future change drops one of these libraries the checkout should
 * degrade, not throw on every swap.
 *
 * @param {HTMLElement} element
 */
function rebind(element) {
    const jq = window.jQuery;

    if (!jq) {
        return;
    }

    // server rendered data-val-* attributes are inert until unobtrusive parses them again
    if (jq.validator && jq.validator.unobtrusive) {
        try {
            // a form already parsed once keeps a stale validator, so it has to be cleared first
            jq(element).find('form').addBack('form').each(function () {
                jq(this).removeData('validator').removeData('unobtrusiveValidation');
            });

            jq.validator.unobtrusive.parse(element);
        } catch (e) {
            console.warn('[opc] could not re-parse validation', e);
        }
    }

    // the country and state cascade is a jQuery plugin bound per element
    if (typeof jq.fn.countrySelect === 'function') {
        jq('[data-trigger="country-select"]', element).each(function () {
            jq(this).countrySelect();
        });
    }
}

/**
 * Show the errors that apply to a step as a whole - and, per runStep(), every field error too, so a
 * customer only ever reads one consolidated list rather than the same problem both inline and here.
 *
 * Always the same summary panel (in _ConfirmOrder.cshtml, above the confirm button), never a section
 * specific one: a step's general errors are not necessarily about the section that failed to save (a
 * VAT warning from the billing step, a captcha failure from confirm order). This still works even
 * though the panel lives inside the confirm-order section: this function always re-queries the DOM
 * after applySections() has already run, and confirm-order's own markup renders the same empty target
 * back in on any swap that does touch it - see _ConfirmOrder.cshtml's own comment above it.
 *
 * @param {string[]} errors
 */
export function showErrors(errors) {
    const target = document.querySelector('[data-opc-general-errors]');

    if (!target) {
        return;
    }

    target.innerHTML = '';

    const list = errors || [];

    if (list.length === 0) {
        return;
    }

    // one box for every error, not one box per error - each message is just a line inside it
    const container = document.createElement('div');
    container.className = 'opc-message-error';

    const ul = document.createElement('ul');
    ul.className = 'opc-message-error-list';

    for (const error of list) {
        const li = document.createElement('li');
        // textContent, not innerHTML: these strings can carry values the customer typed
        li.textContent = error;
        ul.appendChild(li);
    }

    container.appendChild(ul);
    target.appendChild(container);
}

/**
 * Mark the fields the server rejected. The messages themselves are not rendered here - they are
 * merged into the same general-errors panel every other step's errors go to (see main.js's
 * runStep()), so a customer only ever reads one summary rather than a message repeated both inline
 * and in that panel. The red border this leaves behind is what still points at *which* field it was.
 *
 * @param {Object<string, string[]>} fieldErrors
 */
export function markInvalidFields(fieldErrors) {
    for (const invalid of document.querySelectorAll('[aria-invalid="true"]')) {
        invalid.removeAttribute('aria-invalid');
    }

    for (const field of Object.keys(fieldErrors || {})) {
        const input = document.querySelector(`[name="${CSS.escape(field)}"]`);

        if (input) {
            input.setAttribute('aria-invalid', 'true');
        }
    }
}

/**
 * Show or hide a conditional checkout attribute's own label and control, matching core's own
 * checkoutAttributeChange handler: shown or hidden with CSS, never added to or removed from the DOM.
 * _CheckoutAttributes.cshtml always renders every attribute regardless of any other attribute's
 * value - see its own remarks for why - so this is what actually keeps an unmet condition's controls
 * out of the way, exactly the same as it is in the stock checkout.
 *
 * @param {number[]} enabledIds
 * @param {number[]} disabledIds
 */
export function toggleCheckoutAttributes(enabledIds, disabledIds) {
    for (const id of enabledIds || []) {
        show(document.getElementById(`checkout_attribute_label_${id}`));
        show(document.getElementById(`checkout_attribute_input_${id}`));
    }

    for (const id of disabledIds || []) {
        hide(document.getElementById(`checkout_attribute_label_${id}`));
        hide(document.getElementById(`checkout_attribute_input_${id}`));
    }
}

function show(element) {
    if (element) {
        element.hidden = false;
    }
}

function hide(element) {
    if (element) {
        element.hidden = true;
    }
}

/**
 * The header's cart quantity badge lives outside this plugin's own sections, so nothing in the
 * reload graph ever touches it - this is the one place that keeps it in sync after a cart change.
 * Every matching element is updated, not just the first: some themes render a separate desktop and
 * mobile badge that both carry the configured class. Wrapped in parentheses to match core's own
 * ShoppingCart.HeaderQuantity format ("({0})"), which is what this badge showed before any of this
 * plugin's JS ever touched it.
 *
 * @param {string} selector
 * @param {?number} quantity null when the response did not carry one (error envelopes), so the badge
 *                           keeps its value instead of dropping to "(0)"
 */
export function updateHeaderCartQuantity(selector, quantity) {
    if (!selector || quantity == null) {
        return;
    }

    for (const element of document.querySelectorAll(selector)) {
        element.textContent = `(${quantity})`;
    }
}

/**
 * The theme's mini cart (FlyoutShoppingCart view component) is just as far outside this plugin's
 * sections as the badge, and shows more than a count (subtotal, lines), so the server re-renders the
 * component and every match is replaced with it - what core's AjaxCart does with
 * updateflyoutcartsectionhtml.
 *
 * @param {string} selector
 * @param {?string} html
 */
export function updateMiniCart(selector, html) {
    if (!selector || !html) {
        return;
    }

    const template = document.createElement('template');
    template.innerHTML = html.trim();

    for (const element of document.querySelectorAll(selector)) {
        element.replaceWith(template.content.cloneNode(true));
    }
}
