/**
 * Checkout entry point.
 *
 * Wires the page up and then gets out of the way. The client never decides which sections to refresh:
 * it posts what changed, and the server answers with the sections that change invalidated (see
 * CheckoutReloadGraph.cs). That is the whole point of the design, and it is why this file is short.
 *
 * Extension points, for per store customisation that used to mean patching a minified file:
 *   checkout:section-swapped  fired on a section element after its HTML has been replaced
 *   checkout:before-save      fired on document before a request goes out, cancellable
 *   checkout:after-save       fired on document once the response has been applied
 *
 * See docs/EXTENDING.md for worked examples.
 */

/**
 * These relative imports carry a manual ?v= version, bumped whenever the imported file's own content
 * changes. This file's own <script src="main.js?v=..."> tag is cache-busted automatically (NopScriptTagHelper
 * hashes its content), but nothing does that for a bare relative import - the browser resolves and
 * fetches it as a plain URL, and the site serves static files with a one-year Cache-Control. Without a
 * version bump here, a customer with an already-cached copy of one of these files never sees an update
 * to it, however many times the server-side file changes - and since a missing named export is a fatal
 * module error, that silently breaks this entire file, not just whatever changed.
 */
import { getJson, post, serialise } from './api.js?v=4';
import { applySections, showErrors, markInvalidFields, toggleCheckoutAttributes, updateHeaderCartQuantity, updateMiniCart } from './swap.js?v=6';
import { get, set, subscribe, withBusy } from './state.js?v=2';
import { confirmDialog } from './dialog.js?v=1';

const config = readConfig();

if (config) {
    init();
}

/**
 * Read the endpoint URLs and messages the view handed over as data attributes.
 * Using attributes rather than an inline script keeps JSON escaping and globals out of the page.
 */
function readConfig() {
    const element = document.getElementById('opc-config');

    if (!element) {
        return null;
    }

    return {
        urls: {
            saveBilling: element.dataset.urlSaveBilling,
            saveShipToSameAddress: element.dataset.urlSaveShipToSameAddress,
            saveShipping: element.dataset.urlSaveShipping,
            getAddress: element.dataset.urlGetAddress,
            saveEditBilling: element.dataset.urlSaveEditBilling,
            saveEditShipping: element.dataset.urlSaveEditShipping,
            deleteBilling: element.dataset.urlDeleteBilling,
            deleteShipping: element.dataset.urlDeleteShipping,
            saveShippingMethod: element.dataset.urlSaveShippingMethod,
            savePaymentMethod: element.dataset.urlSavePaymentMethod,
            savePaymentInfo: element.dataset.urlSavePaymentInfo,
            applyDiscount: element.dataset.urlApplyDiscount,
            removeDiscount: element.dataset.urlRemoveDiscount,
            applyGiftCard: element.dataset.urlApplyGiftCard,
            removeGiftCard: element.dataset.urlRemoveGiftCard,
            saveAttributes: element.dataset.urlSaveAttributes,
            removeCartItem: element.dataset.urlRemoveCartItem,
            updateCartItemQuantity: element.dataset.urlUpdateCartItemQuantity,
            confirm: element.dataset.urlConfirm
        },
        headerCartSelector: element.dataset.headerCartSelector,
        miniCartSelector: element.dataset.miniCartSelector,
        messages: {
            invalidForm: element.dataset.msgInvalidForm,
            termsNotChecked: element.dataset.msgTermsNotChecked,
            confirmDeleteAddress: element.dataset.msgConfirmDeleteAddress,
            confirmDeleteCartItem: element.dataset.msgConfirmDeleteCartItem,
            unexpectedError: element.dataset.msgUnexpectedError
        }
    };
}

function init() {
    const form = document.getElementById('opc-form');

    if (!form) {
        return;
    }

    reflectBusyState();

    // delegated, so handlers survive the fragment swaps that replace these elements
    form.addEventListener('change', onChange);
    form.addEventListener('click', onClick);
    form.addEventListener('submit', onSubmit);

    // focusout bubbles (blur does not), which is what makes one delegated listener possible here.
    // Leaving an address field saves it (debounced, see debounceAddressSave), but only when the form
    // actually differs from the last saved/rendered values - see onFocusIn.
    form.addEventListener('focusout', onFocusOut);
    form.addEventListener('focusin', onFocusIn);

    // a re-rendered address section holds whatever the server just rendered, not what was last
    // snapshotted - forget the baseline so the next focusin re-captures it from the new fields
    form.addEventListener('checkout:section-swapped', event => {
        const kind = event.target.dataset.checkoutSection;

        if (kind in ADDRESS_KINDS) {
            resetAddressBaseline(kind);
        }
    });
}

