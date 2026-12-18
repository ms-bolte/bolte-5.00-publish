$(document).ready(function () {
    setTimeout(function () {
        var $pageSizeEl = $('#products-pagesize');

        if ($pageSizeEl.length > 0) {
            // Unbind the original change handler
            $pageSizeEl.off('change');

            // Add your new change handler
            $pageSizeEl.on('change', function () {
                SolrCatalogProducts.getProducts(); // Use the new function
            });

            // Unbind the original 'before' event and rebind it for SolrCatalogProducts
            $(CatalogProducts).off('before'); // Unbind from CatalogProducts
            $(SolrCatalogProducts).on('before', function (e) {
                e.payload.urlBuilder
                    .addParameter('pagesize', $pageSizeEl.val());
            });

            console.log("Custom override script applied successfully.");
        } else {
            console.error("Element #products-pagesize not found.");
        }
    }, 500); // Adjust the delay time as needed
});

$(document).ready(function () {
    setTimeout(function () {
        var $viewModeEls = $('[data-viewmode]');

        if ($viewModeEls.length > 0) {
            // Unbind the original click handler
            $viewModeEls.off('click');

            // Add your new click handler
            $viewModeEls.on('click', function () {
                if (!$(this).hasClass('selected')) {
                    $viewModeEls.toggleClass('selected');
                    SolrCatalogProducts.getProducts(); // Use the new function
                }
                return false;
            });

            // Unbind the original 'before' event and rebind it for SolrCatalogProducts
            $(CatalogProducts).off('before'); // Unbind from CatalogProducts
            $(SolrCatalogProducts).on('before', function (e) {
                var $viewModeEl = $('[data-viewmode].selected');
                if ($viewModeEl) {
                    e.payload.urlBuilder
                        .addParameter('viewmode', $viewModeEl.data('viewmode'));
                }
            });

            console.log("Custom override script applied successfully.");
        } else {
            console.error("Elements with [data-viewmode] not found.");
        }
    }, 500); // Adjust the delay time as needed
});


$(document).ready(function () {
    setTimeout(function () {
        var $orderByEl = $('#products-orderby');

        if ($orderByEl.length > 0) {
            // Unbind the original change handler
            $orderByEl.off('change');

            // Add your new change handler
            $orderByEl.on('change', function () {
                SolrCatalogProducts.getProducts(); // Use the new function
            });

            // Unbind the original 'before' event and rebind it for SolrCatalogProducts
            $(CatalogProducts).off('before'); // Unbind from CatalogProducts
            $(SolrCatalogProducts).on('before', function (e) {
                e.payload.urlBuilder
                    .addParameter('orderby', $orderByEl.val());
            });

            console.log("Custom override script applied successfully.");
        } else {
            console.error("Element #products-orderby not found.");
        }
    }, 500); // Adjust the delay time as needed
});