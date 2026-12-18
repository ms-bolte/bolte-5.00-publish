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


        // Mark items as no-results via the .bsf-no-results class instead of
        // .show()/.hide(). The class drives display:none via CSS (with !important
        // so it beats any inline style), which means the inline style.display
        // managed by toggleGroup() (collapse) and the validity state (this loop)
        // can coexist without overwriting each other:
        //   - collapsed group: all items hidden by inline display:none
        //   - expanded group: invalid items hidden by .bsf-no-results, valid items visible
        //   - collapsed -> expanded: toggleGroup clears inline display, .bsf-no-results
        //     keeps invalid items hidden — matches FilterToggleStateOpen=true behavior.
        $('.product-filter .filter-content ul.group.product-spec-group').each(function () {
            const $group = $(this);
            let validCount = 0;

            $group.find('li.item').each(function () {
                const optionId = $(this).find('input').data('option-id');
                if (validOptionIds.has(optionId)) {
                    $(this).removeClass('bsf-no-results');
                    validCount++;
                } else {
                    $(this).addClass('bsf-no-results');
                }
            });

            if (validCount === 0) {
                $group.find('li.name').hide();
                $group.hide();
            } else {
                $group.find('li.name').show();
                $group.show();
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