/**
 * Keep the confirm button, and every section, in step with whether a request is in flight.
 *
 * Every section gets the loading state, not just whichever one the customer interacted with: the
 * client deliberately never knows in advance which sections a given change will invalidate - that
 * mapping lives solely in CheckoutReloadGraph.cs, on purpose, so there is exactly one place that knows
 * how the checkout hangs together. Duplicating it here just to dim a narrower set of sections would
 * mean keeping two copies in sync, which is the exact problem the reload graph exists to avoid.
 *
 * The one exception is the billing and shipping address forms (NO_LOADING_SECTIONS): they save while
 * the customer is still filling them in, so dimming and locking them mid-typing gets in the way. An
 * address save never re-renders its own form (only a delete does), so leaving it usable is safe.
 */
const NO_LOADING_SECTIONS = new Set(['billing', 'shipping']);

function reflectBusyState() {
    subscribe(({ busy }) => {
        for (const button of document.querySelectorAll(
            '[data-opc-confirm], [data-opc-delete-cart-item], [data-opc-increase-quantity], [data-opc-decrease-quantity]'
        )) {
            // A "-" button the server already rendered disabled (quantity down to 1) must stay
            // disabled once busy goes back to false too, not just while busy is true - otherwise this
            // blanket toggle would re-enable it and let the stepper go below the minimum.
            button.disabled = busy || isAtMinimumQuantity(button);
            button.classList.toggle('is-busy', busy);
        }

        for (const section of document.querySelectorAll('[data-checkout-section]')) {
            if (!NO_LOADING_SECTIONS.has(section.dataset.checkoutSection)) {
                section.classList.toggle('is-loading', busy);
            }
        }
    });
}

function isAtMinimumQuantity(button) {
    const itemId = button.dataset.opcDecreaseQuantity;

    if (!itemId) {
        return false;
    }

    const valueEl = document.querySelector(`[data-opc-quantity-value="${itemId}"]`);

    return !!valueEl && parseInt(valueEl.value, 10) <= 1;
}

/**
 * The two address sections differ only in these particulars. Kept in one place so editAddress,
 * deleteAddress and the dropdown handling below are not duplicated per section.
 */
const ADDRESS_KINDS = {
    billing: {
        selectId: 'billing_address_id',
        formId: 'billing-new-address-form',
        prefix: 'BillingNewAddress',
        editButtonId: 'edit-billing-address-button',
        deleteButtonId: 'delete-billing-address-button',
        newAddressValue: '0', // matches _Billing.cshtml's <option value="0">
        saveUrl: () => config.urls.saveBilling,
        saveEditUrl: () => config.urls.saveEditBilling,
        deleteUrl: () => config.urls.deleteBilling
    },
    shipping: {
        selectId: 'shipping_address_id',
        formId: 'shipping-new-address-form',
        prefix: 'ShippingNewAddress',
        editButtonId: 'edit-shipping-address-button',
        deleteButtonId: 'delete-shipping-address-button',
        newAddressValue: '', // matches _Shipping.cshtml's <option value="">
        saveUrl: () => config.urls.saveShipping,
        saveEditUrl: () => config.urls.saveEditShipping,
        deleteUrl: () => config.urls.deleteShipping
    }
};

