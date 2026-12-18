/**
 * The only place in the checkout that talks to the network.
 *
 * nopCommerce configures AddAntiforgery with a cookie name and no HeaderName, so an X-CSRF-TOKEN
 * header would not be validated and every POST would come back 400. The token has to travel as a
 * form field, which is what appendAntiForgeryToken does below.
 *
 * The storefront has no other fetch() code, so keeping the whole network surface in one small module
 * means there is exactly one place to look when a request misbehaves.
 */

const TOKEN_FIELD = '__RequestVerificationToken';

/**
 * Add the antiforgery token to a payload.
 * The token input is emitted once per page by <nop-antiforgery-token /> in _Root.Head.cshtml.
 *
 * @param {FormData} formData
 * @returns {FormData} the same instance, for chaining
 */
export function appendAntiForgeryToken(formData) {
    const input = document.querySelector(`input[name="${TOKEN_FIELD}"]`);

    if (input && !formData.has(TOKEN_FIELD)) {
        formData.append(TOKEN_FIELD, input.value);
    }

    return formData;
}

/**
 * POST to a checkout endpoint and return the parsed envelope.
 *
 * Every endpoint answers with the same shape, so callers never have to branch on the type of an
 * error the way the stock checkout script does.
 *
 * @param {string} url
 * @param {FormData|Object} [payload]
 * @returns {Promise<{sections: Array, errors: string[], fieldErrors: Object, redirect: ?string, success: boolean}>}
 */
export async function post(url, payload) {
    if (!url) {
        throw new Error('A checkout endpoint URL is required.');
    }

    let body;

    if (payload instanceof FormData) {
        body = payload;
    } else {
        body = new FormData();

        for (const [key, value] of Object.entries(payload || {})) {
            if (value !== undefined && value !== null) {
                body.append(key, value);
            }
        }
    }

    appendAntiForgeryToken(body);

    const response = await fetch(url, {
        method: 'POST',
        body,
        credentials: 'same-origin',
        // lets the server distinguish these from a normal form post
        headers: { 'X-Requested-With': 'XMLHttpRequest' }
    });

    if (!response.ok) {
        throw new Error(`Checkout request failed: ${response.status} ${response.statusText}`);
    }

    return normalise(await response.json());
}

/**
 * GET a plain JSON object from a checkout endpoint - not the {sections, errors, ...} envelope, since
 * this is for the one endpoint that answers with something else entirely: the address a customer
 * picked "edit" on. A safe verb, so it carries no antiforgery token, matching core's own GetAddressById.
 *
 * @param {string} url
 * @param {Object} params query string parameters
 * @returns {Promise<Object|null>} the parsed object, or null on a 404 (no such address)
 */
export async function getJson(url, params) {
    if (!url) {
        throw new Error('A checkout endpoint URL is required.');
    }

    const query = new URLSearchParams(params || {});
    const response = await fetch(`${url}?${query}`, {
        method: 'GET',
        credentials: 'same-origin',
        headers: { 'X-Requested-With': 'XMLHttpRequest' }
    });

    if (response.status === 404) {
        return null;
    }

    if (!response.ok) {
        throw new Error(`Checkout request failed: ${response.status} ${response.statusText}`);
    }

    return response.json();
}

/**
 * Fill in anything the server left out, so callers can rely on the shape.
 *
 * @param {Object} envelope
 */
function normalise(envelope) {
    return {
        sections: envelope?.sections ?? [],
        errors: envelope?.errors ?? [],
        fieldErrors: envelope?.fieldErrors ?? {},
        redirect: envelope?.redirect ?? null,
        headerCartQuantity: envelope?.headerCartQuantity ?? null,
        miniCartHtml: envelope?.miniCartHtml ?? null,
        success: envelope?.success ?? false,
        // only ever set by SaveCheckoutAttributes; empty for every other endpoint
        enabledAttributeIds: envelope?.enabledAttributeIds ?? [],
        disabledAttributeIds: envelope?.disabledAttributeIds ?? []
    };
}

/**
 * Serialise a form, or a part of one, into FormData.
 *
 * @param {HTMLFormElement} form
 * @returns {FormData}
 */
export function serialise(form) {
    return new FormData(form);
}
