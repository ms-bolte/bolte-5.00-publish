function isValidAssemblyPair(a, b) {
    if (!a.define || !b.define)
        return false;

    return validAssemblyPairs[a.define]?.includes(b.define) || false;
}

function getRiskKey(groupA, groupB) {

    const priorityA = galvanicPriority[groupA] || 0;
    const priorityB = galvanicPriority[groupB] || 0;

    return priorityA < priorityB
        ? `${groupA}:${groupB}`
        : `${groupB}:${groupA}`;
}

function getGalvanicRisk(groupA, groupB) {
    if (!groupA || !groupB)
        return null;

    if (groupA === groupB)
        return "LOW";

    const key = getRiskKey(groupA, groupB);

    return riskMatrix[key] || "LOW";
}

function checkGalvanicCompatibility(parsedProducts) {

    const warnings = [];

    for (let i = 0; i < parsedProducts.length; i++) {
        for (let j = i + 1; j < parsedProducts.length; j++) {

            const a = parsedProducts[i];
            const b = parsedProducts[j];

            if (!a.dimension || !b.dimension)
                continue;

            if (a.dimension !== b.dimension)
                continue;

            if (!isValidAssemblyPair(a, b))
                continue;

            const risk = getGalvanicRisk(a.galvanicGroup, b.galvanicGroup);

            if (risk === "MEDIUM" || risk === "HIGH") {
                warnings.push({
                    productA: a,
                    productB: b,
                    risk: risk
                });
            }
        }
    }

    return warnings;
}

function getRiskText(risk) {
    if (risk === "HIGH") {
        return "Kombinationen vurderes at have forhøjet risiko for galvanisk korrosion og reduceret levetid i korrosive miljøer ved sammensætning af disse:";
    }

    if (risk === "MEDIUM") {
        return "Kombinationen kan give galvanisk korrosion i fugtige eller udendørs miljøer ved sammensætning af disse:";
    }

    return "";
}

function getRiskLabel(risk) {
    return risk === "HIGH" ? "Høj risiko" : "Moderat risiko";
}

function renderWarningItem(warning, useLi = true) {

    const tagStart = useLi
        ? `<li style="
                margin-bottom:20px;
                padding-bottom:15px;
                border-bottom:1px solid rgba(0,0,0,0.08);
           ">`
        : `<div style="
                margin-bottom:20px;
                padding-bottom:15px;
                border-bottom:1px solid rgba(0,0,0,0.08);
           ">`;

    const tagEnd = useLi ? `</li>` : `</div>`;

    return `
        ${tagStart}

            <span style="
                display:inline-block;
                background:#e6c96a;
                color:#5c4700;
                padding:4px 10px;
                border-radius:20px;
                font-size:12px;
                font-weight:bold;
                margin-bottom:10px;
            ">
                ${getRiskLabel(warning.risk)}
            </span>

            <div style="font-size:13px;color:#6b5a1a;margin-bottom:10px;">
                ${getRiskText(warning.risk)}
            </div>

            <div style="margin-top:5px;">

                <strong>${warning.productA.productText}</strong>
            </div>

            <div style="
                margin:8px 0;
                font-weight:bold;
                color:#b28a00;
            ">
                Sammenholdt med:
                    ${warning.productB.productText}

            </div>



        ${tagEnd}
    `;
}

function renderGalvanicWarnings(warnings) {

    document.querySelector("#galvanic-warning-box")?.remove();

    if (!warnings.length)
        return;

    const visibleWarnings = warnings.slice(0, 3);
    const hiddenWarnings = warnings.slice(3);

    let html = `
        <div id="galvanic-warning-box"
             style="
                position: relative;
                border:1px solid #e0c36c;
                background:#fff8e1;
                padding:20px;
                margin:20px 0;
                margin-left:1%;
                width:98%;
                border-radius:10px;
                box-shadow:0 2px 6px rgba(0,0,0,0.05);
             ">
             <button type="button"
        onclick="document.querySelector('#galvanic-warning-box').remove();"
        style="
            position:absolute;
            top:15px;
            right:15px;
            border:none;
            background:transparent;
            font-size:22px;
            cursor:pointer;
            color:#8a6d00;
            line-height:1;
        ">
    ×
</button>
            <h3 style="
                margin-top:0;
                display:flex;
                align-items:center;
                gap:10px;
                font-size:25px;
                margin-bottom:15px;
                margin-left:20px;
            ">
                <i class="bi bi-shield-exclamation"></i>
                Materialekontrol
            </h3>

            <p style="margin-left:20px;font-weight:100;">
            <strong>Materialekontrollen er vejledende</strong><br>
            Vi har fundet <strong>${warnings.length} mulige </strong>materialekombinationer med risiko for galvanisk korrosion.

                <br><br>
                <strong style="font-weigt: 600;">
Du kan stadig fortsætte forespørgslen, hvis kombinationen er bevidst valgt, eller hvis de viste produktkombinationer ikke er tiltænkt anvendt sammen.
</strong>

            </p>

            <ul style="margin:0;padding-left:20px;">
    `;

    visibleWarnings.forEach(warning => {
        html += renderWarningItem(warning, true);
    });

    if (hiddenWarnings.length > 0) {
        html += `
            <li style="list-style:none;margin-top:10px;">

                <button type="button"
                        onclick="
                            document.querySelector('#galvanic-hidden-warnings').style.display='block';
                            this.style.display='none';
                        "
                        style="
                            border:1px solid #d6b656;
                            background:#fff3c4;
                            padding:10px 15px;
                            border-radius:6px;
                            cursor:pointer;
                            font-weight:bold;
                        ">
                    Vis flere materialeadvarsler (${hiddenWarnings.length})
                </button>

                <div id="galvanic-hidden-warnings"
                     style="display:none;margin-top:20px;">
                    ${hiddenWarnings.map(warning => renderWarningItem(warning, false)).join("")}
                </div>

            </li>
        `;
    }

    html += `
            </ul>
        </div>
    `;

    const target =
        document.querySelector(".page.shopping-cart-page") ||
        document.querySelector(".order-summary-content") ||
        document.body;

    target.insertAdjacentHTML("afterbegin", html);
}

function scanCartProducts() {

    const productTexts =
        [...document.querySelectorAll(".checkout-productname")]
            .map(x => x.innerText.trim());

    const parsedProducts = productTexts.map(parseProduct);

    const warnings = checkGalvanicCompatibility(parsedProducts);

    renderGalvanicWarnings(warnings);
}

function scheduleGalvanicScan() {
    setTimeout(function () {
        scanCartProducts();
    }, 500);
}

window.addEventListener("load", function () {

    setTimeout(function () {
        scanCartProducts();
    }, 1500);

    document.addEventListener("click", function (e) {

        if (
            e.target.closest(".remove-product") ||
            e.target.closest(".btn") ||
            e.target.closest(".qty-input")
        ) {
            scheduleGalvanicScan();
        }

    });
});