function onChange(event) {
    const target = event.target;

    if (target.name === 'shippingoption') {
        send(config.urls.saveShippingMethod, { shippingoption: target.value });
        return;
    }

    if (target.name === 'paymentmethod' || target.id === 'UseRewardPoints') {
        savePaymentMethod();
        return;
    }

    if (target.id === ADDRESS_KINDS.billing.selectId) {
        onAddressSelectionChanged('billing');
        return;
    }

    if (target.id === ADDRESS_KINDS.shipping.selectId) {
        onAddressSelectionChanged('shipping');
        return;
    }

    if (target.matches('[data-opc-ship-to-same]')) {
        toggleShippingSection(target.checked);

        if (!target.checked) {
            detachShippingFromBilling();
        }

        send(config.urls.saveShipToSameAddress, { shipToSameAddress: target.checked });
        return;
    }

    if (target.matches('[data-opc-quantity-select]')) {
        send(config.urls.updateCartItemQuantity, {
            shoppingCartItemId: target.dataset.opcQuantitySelect,
            quantity: target.value
        });
        return;
    }

    if (target.matches('[data-opc-quantity-value]')) {
        const shoppingCartItemId = target.dataset.opcQuantityValue;
        let quantity = parseInt(target.value, 10);

        if (!Number.isInteger(quantity) || quantity < 1) {
            quantity = 1;
        }

        target.value = quantity;
        send(config.urls.updateCartItemQuantity, { shoppingCartItemId, quantity });
        return;
    }

    if (target.matches('[data-opc-checkout-attributes] [name]')) {
        send(config.urls.saveAttributes, checkoutAttributesPayload(target.closest('[data-opc-checkout-attributes]')));
    }
}

/**
 * Only the checkout attribute controls, not the whole #opc-form. Any other field anywhere in the
 * form that happens to share a checkout_attribute_{id} name would otherwise be posted too, and the
 * server would join both values with a comma ("new,old") into a text attribute.
 *
 * @param {HTMLElement} container the [data-opc-checkout-attributes] element
 * @returns {FormData}
 */
function checkoutAttributesPayload(container) {
    const data = new FormData();

    for (const field of container.querySelectorAll('input[name], select[name], textarea[name]')) {
        if (field.disabled) {
            continue;
        }

        if ((field.type === 'checkbox' || field.type === 'radio') && !field.checked) {
            continue;
        }

        data.append(field.name, field.value);
    }

    return data;
}

/**
 * Picking a different option from the dropdown always leaves edit mode, whatever was being edited:
 * the fields the customer sees no longer belong to whichever address id the form was tracking.
 */
function onAddressSelectionChanged(kind) {
    const info = ADDRESS_KINDS[kind];

    stopEditingAddress(kind);
    resetAddressBaseline(kind);
    reflectAddressButtons(kind, document.getElementById(info.selectId).value);

    if (kind === 'billing') {
        saveBilling();
    } else {
        saveShipping();
    }
}

/**
 * Show Edit/Delete only when the dropdown is pointed at a real saved address, not "new address".
 */
function reflectAddressButtons(kind, selectedValue) {
    const info = ADDRESS_KINDS[kind];
    const isExisting = selectedValue !== info.newAddressValue && selectedValue !== '';
    const editButton = document.getElementById(info.editButtonId);
    const deleteButton = document.getElementById(info.deleteButtonId);

    if (editButton) {
        editButton.hidden = !isExisting;
    }

    if (deleteButton) {
        deleteButton.hidden = !isExisting;
    }
}

/**
 * Save the billing or shipping address when the customer leaves a field inside its "new address"
 * form. Whichever field it is: totals and offered shipping/payment methods can depend on any of them,
 * not just the postal code, so there is no smaller set of fields worth special-casing.
 *
 * While a saved address is being edited, this routes through the edit endpoint instead of the
 * ordinary save - see startEditingAddress. Saving a *new* address always uses the ordinary endpoint,
 * because the dropdown value there means something different (which existing address to select, not
 * which one to overwrite), and the two must never be confused.
 */
function onFocusOut(event) {
    const kind = addressKindOf(event.target);

    if (kind) {
        debounceAddressSave(kind);
    }
}

/**
 * Remember what an address form held when the customer first stepped into it, so a focusout that
 * changed nothing - clicking into a field and straight back out - doesn't send a save (and dim the
 * rest of the page) for no reason. Only captured once per form until it is reset: tabbing from one
 * field to the next must keep comparing against the original, not against the half-typed form.
 */
function onFocusIn(event) {
    const kind = addressKindOf(event.target);

    if (kind && !(kind in addressBaselines)) {
        addressBaselines[kind] = addressSnapshot(kind);
    }
}

