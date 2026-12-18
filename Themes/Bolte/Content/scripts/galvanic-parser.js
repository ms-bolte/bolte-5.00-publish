function findStandard(productText) {
    for (const [define, standards] of Object.entries(standardDefinitions)) {
        for (const standard of standards) {

            const escapedStandard = standard.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const regex = new RegExp(`\\b${escapedStandard}\\b`, 'i');

            if (regex.test(productText)) {
                return {
                    standard: standard,
                    define: define
                };
            }
        }
    }

    return {
        standard: null,
        define: null
    };
}

function findDimension(productText) {

    const match = productText.match(/\b(M|Ø)\s?\d+([.,]\d+)?(?=\s|x|X|\/|-|$)/i);

    if (!match)
        return null;

    return match[0]
        .replace(/\s+/g, '')
        .replace(',', '.')
        .toUpperCase();
}
function findSurface(productText) {

    for (const [group, surfaces] of Object.entries(surfaceDefinitions)) {

        for (const surface of surfaces) {

            const escapedSurface = surface.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const regex = new RegExp(escapedSurface, 'i');

            if (regex.test(productText)) {

                return {
                    surface: surface,
                    galvanicGroup: group
                };
            }
        }
    }

    return null;
}

function findMaterial(productText) {

    const materialEntries = [];

    for (const [group, materials] of Object.entries(materialDefinitions)) {

        for (const material of materials) {

            materialEntries.push({
                group,
                material
            });
        }
    }

    // Længste materiale først
    materialEntries.sort((a, b) =>
        b.material.length - a.material.length
    );

    for (const entry of materialEntries) {

        const escapedMaterial = entry.material.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

        const regex = new RegExp(`\\b${escapedMaterial}\\b`, 'i');

        if (regex.test(productText)) {

            return {
                material: entry.material,
                galvanicGroup: entry.group
            };
        }
    }

    return null;
}
function parseProduct(productText) {

    const standardData = findStandard(productText);

    const dimension = findDimension(productText);

    const surfaceData = findSurface(productText);

    const materialData = findMaterial(productText);

    let galvanicGroup = null;

    // Overflade prioriteres over materiale
    if (surfaceData?.galvanicGroup) {
        galvanicGroup = surfaceData.galvanicGroup;
    }
    else if (materialData?.galvanicGroup) {
        galvanicGroup = materialData.galvanicGroup;
    }

    return {
        productText: productText,

        standard: standardData.standard,
        define: standardData.define,

        dimension: dimension,

        material: materialData?.material || null,

        surface: surfaceData?.surface || null,

        galvanicGroup: galvanicGroup
    };
}
