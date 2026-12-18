/*
  bolte.dk torque frontend v0.1
  Fase 1: JSON + JavaScript på produktsiden

  Kræver:
  /files/torque-rules-v01.json
  /files/torque-values-v01.json

  Viser vejledende tilspændingsmoment på produktsiden, hvis:
  - norm findes
  - metrisk gevind findes
  - materiale/kvalitet kan matches
  - momentdata findes i JSON
*/

(function () {
    "use strict";

    const CONFIG = {
      rulesUrl: "/themes/Bolte/content/data/torque-rules-v01.json",
      valuesUrl: "/themes/Bolte/content/data/torque-values-v01.json",
        defaultPitchByThread: {
            "M3": 0.5,
            "M4": 0.7,
            "M5": 0.8,
            "M6": 1.0,
            "M8": 1.25,
            "M10": 1.5,
            "M12": 1.75,
            "M14": 2.0,
            "M16": 2.0,
            "M18": 2.5,
            "M20": 2.5,
            "M22": 2.5,
            "M24": 3.0,
            "M27": 3.0,
            "M30": 3.5,
            "M33": 3.5,
            "M36": 4.0,
            "M39": 4.0
        }
    };

    function normalizeText(value) {
        return (value || "")
            .toString()
            .replace(/\s+/g, " ")
            .trim();
    }

    function normalizeNumber(value) {
        if (value === null || value === undefined || value === "") return null;
        const number = parseFloat(value.toString().replace(",", "."));
        return Number.isFinite(number) ? number : null;
    }

    function getPageText() {
        return normalizeText(document.body.innerText || "");
    }

    function getProductTitle() {
        const h1 = document.querySelector("h1");
        return h1 ? normalizeText(h1.innerText) : "";
    }

    function findNorm(text) {
        const patterns = [
            /DIN\s*931/i,
            /DIN\s*933/i,
            /DIN\s*912/i,
            /DIN\s*6912/i,
            /DIN\s*7984/i,
            /ISO\s*4014/i,
            /ISO\s*4017/i,
            /ISO\s*4762/i,
            /ISO\s*7380-1/i,
            /ISO\s*7380-2/i,
            /ISO\s*10642/i,
            /DIN\s*934/i,
            /ISO\s*4032/i
        ];

        for (const pattern of patterns) {
            const match = text.match(pattern);
            if (match) {
                return match[0].toUpperCase().replace(/\s+/g, " ");
            }
        }

        return null;
    }

    function findThreadAndPitch(text) {
        // Matcher fx M4x20, M4 x 20, M10x1,25x30, M10X1.25
        const fineMatch = text.match(/\b(M\d{1,3})\s*[xX]\s*(\d+(?:[,.]\d+)?)\s*[xX]\s*\d+/);
        if (fineMatch) {
            return {
                gevind: fineMatch[1].toUpperCase(),
                stigning: normalizeNumber(fineMatch[2])
            };
        }

        const threadMatch = text.match(/\b(M\d{1,3})\s*[xX]\s*\d+/i) || text.match(/\b(M\d{1,3})\b/i);
        if (!threadMatch) {
            return null;
        }

        const gevind = threadMatch[1].toUpperCase();

        return {
            gevind: gevind,
            stigning: CONFIG.defaultPitchByThread[gevind] || null
        };
    }
    function getSpecificationValue(label) {

    const rows = document.querySelectorAll(".product-specs-box tr");

    for (const row of rows) {

        const cells = row.querySelectorAll("td");

        if (cells.length < 2) continue;

        const key = cells[0].innerText.trim();
        const value = cells[1].innerText.trim();

        if (key.toLowerCase().includes(label.toLowerCase())) {
            return value;
        }
    }

    return null;
}
    function findStrength(text) {
    const candidates = [
        "12.9", "10.9", "8.8", "5.6", "4.6",
        "A4-70", "A4-80",
        "A2-70", "A2-80",
        "A5 (1.4571)", "A4", "A2",
        "12", "10", "8", "6", "5"
    ];

    for (const candidate of candidates) {
        const escaped = candidate.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const regex = new RegExp("(^|[^A-Z0-9.])" + escaped + "([^A-Z0-9.]|$)", "i");
        if (regex.test(text)) {
            return candidate;
        }
    }

    return null;
}

    function findMaterial(text, strength) {
        if (/messing/i.test(text)) return "Messing";
        if (/polyamid|nylon|plastik\s*pa|pa\s*6\.?6/i.test(text)) return "Plastik PA (Polyamid)";
        if (/syrefast|a4/i.test(text) || /^A4/i.test(strength || "")) return "Rustfri-Syrefast";
        if (/rustfri|a2/i.test(text) || /^A2/i.test(strength || "")) return "Rustfri";
        return "Stål";
    }

    function normalizeStrength(materiale, styrke, rules) {
        if (materiale === "Messing") return "Messing";

        if (!styrke) return null;

        if (materiale === "Rustfri" && styrke === "A2") return "A2-50";
        if (materiale === "Rustfri-Syrefast" && styrke === "A4") return "A4-50";


        // Møtrikstyrker oversættes til boltstyrker ved standard stål
        if (materiale === "Stål" && rules.moetrikTilBoltStyrke && rules.moetrikTilBoltStyrke[styrke]) {
            return rules.moetrikTilBoltStyrke[styrke];
        }

        return styrke;
    }

    function isReducedNorm(norm, rules) {
        return !!(
            norm &&
            rules.normGrupper &&
            rules.normGrupper.reduceretHovedgeometri &&
            rules.normGrupper.reduceretHovedgeometri.includes(norm)
        );
    }

    function findTable(values, materiale, norm, rules) {
        const reduced = isReducedNorm(norm, rules);

        // Fase 1: standard stål er implementeret.
        // Reducerede normer kan bruge samme tabel med faktor 0,80 indtil særskilt tabel tilføjes.
        return values.tabeller.find(table => {
            return table.materiale === materiale &&
                table.gevindSystem === "Metrisk" &&
                table.normgruppe === "standard";
        });
    }

    function findTorqueRow(table, gevind, stigning) {
        if (!table || !table.data) return null;

        return table.data.find(row => {
            if (row.gevind !== gevind) return false;
            if (stigning === null || stigning === undefined) return true;
            return Math.abs(Number(row.stigning) - Number(stigning)) < 0.001;
        }) || null;
    }

    function formatNm(value) {
        if (value === null || value === undefined || !Number.isFinite(Number(value))) return null;

        return Number(value).toLocaleString("da-DK", {
            minimumFractionDigits: value < 10 ? 1 : 0,
            maximumFractionDigits: 1
        }) + " Nm";
    }

    function formatKn(value) {
        if (value === null || value === undefined || !Number.isFinite(Number(value))) return null;

        return Number(value).toLocaleString("da-DK", {
            minimumFractionDigits: value < 10 ? 1 : 0,
            maximumFractionDigits: 1
        }) + " kN";
    }

    function buildTorqueResult(rules, values) {
        const pageText = getPageText();
        const title = getProductTitle();
        const sourceText = `${title} ${pageText}`;

        const norm = findNorm(sourceText);
        const thread = findThreadAndPitch(sourceText);
        const strengthText =
    getSpecificationValue("Kvalitet") ||
    getSpecificationValue("Styrke") ||
    sourceText;

const rawStrength = findStrength(strengthText);
        const materiale = findMaterial(sourceText, rawStrength);
        const styrkeklasse = normalizeStrength(materiale, rawStrength, rules);

        if (!norm || !thread || !styrkeklasse) {
            return null;
        }

        const table = findTable(values, materiale, norm, rules);
        const row = findTorqueRow(table, thread.gevind, thread.stigning);

        if (!row || !row.momentNm || row.momentNm[styrkeklasse] === null || row.momentNm[styrkeklasse] === undefined) {
            return null;
        }

        let moment = Number(row.momentNm[styrkeklasse]);
        let forspaendingKn = row.forspaendingKn && row.forspaendingKn[styrkeklasse] !== null && row.forspaendingKn[styrkeklasse] !== undefined
            ? Number(row.forspaendingKn[styrkeklasse])
            : null;

        let note = `Beregnet ved μges = ${String(table.friktion).replace(".", ",")}. Kun vejledende.`;

        if (isReducedNorm(norm, rules)) {
    const factor = rules.reduceretHovedgeometri?.faktorFallback || 0.8;
    moment = moment * factor;

    // Skjul klemkraft ved reduceret hovedgeometri indtil korrekt tabel findes
    forspaendingKn = null;

    note = `Reduceret hovedgeometri: momentet er vejledende sat til ${Math.round(factor * 100)}% af standardværdien. Klemkraft vises først når særskilt tabel er tilføjet.`;
}

        return {
            norm,
            materiale,
            styrkeklasse,
            gevind: thread.gevind,
            stigning: thread.stigning,
            momentNm: moment,
            momentText: formatNm(moment),
            forspaendingKn: forspaendingKn,
            forspaendingText: formatKn(forspaendingKn),
            note
        };
    }

    function findSpecContainer() {
        return document.querySelector(".product-specs-box table tbody")
            || document.querySelector(".product-specs-box")
            || document.querySelector(".product-collateral")
            || document.querySelector(".overview")
            || document.querySelector(".product-essential");
    }

    function insertTorque(result) {
        if (!result || !result.momentText) return;

        if (document.querySelector(".bolte-torque-row")) return;

        const container = findSpecContainer();
        if (!container) return;

        const tooltip = `${result.note} Grundlag: ${result.norm}, ${result.materiale}, ${result.styrkeklasse}, ${result.gevind}${result.stigning ? "x" + String(result.stigning).replace(".", ",") : ""}.`;

        if (container.tagName && container.tagName.toLowerCase() === "tbody") {
            const tr = document.createElement("tr");
            tr.className = "bolte-torque-row";
            tr.innerHTML = `
                <td class="spec-name">Vejl. tilspænding</td>
                <td class="spec-value">

      <div class="bolte-torque-main">

          <strong class="bolte-torque-value">
              ${result.momentText}
          </strong>

          <span class="bolte-torque-info" title="${tooltip}">
              <i class="bi bi-info"></i>
          </span>

      </div>

      ${result.forspaendingText ? `
          <div class="bolte-torque-subline">
              Ca. klemkraft:
              <strong>${result.forspaendingText}</strong>
          </div>
      ` : ""}


  </td>
            `;
            container.appendChild(tr);
            return;
        }

        const box = document.createElement("div");
        box.className = "bolte-torque-row bolte-torque-box";
        box.innerHTML = `
            <span class="bolte-torque-label">Vejl. tilspænding</span>
            <span class="bolte-torque-value-wrap">
                <strong class="bolte-torque-value">${result.momentText}</strong>
                ${result.forspaendingText ? `<small class="bolte-torque-subline">Ca. forspænding: <strong>${result.forspaendingText}</strong></small>` : ""}
            </span>
            <span class="bolte-torque-info" title="${tooltip}">ⓘ</span>
        `;
        container.appendChild(box);
    }

    function injectStyle() {
        if (document.getElementById("bolte-torque-style")) return;

        const style = document.createElement("style");
        style.id = "bolte-torque-style";
        style.textContent = `
            .bolte-torque-row strong,
            .bolte-torque-value {
                color: #244f86;
                font-weight: 700;
            }

            .bolte-torque-info {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                margin-left: 6px;
                width: 18px;
                height: 18px;
                border-radius: 50%;
                background: #edf3fb;
                color: #244f86;
                font-size: 12px;
                cursor: help;
            }

            .bolte-torque-box {
                display: flex;
                align-items: center;
                gap: 8px;
                padding: 10px 0;
                border-top: 1px solid #e2e8f0;
            }

            .bolte-torque-label {
                color: #5b6878;
            }

            .bolte-torque-subline {
                margin-top: 4px;
                font-size: 12px;
                color: #64748b;
                line-height: 1.35;
            }

            .bolte-torque-subline strong {
                color: #334155;
                font-weight: 600;
            }

            .bolte-torque-value-wrap {
                display: inline-flex;
                flex-direction: column;
                gap: 2px;
            }
        `;
        document.head.appendChild(style);
    }

    async function initTorque() {
        try {
            const [rules, values] = await Promise.all([
                fetch(CONFIG.rulesUrl, { cache: "force-cache" }).then(r => r.json()),
                fetch(CONFIG.valuesUrl, { cache: "force-cache" }).then(r => r.json())
            ]);

            const result = buildTorqueResult(rules, values);

  if (!result) return;

  // Vis kun boksen hvis momentdata findes
  const torqueInfoBox = document.querySelector('.torque-info-box');

  if (torqueInfoBox) {
      torqueInfoBox.style.display = 'block';
  }

  injectStyle();
  insertTorque(result);
  window.bolteTorqueResult = result;
        } catch (error) {
            console.warn("Bolte torque data kunne ikke indlæses", error);
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initTorque);
    } else {
        initTorque();
    }
})();