function addressKindOf(element) {
    for (const [kind, info] of Object.entries(ADDRESS_KINDS)) {
        if (element.closest(`#${info.formId}`)) {
            return kind;
        }
    }

    return null;
}

/**
 * The address form's current values as one comparable string. The anti-forgery token is skipped -
 * it is not an address field and must never make two otherwise identical snapshots differ.
 */
function addressSnapshot(kind) {
    const form = document.getElementById(ADDRESS_KINDS[kind].formId);

    if (!form) {
        return '';
    }

    const parts = [];

    for (const field of form.querySelectorAll('input[name], select[name], textarea[name]')) {
        if (field.name === '__RequestVerificationToken') {
            continue;
        }

        const value = field.type === 'checkbox' || field.type === 'radio' ? field.checked : field.value;
        parts.push(`${field.name}=${value}`);
    }

    return parts.join('&');
}

/**
 * Last known saved/rendered snapshot per address kind - see onFocusIn. Reset whenever the form's
 * contents are replaced by something other than the customer typing (dropdown change, Edit, delete,
 * a section swap), so the next focusin re-captures from what is actually on screen.
 */
const addressBaselines = {};

function resetAddressBaseline(kind) {
    delete addressBaselines[kind];
}

/**
 * Address fields save on every focusout (see onFocusOut's own comment), but filling one out means
 * blurring several fields in a row - tabbing through them, or a browser autofill that touches many at
 * once. Without this debounce, each blur fired its own immediate send(), and withBusy() drops any of
 * those that land while an earlier one for the same request is still in flight (state.js's "if
 * (state.busy) return undefined") rather than queuing it - so only the single field that happened to
 * win the race got saved, and the request carrying the rest of what was just typed was silently thrown
 * away, including on its own re-rendered response. This waits for the fields to stop changing before
 * saving once, with whatever the form holds at that point.
 */
const ADDRESS_SAVE_DEBOUNCE_MS = 400;
const addressSaveTimers = {};

function debounceAddressSave(kind) {
    clearTimeout(addressSaveTimers[kind]);

    addressSaveTimers[kind] = setTimeout(() => {
        const current = addressSnapshot(kind);

        if (current === addressBaselines[kind]) {
            return; // nothing changed since the last save, so nothing to send
        }

        if (get().busy) {
            // withBusy() would drop this save outright while another request is in flight, and the
            // baseline check above would then never let it be retried - wait for that one instead
            debounceAddressSave(kind);
            return;
        }

        addressBaselines[kind] = current;

        const editingId = effectiveEditingAddressId(kind);

        if (editingId) {
            saveEditedAddress(kind, editingId);
        } else if (kind === 'billing') {
            saveBilling();
        } else {
            saveShipping();
        }
    }, ADDRESS_SAVE_DEBOUNCE_MS);
}

/**
 * The id to save changes against: the explicit "Edit" click if one happened, otherwise whichever
 * existing address the dropdown currently has selected - so blurring an edited field on an address
 * that was never explicitly put into "edit" mode still updates that address in place instead of being
 * silently discarded by the plain save path, which only ever re-confirms the selected id and never
 * applies field changes (see SaveBillingAddressAsync's remarks). Returns null for a genuinely new
 * address (or a guest with no saved addresses at all), where the ordinary save path is correct as-is.
 */
function effectiveEditingAddressId(kind) {
    const info = ADDRESS_KINDS[kind];
    const explicit = document.getElementById(info.formId).dataset.opcEditingAddressId;
    const select = document.getElementById(info.selectId);
    const selectedValue = select ? select.value : '';
    const id = explicit || (selectedValue && selectedValue !== info.newAddressValue ? selectedValue : null);

    // while "ship to same address" was on, shipping points at the billing address record itself -
    // editing that in place from the delivery form would silently rewrite the billing address too,
    // so a delivery address that is still the billing one always saves as a new address instead
    if (kind === 'shipping' && id && id === billingAddressId()) {
        return null;
    }

    return id;
}

function billingAddressId() {
    const select = document.getElementById(ADDRESS_KINDS.billing.selectId);

    return select && select.value !== ADDRESS_KINDS.billing.newAddressValue ? select.value : '';
}

