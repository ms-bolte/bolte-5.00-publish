var SolrCatalogProducts = {
    settings: {
        ajax: false,
        fetchUrl: false,
        browserPath: false,
    },

    params: {
        jqXHR: false,
    },

    init: function (settings) {
        this.settings = $.extend({}, this.settings, settings);
    },
    slideToProductGrid: function () {
        var $productGrid = $('.product-grid');
        if ($productGrid.length) {
            $('html, body').animate({
                scrollTop: $productGrid.offset().top - 80
            }, 600);
        }
    },
    updateTotalCount: function () {
        $(".product-selectors .product-count").html($("#SolrSpecOptionsFilter .product-count").html());

    },
    updateSidebar: function (idCon) {

        const validOptionIds = new Set();
        // Use document to ensure dynamically loaded content is handled
        $(document).find(`#${idCon} div`).each(function () {
            const count = $(this).data('count'); // Get the count

            const specId = $(this).data('id');

            const newId = `attribute-option-${specId}-count`; // Create the target ID
            if (specId) {
                validOptionIds.add(specId);
            }
            const span = $(document).find(`#${newId}`);
            if (span.length > 0) {
                span.text(count); // Update the text
            }

        });


        // Hide <li> elements in the sidebar if their data-option-id is not in validOptionIds
        $('.product-filter .filter-content ul.group.product-spec-group li.item').each(function () {
            const optionId = $(this).find('input').data('option-id'); // Get the data-option-id
            if (!validOptionIds.has(optionId)) {
                $(this).hide(); // Hide <li> if not valid
            } else {
                $(this).show(); // Show <li> if valid (optional, in case it was hidden previously)
            }
        });

        // Hide group <li class="name"> if all <li class="item"> in the group are hidden
        $('.product-filter .filter-content ul.group.product-spec-group').each(function () {
            const $group = $(this);
            const hasVisibleItems = $group.find('li.item').filter(function () {
                // Check if the item is NOT hidden, ignoring the parent’s visibility
                return $(this).css('display') !== 'none';
            }).length > 0;

            if (!hasVisibleItems) {
                $group.find('li.name').hide(); // Hide the name if no items are visible
                $group.hide(); // Hide the parent .product-spec-group
            } else {
                $group.find('li.name').show(); // Show the name if any item is visible
                $group.show(); // Ensure the parent .product-spec-group is visible
            }
        });



        const newMinPrice = parseFloat($('.solrPriceMin').val());
        const newMaxPrice = parseFloat($('.solrPriceMax').val());

        const $priceRangeEl = $('#SolrSlider'); // Slider element
        if ($priceRangeEl.length && !isNaN(newMinPrice) && !isNaN(newMaxPrice)) {

            // Update slider values
            $priceRangeEl.slider('option', 'values', [newMinPrice, newMaxPrice]);

            // Update the displayed price range
            $('.selected-price-range .from').text(newMinPrice);
            $('.selected-price-range .to').text(newMaxPrice);

        } else {
            console.warn('Price slider update skipped: invalid values or slider not found.');
        }



    },
    getProducts: function (pageNumber) {
        if (this.params.jqXHR && this.params.jqXHR.readyState !== 4) {
            this.params.jqXHR.abort();
        }

        var urlBuilder = createProductsURLBuilder(this.settings.browserPath);

        if (pageNumber) {
            urlBuilder.addParameter('pagenumber', pageNumber);
        }

        var beforePayload = {
            urlBuilder
        };
        $(this).trigger({ type: "before", payload: beforePayload });

        this.setBrowserHistory(urlBuilder.build());

        if (!this.settings.ajax) {
            setLocation(urlBuilder.build());
        } else {
            this.setLoadWaiting(1);

            var self = this;
            this.params.jqXHR = $.ajax({
                cache: false,
                url: urlBuilder.addBasePath(this.settings.fetchUrl).build(),
                type: 'GET',
                success: function (response) {
                    // console.log(response);
                    $('.products-wrapper').html(response);
                    self.updateSidebar("SolrSpecOptionsFilter");
                    self.updateTotalCount();
                    $(self).trigger({ type: "loaded" });

                },
                error: function () {
                    $(self).trigger({ type: "error" });
                },
                complete: function () {
                    self.setLoadWaiting();
                }
            });
        }
    },

    setLoadWaiting(enable) {
        var $busyEl = $('.ajax-products-busy');
        if (enable) {
            $busyEl.show();
        } else {
            $busyEl.hide();
        }
    },

    setBrowserHistory(url) {
        window.history.replaceState({ path: url }, '', url);
    }
}

function createProductsURLBuilder(basePath) {
    return {
        params: {
            basePath: basePath,
            query: {}
        },

        addBasePath: function (url) {
            this.params.basePath = url;
            return this;
        },

        addParameter: function (name, value) {
            this.params.query[name] = value;
            return this;
        },

        build: function () {
            var query = $.param(this.params.query);
            var url = this.params.basePath;

            return url.indexOf('?') !== -1
                ? url + '&' + query
                : url + '?' + query;
        }
    }
}