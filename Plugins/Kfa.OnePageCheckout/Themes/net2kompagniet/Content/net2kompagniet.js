/**
 * One page checkout, net2kompagniet skin.
 *
 * Brings back the 4.50 flow (theme custom.js #GetOrder/#GetOffer) on top of the plugin's main.js:
 * - the address/payment/confirm part stays hidden until "Bestil ordre" or "Indhent tilbud" is clicked
 * - "Bestil ordre" offers every payment method except the offer method, "Indhent tilbud" only the offer method
 * - the submit button takes the label of the button that was clicked
 * - the hidden shipping method is picked automatically
 * - below 768px the payment and confirm blocks open with "Gå til betaling"
 *
 * A method is selected by checking its radio and firing "change", so main.js saves it exactly as if
 * the customer had clicked it. main.js drops any save started while another request is in flight
 * (state.js withBusy), so selections only happen once the checkout is idle. The import below must
 * resolve to the same URL main.js uses (including ?v=), otherwise it would be a separate state instance.
 *
 * The chosen mode lives on #opc, which is never re-rendered, and is re-applied after every section swap.
 */
import { get, subscribe } from '../../../Content/js/checkout/state.js?v=2';

const root = document.getElementById('opc');
const form = document.getElementById('opc-form');

// radios already auto-selected once: if the server rejects one and re-renders it unchecked, it is
// not retried, so a failing save can never turn into an endless request loop
const autoSelected = new Set();

if (root && form) {
    init();
}

function init() {
    root.addEventListener('click', event => {
        const modeButton = event.target.closest('[data-n2k-mode]');

        if (modeButton) {
            event.preventDefault();
            selectMode(modeButton.dataset.n2kMode, modeButton.dataset.text);
            return;
        }

        if (event.target.closest('[data-n2k-billing-opener]')) {
            event.preventDefault();
            openBillingSlides();
        }
    });

    // swapped sections lose the payment card visibility and the submit label - restore them right away
    form.addEventListener('checkout:section-swapped', applyModeDisplay);

    // and once the request that swapped them is done, fix up any selection it left invalid
    subscribe(({ busy }) => {
        if (!busy) {
            setTimeout(reconcileSelections, 0);
        }
    });

    reconcileSelections();
}

function selectMode(mode, label) {
    if (root.dataset.n2kCurrentMode !== mode) {
        autoSelected.clear();
    }

    root.dataset.n2kCurrentMode = mode;
    root.dataset.n2kCurrentLabel = label || '';

    const slide = root.querySelector('[data-n2k-form-slide]');

    if (slide) {
        slide.hidden = false;
    }

    for (const button of root.querySelectorAll('[data-n2k-mode]')) {
        button.classList.toggle('is-active', button.dataset.n2kMode === mode);
    }

    applyModeDisplay();
    reconcileSelections();

    (root.querySelector('#divAddress') || slide)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/**
 * Show only the payment cards that belong to the chosen mode, and label the submit button.
 */
function applyModeDisplay() {
    const mode = root.dataset.n2kCurrentMode;

    if (!mode) {
        return;
    }

    const cards = [...root.querySelectorAll('[data-n2k-payment]')];

    for (const card of cards) {
        card.hidden = card.dataset.n2kPayment !== mode;
    }

    // no method for this mode (e.g. no order payment plugin installed): the selected method would be
    // one from the other mode, so say so and hide the confirm block rather than place the wrong kind
    root.classList.toggle('n2k-no-payment', cards.length > 0 && cards.every(card => card.hidden));

    const submit = root.querySelector('[data-n2k-submit]');

    if (submit && root.dataset.n2kCurrentLabel) {
        submit.textContent = root.dataset.n2kCurrentLabel;
    }
}

/**
 * Make sure a shipping method is selected (its section is hidden in this skin, so nobody can pick one
 * by hand) and that the selected payment method belongs to the chosen mode. Fires at most one save;
 * the next idle moment runs this again for whatever is left.
 */
function reconcileSelections() {
    if (get().busy) {
        return;
    }

    const shippingOptions = [...root.querySelectorAll('input[name="shippingoption"]')];

    if (shippingOptions.length && !shippingOptions.some(option => option.checked)) {
        check(shippingOptions[0]);
        return;
    }

    if (!root.dataset.n2kCurrentMode) {
        return;
    }

    const visibleRadios = [...root.querySelectorAll('[data-n2k-payment]:not([hidden]) input[name="paymentmethod"]')];

    if (visibleRadios.length && !visibleRadios.some(radio => radio.checked)) {
        check(visibleRadios[0]);
    }
}

function openBillingSlides() {
    for (const slide of root.querySelectorAll('[data-n2k-billing-slide]')) {
        slide.classList.add('is-open');
    }

    root.querySelector('#divPayment')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function check(radio) {
    const key = `${radio.name}=${radio.value}`;

    if (autoSelected.has(key)) {
        return;
    }

    autoSelected.add(key);
    radio.checked = true;
    radio.dispatchEvent(new Event('change', { bubbles: true }));
}