/**
 * Unticking "ship to same address" reveals a delivery form that is still bound to the billing
 * address record (see effectiveEditingAddressId). Switch it to "new address" so the first change the
 * customer makes creates a separate delivery address, keeping the billing values as a starting point.
 */
function detachShippingFromBilling() {
    const info = ADDRESS_KINDS.shipping;
    const select = document.getElementById(info.selectId);
    const form = document.getElementById(info.formId);
    const billingId = billingAddressId();

    if (!billingId) {
        return;
    }

    const boundToBilling = (select && select.value === billingId)
        || (form && form.dataset.opcEditingAddressId === billingId);

    if (!boundToBilling) {
        return;
    }

    if (select) {
        select.value = info.newAddressValue;
    }

    stopEditingAddress('shipping');
    reflectAddressButtons('shipping', info.newAddressValue);
    resetAddressBaseline('shipping');
}

function saveBilling() {
    send(config.urls.saveBilling, addressPayload('billing'));
}

/**
 * The whole #opc-form, but with the custom address attribute fields taken only from the address form
 * being saved. Core renders those as address_attribute_{id} without a BillingNewAddress/ShippingNewAddress
 * prefix, so the billing and shipping forms post the same names - and core's ParseCustomAttributesAsync
 * reads form[name].ToString(), which joins both values with a comma ("new billing text,old shipping text").
 *
 * @param {'billing'|'shipping'} kind
 * @returns {FormData}
 */
function addressPayload(kind) {
    const formData = serialise(document.getElementById('opc-form'));
    const addressForm = document.getElementById(ADDRESS_KINDS[kind].formId);

    for (const name of new Set([...formData.keys()].filter(key => key.startsWith('address_attribute_')))) {
        formData.delete(name);
    }

    if (addressForm) {
        for (const [name, value] of new FormData(asForm(addressForm))) {
            if (name.startsWith('address_attribute_')) {
                formData.append(name, value);
            }
        }
    }

    return formData;
}

/**
 * FormData only accepts a <form>; the address "forms" are plain containers inside #opc-form, so collect
 * their own successful controls into a detached form-like FormData source.
 */
function asForm(container) {
    if (container instanceof HTMLFormElement) {
        return container;
    }

    const form = document.createElement('form');

    for (const field of container.querySelectorAll('input[name], select[name], textarea[name]')) {
        if (field.disabled || ((field.type === 'checkbox' || field.type === 'radio') && !field.checked)) {
            continue;
        }

        if (field.tagName === 'SELECT' && field.multiple) {
            for (const option of field.selectedOptions) {
                appendHidden(form, field.name, option.value);
            }
        } else {
            appendHidden(form, field.name, field.value);
        }
    }

    return form;
}

function appendHidden(form, name, value) {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = name;
    input.value = value;
    form.appendChild(input);
}

/**
 * Ship-to-same-address hides the shipping address section immediately, client side - the section is
 * not in CheckoutReloadGraph's invalidation list for a billing save, so nothing would otherwise touch
 * it. saveBilling() still runs afterwards to persist the choice (CheckoutOrchestrator copies the
 * billing address across server side), but showing/hiding the form is a pure UI concern that doesn't
 * need to wait on that round trip.
 */
function toggleShippingSection(hideIt) {
    const section = document.querySelector('[data-checkout-section="shipping"]');

    if (section) {
        section.hidden = hideIt;
    }
}

/**
 * The reward points toggle is a second field on the same step as choosing a payment method, so
 * whichever one just changed, both are sent together - the server needs the currently selected method
 * to know what "payment is required" even means once points are applied.
 */
function savePaymentMethod() {
    const form = document.getElementById('opc-form');
    const selected = form.querySelector('[name="paymentmethod"]:checked');
    const useRewardPoints = form.querySelector('#UseRewardPoints');

    send(config.urls.savePaymentMethod, {
        paymentmethod: selected ? selected.value : '',
        useRewardPoints: useRewardPoints && useRewardPoints.checked ? 'true' : 'false'
    });
}

function saveShipping() {
    send(config.urls.saveShipping, addressPayload('shipping'));
}

function onClick(event) {
    const target = event.target.closest(
        '[data-opc-apply-discount], [data-opc-remove-discount], [data-opc-apply-gift-card], ' +
        '[data-opc-edit-address], [data-opc-delete-address], [data-opc-delete-cart-item], ' +
        '[data-opc-increase-quantity], [data-opc-decrease-quantity], [data-opc-confirm]'
    );

    if (!target) {
        return;
    }

    event.preventDefault();

    if (target.matches('[data-opc-apply-discount]')) {
        const input = document.getElementById('discountcouponcode');
        send(config.urls.applyDiscount, { discountcouponcode: input ? input.value : '' });
        return;
    }

    if (target.matches('[data-opc-remove-discount]')) {
        send(config.urls.removeDiscount, { discountId: target.dataset.opcRemoveDiscount });
        return;
    }

    if (target.matches('[data-opc-apply-gift-card]')) {
        const input = document.getElementById('giftcardcouponcode');
        send(config.urls.applyGiftCard, { giftcardcouponcode: input ? input.value : '' });
        return;
    }

    if (target.matches('[data-opc-edit-address]')) {
        startEditingAddress(target.id === ADDRESS_KINDS.billing.editButtonId ? 'billing' : 'shipping');
        return;
    }

    if (target.matches('[data-opc-delete-address]')) {
        deleteAddress(target.id === ADDRESS_KINDS.billing.deleteButtonId ? 'billing' : 'shipping');
        return;
    }

    if (target.matches('[data-opc-delete-cart-item]')) {
        deleteCartItem(target.dataset.opcDeleteCartItem);
        return;
    }

    if (target.matches('[data-opc-increase-quantity]')) {
        changeCartItemQuantity(target.dataset.opcIncreaseQuantity, 1);
        return;
    }

    if (target.matches('[data-opc-decrease-quantity]')) {
        changeCartItemQuantity(target.dataset.opcDecreaseQuantity, -1);
        return;
    }

    if (target.matches('[data-opc-confirm]')) {
        confirmOrder();
    }
}

/**
 * Remove one cart line after confirmation. The server rechecks both ownership and removal eligibility;
 * the data attribute is only an identifier for the row the customer clicked.
 */
async function deleteCartItem(shoppingCartItemId) {
    if (!shoppingCartItemId || !(await confirmDialog(config.messages.confirmDeleteCartItem))) {
        return;
    }

    send(config.urls.removeCartItem, { shoppingCartItemId });
}

/**
 * Step one cart line's quantity up or down by one and persist it immediately. No implicit delete:
 * the "-" button is disabled server side (and again client side, see reflectBusyState) once quantity
 * is 1, so reaching zero here is not a state this function has to handle - removing a line always
 * goes through the explicit delete button instead. Typing a quantity directly into the field goes
 * through the onChange handler above instead of this function.
 */
function changeCartItemQuantity(shoppingCartItemId, delta) {
    const valueEl = document.querySelector(`[data-opc-quantity-value="${shoppingCartItemId}"]`);

    if (!shoppingCartItemId || !valueEl) {
        return;
    }

    const quantity = parseInt(valueEl.value, 10) + delta;

    if (quantity < 1) {
        return;
    }

    send(config.urls.updateCartItemQuantity, { shoppingCartItemId, quantity });
}

/**
 * Fetch the selected address and populate the (already visible) new-address fields with it, so
 * editing looks like "the form now holds this address's values" rather than opening anything new.
 */
async function startEditingAddress(kind) {
    const info = ADDRESS_KINDS[kind];
    const select = document.getElementById(info.selectId);
    const form = document.getElementById(info.formId);
    const addressId = select ? select.value : '';

    if (!addressId || addressId === info.newAddressValue) {
        return;
    }

    const address = await getJson(config.urls.getAddress, { addressId });

    if (!address) {
        return;
    }

    populateAddressForm(info.prefix, address);
    form.dataset.opcEditingAddressId = addressId;

    // the fields now hold the saved address, which is the new "unchanged" state to compare against
    addressBaselines[kind] = addressSnapshot(kind);
}

function stopEditingAddress(kind) {
    delete document.getElementById(ADDRESS_KINDS[kind].formId).dataset.opcEditingAddressId;
}

/**
 * Set each field the address JSON and the rendered form agree on. Every rendered field id is
 * `${prefix}_${PropertyName}`, generated from the same C# property names the JSON keys are, so no
 * separate mapping table is needed - see GetAddressForEdit's remarks on why the JSON has to stay
 * PascalCase for this to line up.
 *
 * Two things are deliberately not handled: CustomAddressAttributes (an array, not a field to set, and
 * a store using them is rare enough that this is noted as a known gap rather than built for) and the
 * state dropdown when the country changes - core's own countryselect.js only knows how to apply a
 * pending state id via a global `Billing.selectedStateId` it reads back after its own AJAX call
 * finishes, so that same hook is reused here rather than duplicated. When the country did not change,
 * the state's own options are already right and setting the value directly is enough.
 */
function populateAddressForm(prefix, address) {
    const countryField = document.getElementById(`${prefix}_CountryId`);
    const countryChanged = countryField && String(address.CountryId ?? '') !== countryField.value;

    for (const [key, value] of Object.entries(address)) {
        if (value === null || typeof value === 'object') {
            continue; // arrays/objects: CustomAddressAttributes among them, see remarks above
        }

        if (key === 'StateProvinceId' && countryChanged) {
            continue; // applied once the country's own state reload finishes, below
        }

        const field = document.getElementById(`${prefix}_${key}`);

        if (field) {
            field.value = value;
        }
    }

    if (countryChanged) {
        window.Billing = window.Billing || {};
        window.Billing.selectedStateId = address.StateProvinceId ?? 0;
        countryField.dispatchEvent(new Event('change'));
    }
}

async function saveEditedAddress(kind, addressId) {
    const info = ADDRESS_KINDS[kind];
    const formData = addressPayload(kind);

    formData.set('addressId', addressId);

    await send(info.saveEditUrl(), formData);

    // send() -> applySections() just replaced the whole section, including this form element, with a
    // freshly server-rendered one that has no idea editing was in progress - re-apply the flag to the
    // new element, or leaving a second field would silently fall through to the ordinary save path
    // instead (which re-links the address by id and ignores whatever was just typed)
    const form = document.getElementById(info.formId);

    if (form) {
        form.dataset.opcEditingAddressId = addressId;
    }
}

async function deleteAddress(kind) {
    const info = ADDRESS_KINDS[kind];
    const select = document.getElementById(info.selectId);
    const addressId = select ? select.value : '';

    if (!addressId || addressId === info.newAddressValue) {
        return;
    }

    if (!(await confirmDialog(config.messages.confirmDeleteAddress))) {
        return;
    }

    stopEditingAddress(kind);
    resetAddressBaseline(kind);
    await send(info.deleteUrl(), { addressId });
}

/**
 * Nothing in this page should ever do a native form submit - every save goes through send(). But
 * _OrderTotals reuses core's own OrderTotals component, and that component's gift card list renders
 * its remove button the old way: <button type="submit" name="removegiftcard-{id}">, a convention
 * built for MVC's FormValueRequired filter, not for us. This is the safety net: it stops that native
 * submit and, when the button that triggered it looks like one of those, converts it into the AJAX
 * call it should have been.
 */
function onSubmit(event) {
    event.preventDefault();

    const name = event.submitter?.name || '';
    const match = name.match(/^removegiftcard-(\d+)$/);

    if (match) {
        send(config.urls.removeGiftCard, { giftCardId: match[1] });
    }
}

/**
 * Flatten the server's {field: [message, ...]} shape into the plain list showErrors() takes, so a
 * field error reads exactly like any other general error once it lands in the summary panel.
 *
 * @param {Object<string, string[]>} fieldErrors
 * @returns {string[]}
 */
function fieldErrorMessages(fieldErrors) {
    return Object.values(fieldErrors || {}).flat();
}

/**
 * Post a change and apply whatever the server sends back.
 *
 * @param {string} url
 * @param {FormData|Object} payload
 */
function send(url, payload) {
    return withBusy(() => runStep(url, payload));
}

/**
 * Same as send(), but without its own withBusy wrapper - for callers (confirmOrder) that need to run
 * more than one request inside a single busy cycle, so the UI doesn't briefly un-disable itself between
 * them.
 *
 * @param {string} url
 * @param {FormData|Object} payload
 */
async function runStep(url, payload) {
    const before = new CustomEvent('checkout:before-save', {
        bubbles: true,
        cancelable: true,
        detail: { url, payload }
    });

    if (!document.dispatchEvent(before)) {
        return undefined;
    }

    try {
        const result = await post(url, payload);

        applySections(result.sections);
        markInvalidFields(result.fieldErrors);
        showErrors([...(result.errors || []), ...fieldErrorMessages(result.fieldErrors)]);
        toggleCheckoutAttributes(result.enabledAttributeIds, result.disabledAttributeIds);
        updateHeaderCartQuantity(config.headerCartSelector, result.headerCartQuantity);
        updateMiniCart(config.miniCartSelector, result.miniCartHtml);

        if (result.redirect) {
            // a redirection payment method writes its redirect to the response, which a fetch
            // POST cannot follow, so the browser has to navigate for real
            window.location.href = result.redirect;
            return result;
        }

        document.dispatchEvent(new CustomEvent('checkout:after-save', {
            bubbles: true,
            detail: { url, result }
        }));

        return result;
    } catch (e) {
        console.error('[opc] request failed', e);
        set({ lastError: e.message });
        showErrors([config.messages.unexpectedError]);

        return undefined;
    }
}

/**
 * True when the currently selected payment method rendered its own payment-info form (Manual,
 * CheckMoneyOrder, PayPalCommerce, ...) - false for a method that sets SkipPaymentInfo or is a
 * redirection method while PaymentSettings.SkipPaymentInfoStepForRedirectionPaymentMethods is on, where
 * _PaymentInfo.cshtml renders nothing. Mirrors that same condition without duplicating it: it just reads
 * back whether the server chose to render the form.
 */
function isPaymentInfoStepNeeded() {
    return !!document.querySelector('[data-checkout-section="payment-info"] .opc-payment-info');
}

/**
 * Submit the whole form to place the order.
 */
async function confirmOrder() {
    const form = document.getElementById('opc-form');

    if (!form) {
        return;
    }

    // matches core's own client side gate: the server never actually checks this box, so this is
    // the only place it is enforced at all, the same as it is in the stock checkout
    const terms = form.querySelector('#termsofservice');

    if (terms && !terms.checked) {
        showErrors([config.messages.termsNotChecked]);
        return;
    }

    // let the client side validators speak first, so an obvious mistake costs no round trip
    const jq = window.jQuery;

    if (jq && typeof jq(form).valid === 'function' && !jq(form).valid()) {
        // jQuery Validate already populated its own validator.errorList as a side effect of the
        // .valid() call above - reuse those same per-field messages rather than a single generic
        // one, so a client side rejection reads exactly like a server side one in the summary panel.
        const validator = jq(form).data('validator');
        const messages = validator?.errorList?.length
            ? validator.errorList.map((error) => error.message)
            : [config.messages.invalidForm];

        showErrors(messages);
        return;
    }

    // Both requests run inside one withBusy cycle: a payment method with its own info form (Manual,
    // CheckMoneyOrder, PayPalCommerce, ...) has to have that form saved into session before ConfirmOrder
    // can find a ProcessPaymentRequest to place the order against - see SavePaymentInfoAsync and
    // PlaceOrderAsync's "Payment information is not entered" guard in CheckoutOrchestrator.cs. Running
    // them separately through send() would let busy flip back to false in between, briefly re-enabling
    // the confirm button and undoing reflectBusyState's loading class on the sections that just got
    // swapped back in.
    await withBusy(async () => {
        if (isPaymentInfoStepNeeded()) {
            const saved = await runStep(config.urls.savePaymentInfo, serialise(form));

            if (!saved || !saved.success) {
                return; // runStep already rendered the payment-info section's field/general errors
            }

            // runStep's applySections just replaced confirm-order/order-totals (PaymentInfoSaved's
            // invalidation rule in CheckoutReloadGraph.cs) with fresh elements reflectBusyState hasn't
            // seen yet - re-assert busy so they stay disabled/loading through the second request too.
            set({ busy: true });
        }

        await runStep(config.urls.confirm, serialise(form));
    });
}
