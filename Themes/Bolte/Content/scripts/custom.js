document.addEventListener("DOMContentLoaded", function () {

    function getSpecValue(label) {

        var value = "";
        var wanted = label.toLowerCase().trim();

        $(".product-specs-box .data-table tbody tr").each(function () {

            var name = $(this).find("td.spec-name").text().trim().toLowerCase();

            if (name === wanted) {

                value = $(this).find("td.spec-value").text().trim();

                return false;
            }
        });

        return value;
    }

    // PRODUKTSIDE → GEM DATA
    $(document).off("click", "#customize-this-product");

    $(document).on("click", "#customize-this-product", function (e) {

        e.preventDefault();

        var normValue = getSpecValue("Norm");

        var productCustomData = {

            productTitle: $(".product-name h1").text().trim(),

            productUrl: window.location.href,

            norm: normValue,

            dimension: getSpecValue("Dimension"),

            laengde: getSpecValue("Længde"),

            materiale: getSpecValue("Materiale"),

            kvalitet: getSpecValue("Kvalitet"),

            overflade: getSpecValue("Overflade"),

            antalPrKasse: getSpecValue("Antal pr. kasse"),

            technicalImage:
                "/images/uploaded/datastore/Norm/" +
                normValue +
                ".jpg",

            technicalTableHtml:
                $(".techincaldata-block table").length
                    ? $(".techincaldata-block table").first().prop("outerHTML")
                    : ""
        };

        console.log(productCustomData);

        localStorage.setItem(
            "customProductionData",
            JSON.stringify(productCustomData)
        );

        window.location.href = "/fremstilling";
    });

    // FREMSTILLINGSSIDE → INDLÆS DATA
    var savedData = localStorage.getItem("customProductionData");

    if (savedData) {

        var data = JSON.parse(savedData);

        // PRODUKTDATA
        if (data.productTitle && document.getElementById("Produktnavn"))
            document.getElementById("Produktnavn").value = data.productTitle;

        if (data.norm && document.getElementById("Norm"))
            document.getElementById("Norm").value = data.norm;

        if (data.dimension && document.getElementById("Dimension"))
            document.getElementById("Dimension").value = data.dimension;

        if (data.laengde && document.getElementById("Laengde"))
            document.getElementById("Laengde").value = data.laengde;

        if (data.materiale && document.getElementById("Materiale"))
            document.getElementById("Materiale").value = data.materiale;

        if (data.kvalitet && document.getElementById("Kvalitet"))
            document.getElementById("Kvalitet").value = data.kvalitet;

        if (data.overflade && document.getElementById("Overflade"))
            document.getElementById("Overflade").value = data.overflade;

        if (data.antalPrKasse && document.getElementById("Antal"))
            document.getElementById("Antal").value = data.antalPrKasse;

        // VIS TEKNISK BLOK
        if (
            (data.technicalImage || data.technicalTableHtml) &&
            document.getElementById("TechnicalSourceBox")
        ) {
            document.getElementById("TechnicalSourceBox").style.display = "block";
        }

        // TEKNISK TEGNING
        if (
            data.technicalImage &&
            document.getElementById("TechnicalImagePreview")
        ) {
            document.getElementById("TechnicalImagePreview").src =
                data.technicalImage;
        }

        // TEKNISK TABEL
        if (
            data.technicalTableHtml &&
            document.getElementById("TechnicalTablePreview")
        ) {
            document.getElementById("TechnicalTablePreview").innerHTML =
                data.technicalTableHtml;
        }
    }
});



/* Custom filtering function which will search data in column four between two values */

(function () {
    var box = document.querySelector(".bolt-price-box");
    if (!box) return;

    var rawPer100 = box.getAttribute("data-price-per-100");
    if (!rawPer100) return;

    function parseDaNumber(value) {
        if (!value) return 0;

        var cleaned = String(value)
            .replace(/\s/g, "")
            .replace(/kr\./gi, "")
            .replace(/kr/gi, "")
            .replace(/dkk/gi, "")
            .replace(/\./g, "")
            .replace(",", ".")
            .replace(/[^\d.-]/g, "");

        return parseFloat(cleaned) || 0;
    }

    function formatDaCurrency(value) {
        return value.toLocaleString("da-DK", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }) + " DKK";
    }

    function formatDaInteger(value) {
        return value.toLocaleString("da-DK");
    }

    var rawBoxQty = box.getAttribute("data-box-qty");
    var pricePer100 = parseDaNumber(rawPer100);
    var boxQty = parseInt(rawBoxQty, 10) || 1;

    var pricePerPiece = pricePer100 / 100;
    var pricePerBox = pricePerPiece * boxQty;

    var pieceEl = box.querySelector(".js-piece-price");
    var hundredEl = box.querySelector(".js-hundred-price");
    var boxEl = box.querySelector(".js-box-price");
    var qtyEl = box.querySelector(".js-box-qty-text");

    if (pieceEl) pieceEl.textContent = formatDaCurrency(pricePerPiece);
    if (hundredEl) hundredEl.textContent = formatDaCurrency(pricePer100);
    if (boxEl) boxEl.textContent = formatDaCurrency(pricePerBox);
    if (qtyEl) qtyEl.textContent = formatDaInteger(boxQty) + " STK PR./KASSE";
})();

    // highlight current day on opeining hours
    $(document).ready(function() {
    var day = new Date().getDay() - 1;
        $('.opening-hours tr').eq(day < 0 ? 6 : day).addClass('today');



    });



$.fn.dataTable.ext.search.push(
    function (settings, data, dataIndex) { //This is working
        if(settings.nTable.id !== 'example') {
            return true;
        }
        var min = parseFloat($('#hmin').val().replace(',', '.'));
        var max = parseFloat($('#hmax').val().replace(',', '.'));
        var age = parseFloat(data[5].replace(',', '.')) || 0; // us

        if ((isNaN(min) && isNaN(max)) ||
            (isNaN(min) && age <= max) ||
            (min <= age && isNaN(max)) ||
            (min <= age && age <= max)) {
            return true;
        }
        return false;
    }
);



$(document).ready(function () {
    var table1 = $('#example').DataTable({
        "responsive": true,
        "language": {
            "sProcessing": "Henter...",
            "sLengthMenu": "Vis _MENU_ linjer",
            "sZeroRecords": "Ingen linjer matcher s&oslash;gningen",
            "sInfo": "Viser _START_ til _END_ af _TOTAL_ linjer",
            "sInfoEmpty": "Viser 0 til 0 af 0 linjer",
            "sInfoFiltered": "(filtreret fra _MAX_ linjer)",
            "sInfoPostFix": "",
            "sSearch": "S&oslash;g norm:",
            "sUrl": "",
            "oPaginate": {
                "sFirst": "F&oslash;rste",
                "sPrevious": "Forrige",
                "sNext": "N&aelig;ste",
                "sLast": "Sidste"
            }
        },
        "ajax": "/themes/Bolte/content/data/data.txt"

    });





    // Event listener to the two range filtering inputs to redraw on input
    $('#d1min, #d1max, #d2min, #d2max, #hmin, #hmax').keyup(function () {
        table1.draw();
    });
});


$(document).ready(function () {
    var table1 = $('#moetrik-haardheder').DataTable({
        "responsive": true,
        "language": {
            "sProcessing": "Henter...",
            "sLengthMenu": "Vis _MENU_ linjer",
            "sZeroRecords": "Ingen linjer matcher s&oslash;gningen",
            "sInfo": "Viser _START_ til _END_ af _TOTAL_ linjer",
            "sInfoEmpty": "Viser 0 til 0 af 0 linjer",
            "sInfoFiltered": "(filtreret fra _MAX_ linjer)",
            "sInfoPostFix": "",
            "sSearch": "S&oslash;g norm:",
            "sUrl": "",
            "oPaginate": {
                "sFirst": "F&oslash;rste",
                "sPrevious": "Forrige",
                "sNext": "N&aelig;ste",
                "sLast": "Sidste"
            }
        },
        "ajax": "/themes/Bolte/content/data/moetrik-hardness.txt"

    });





    // Event listener to the two range filtering inputs to redraw on input
    $('#d1min, #d1max, #d2min, #d2max, #hmin, #hmax').keyup(function () {
        table1.draw();
    });
});

$(document).ready(function () {
    var table1 = $('#unc-unf').DataTable({
        "responsive": true,
        "language": {
            "sProcessing": "Henter...",
            "sLengthMenu": "Vis _MENU_ linjer",
            "sZeroRecords": "Ingen linjer matcher s&oslash;gningen",
            "sInfo": "Viser _START_ til _END_ af _TOTAL_ linjer",
            "sInfoEmpty": "Viser 0 til 0 af 0 linjer",
            "sInfoFiltered": "(filtreret fra _MAX_ linjer)",
            "sInfoPostFix": "",
            "sSearch": "S&oslash;g norm:",
            "sUrl": "",
            "oPaginate": {
                "sFirst": "F&oslash;rste",
                "sPrevious": "Forrige",
                "sNext": "N&aelig;ste",
                "sLast": "Sidste"
            }
        },
        "ajax": "/themes/Bolte/content/data/unc-unf.txt"

    });





    // Event listener to the two range filtering inputs to redraw on input
    $('#d1min, #d1max, #d2min, #d2max, #hmin, #hmax').keyup(function () {
        table1.draw();
    });
});


$(document).ready(function () {
    var table = $('#hardness').DataTable({
        "responsive": true,
        "order": [],

        "language": {
            "sProcessing": "Henter...",
            "sLengthMenu": "Vis _MENU_ linjer",
            "sZeroRecords": "Ingen linjer matcher s&oslash;gningen",
            "sInfo": "Viser _START_ til _END_ af _TOTAL_ linjer",
            "sInfoEmpty": "Viser 0 til 0 af 0 linjer",
            "sInfoFiltered": "(filtreret fra _MAX_ linjer)",
            "sInfoPostFix": "",
            "sSearch": "S&oslash;g i tabellen:",
            "sUrl": "",
            "oPaginate": {
                "sFirst": "F&oslash;rste",
                "sPrevious": "Forrige",
                "sNext": "N&aelig;ste",
                "sLast": "Sidste"
            }
        },
        "ajax": "/themes/Bolte/content/data/hardness.txt"

    });





    // Event listener to the two range filtering inputs to redraw on input
    $('#hrc, #rockwell, #hrb, #hrf, #hv, #hmax').keyup(function () {
        table.draw();
    });
});


$(document).ready(function () {
    var table = $('#mekaniske-egenskaber').DataTable({
        "responsive": true,
        "order": [],
        "aoColumns": [
            {"sWidth": "45%"},
            { "sWidth": "5%"},
             { "sWidth": "5%" },
            { "sWidth": "5%" },
            { "sWidth": "5%" },
            { "sWidth": "5%" },
            { "sWidth": "5%" },
            { "sWidth": "5%" },
            { "sWidth": "5%" },
            { "sWidth": "5%" },
            { "sWidth": "5%" },
            { "sWidth": "5%" }

        ],
        'rowsGroup': [2],
            "language": {
            "sProcessing": "Henter...",
            "sLengthMenu": "Vis _MENU_ linjer",
            "sZeroRecords": "Ingen linjer matcher s&oslash;gningen",
            "sInfo": "Viser _START_ til _END_ af _TOTAL_ linjer",
            "sInfoEmpty": "Viser 0 til 0 af 0 linjer",
            "sInfoFiltered": "(filtreret fra _MAX_ linjer)",
            "sInfoPostFix": "",
            "sSearch": "S&oslash;g i tabellen",
            "sUrl": "",
            "oPaginate": {
                "sFirst": "F&oslash;rste",
                "sPrevious": "Forrige",
                "sNext": "N&aelig;ste",
                "sLast": "Sidste"
            }
        },
        "ajax": "/themes/Bolte/content/data/mekaniske-egenskaber.txt"

    });





    // Event listener to the two range filtering inputs to redraw on input
    $('#hrc, #rockwell, #hrb, #hrf, #hv, #hmax').keyup(function () {
        table.draw();
    });
});

$(document).ready(function () {
    var table = $('#hardness-bumax').DataTable({
        "responsive": true,
        "order": [],

        "language": {
            "sProcessing": "Henter...",
            "sLengthMenu": "Vis _MENU_ linjer",
            "sZeroRecords": "Ingen linjer matcher s&oslash;gningen",
            "sInfo": "Viser _START_ til _END_ af _TOTAL_ linjer",
            "sInfoEmpty": "Viser 0 til 0 af 0 linjer",
            "sInfoFiltered": "(filtreret fra _MAX_ linjer)",
            "sInfoPostFix": "",
            "sSearch": "S&oslash;g i tabellen:",
            "sUrl": "",
            "oPaginate": {
                "sFirst": "F&oslash;rste",
                "sPrevious": "Forrige",
                "sNext": "N&aelig;ste",
                "sLast": "Sidste"
            }
        },
        "ajax": "/themes/Bolte/content/data/hardness-bumax.txt"

    });





    // Event listener to the two range filtering inputs to redraw on input
    $('#hrc, #rockwell, #hrb, #hrf, #hv, #hmax').keyup(function () {
        table.draw();
    });
});

$(document).ready(function () {
    var table = $('#moment').DataTable({
        "responsive": true,
        "order": [],

        "language": {
            "sProcessing": "Henter...",
            "sLengthMenu": "Vis _MENU_ linjer",
            "sZeroRecords": "Ingen linjer matcher s&oslash;gningen",
            "sInfo": "Viser _START_ til _END_ af _TOTAL_ linjer",
            "sInfoEmpty": "Viser 0 til 0 af 0 linjer",
            "sInfoFiltered": "(filtreret fra _MAX_ linjer)",
            "sInfoPostFix": "",
            "sSearch": "S&oslash;g i tabellen:",
            "sUrl": "",
            "oPaginate": {
                "sFirst": "F&oslash;rste",
                "sPrevious": "Forrige",
                "sNext": "N&aelig;ste",
                "sLast": "Sidste"
            }
        },
        "ajax": "/themes/Bolte/content/data/moment.txt"

    });





    // Event listener to the two range filtering inputs to redraw on input
    $('#hrc, #rockwell, #hrb, #hrf, #hv, #hmax').keyup(function () {
        table.draw();
    });
});

$(document).ready(function () {
    var table = $('#moment-unc-unf').DataTable({
        "responsive": true,
        "order": [],

        "language": {
            "sProcessing": "Henter...",
            "sLengthMenu": "Vis _MENU_ linjer",
            "sZeroRecords": "Ingen linjer matcher s&oslash;gningen",
            "sInfo": "Viser _START_ til _END_ af _TOTAL_ linjer",
            "sInfoEmpty": "Viser 0 til 0 af 0 linjer",
            "sInfoFiltered": "(filtreret fra _MAX_ linjer)",
            "sInfoPostFix": "",
            "sSearch": "S&oslash;g i tabellen:",
            "sUrl": "",
            "oPaginate": {
                "sFirst": "F&oslash;rste",
                "sPrevious": "Forrige",
                "sNext": "N&aelig;ste",
                "sLast": "Sidste"
            }
        },
        "ajax": "/themes/Bolte/content/data/moment-unc.txt"

    });





    // Event listener to the two range filtering inputs to redraw on input
    $('#hrc, #rockwell, #hrb, #hrf, #hv, #hmax').keyup(function () {
        table.draw();
    });
});

$(document).ready(function () {
    var table = $('#moment-din-2510').DataTable({
        "responsive": true,
        "order": [],

        "language": {
            "sProcessing": "Henter...",
            "sLengthMenu": "Vis _MENU_ linjer",
            "sZeroRecords": "Ingen linjer matcher s&oslash;gningen",
            "sInfo": "Viser _START_ til _END_ af _TOTAL_ linjer",
            "sInfoEmpty": "Viser 0 til 0 af 0 linjer",
            "sInfoFiltered": "(filtreret fra _MAX_ linjer)",
            "sInfoPostFix": "",
            "sSearch": "S&oslash;g i tabellen:",
            "sUrl": "",
            "oPaginate": {
                "sFirst": "F&oslash;rste",
                "sPrevious": "Forrige",
                "sNext": "N&aelig;ste",
                "sLast": "Sidste"
            }
        },
        "ajax": "/themes/Bolte/content/data/moment-din-2510.txt"

    });





    // Event listener to the two range filtering inputs to redraw on input
    $('#hrc, #rockwell, #hrb, #hrf, #hv, #hmax').keyup(function () {
        table.draw();
    });
});

$(document).ready(function () {
    var table = $('#moment-25CrMo4').DataTable({
        "responsive": true,
        "order": [],

        "language": {
            "sProcessing": "Henter...",
            "sLengthMenu": "Vis _MENU_ linjer",
            "sZeroRecords": "Ingen linjer matcher s&oslash;gningen",
            "sInfo": "Viser _START_ til _END_ af _TOTAL_ linjer",
            "sInfoEmpty": "Viser 0 til 0 af 0 linjer",
            "sInfoFiltered": "(filtreret fra _MAX_ linjer)",
            "sInfoPostFix": "",
            "sSearch": "S&oslash;g i tabellen:",
            "sUrl": "",
            "oPaginate": {
                "sFirst": "F&oslash;rste",
                "sPrevious": "Forrige",
                "sNext": "N&aelig;ste",
                "sLast": "Sidste"
            }
        },
        "ajax": "/themes/Bolte/content/data/moment-25CrMo4.txt"

    });





    // Event listener to the two range filtering inputs to redraw on input
    $('#hrc, #rockwell, #hrb, #hrf, #hv, #hmax').keyup(function () {
        table.draw();
    });
});

$(document).ready(function () {
    var table = $('#moment-din-912').DataTable({
        "responsive": true,
        "order": [],

        "language": {
            "sProcessing": "Henter...",
            "sLengthMenu": "Vis _MENU_ linjer",
            "sZeroRecords": "Ingen linjer matcher s&oslash;gningen",
            "sInfo": "Viser _START_ til _END_ af _TOTAL_ linjer",
            "sInfoEmpty": "Viser 0 til 0 af 0 linjer",
            "sInfoFiltered": "(filtreret fra _MAX_ linjer)",
            "sInfoPostFix": "",
            "sSearch": "S&oslash;g i tabellen:",
            "sUrl": "",
            "oPaginate": {
                "sFirst": "F&oslash;rste",
                "sPrevious": "Forrige",
                "sNext": "N&aelig;ste",
                "sLast": "Sidste"
            }
        },
        "ajax": "/themes/Bolte/content/data/moment-din-912.txt"

    });





    // Event listener to the two range filtering inputs to redraw on input
    $('#hrc, #rockwell, #hrb, #hrf, #hv, #hmax').keyup(function () {
        table.draw();
    });
});

$(document).ready(function () {
    var table = $('#moment-nordlock').DataTable({
        "responsive": true,
        "order": [],

        "language": {
            "sProcessing": "Henter...",
            "sLengthMenu": "Vis _MENU_ linjer",
            "sZeroRecords": "Ingen linjer matcher s&oslash;gningen",
            "sInfo": "Viser _START_ til _END_ af _TOTAL_ linjer",
            "sInfoEmpty": "Viser 0 til 0 af 0 linjer",
            "sInfoFiltered": "(filtreret fra _MAX_ linjer)",
            "sInfoPostFix": "",
            "sSearch": "S&oslash;g i tabellen:",
            "sUrl": "",
            "oPaginate": {
                "sFirst": "F&oslash;rste",
                "sPrevious": "Forrige",
                "sNext": "N&aelig;ste",
                "sLast": "Sidste"
            }
        },
        "ajax": "/themes/Bolte/content/data/moment-nordlock.txt"

    });





    // Event listener to the two range filtering inputs to redraw on input
    $('#hrc, #rockwell, #hrb, #hrf, #hv, #hmax').keyup(function () {
        table.draw();
    });
});

$(document).ready(function () {
    var table = $('#moment-en-14399').DataTable({
        "responsive": true,
        "order": [],

        "language": {
            "sProcessing": "Henter...",
            "sLengthMenu": "Vis _MENU_ linjer",
            "sZeroRecords": "Ingen linjer matcher s&oslash;gningen",
            "sInfo": "Viser _START_ til _END_ af _TOTAL_ linjer",
            "sInfoEmpty": "Viser 0 til 0 af 0 linjer",
            "sInfoFiltered": "(filtreret fra _MAX_ linjer)",
            "sInfoPostFix": "",
            "sSearch": "S&oslash;g i tabellen:",
            "sUrl": "",
            "oPaginate": {
                "sFirst": "F&oslash;rste",
                "sPrevious": "Forrige",
                "sNext": "N&aelig;ste",
                "sLast": "Sidste"
            }
        },
        "ajax": "/themes/Bolte/content/data/moment-en-14399.txt"

    });





    // Event listener to the two range filtering inputs to redraw on input
    $('#hrc, #rockwell, #hrb, #hrf, #hv, #hmax').keyup(function () {
        table.draw();
    });
});

$(document).ready(function () {
    var table = $('#moment-rustfri').DataTable({
        "responsive": true,
        "order": [],

        "language": {
            "sProcessing": "Henter...",
            "sLengthMenu": "Vis _MENU_ linjer",
            "sZeroRecords": "Ingen linjer matcher s&oslash;gningen",
            "sInfo": "Viser _START_ til _END_ af _TOTAL_ linjer",
            "sInfoEmpty": "Viser 0 til 0 af 0 linjer",
            "sInfoFiltered": "(filtreret fra _MAX_ linjer)",
            "sInfoPostFix": "",
            "sSearch": "S&oslash;g i tabellen:",
            "sUrl": "",
            "oPaginate": {
                "sFirst": "F&oslash;rste",
                "sPrevious": "Forrige",
                "sNext": "N&aelig;ste",
                "sLast": "Sidste"
            }
        },
        "ajax": "/themes/Bolte/content/data/moment-rustfri.txt"

    });





    // Event listener to the two range filtering inputs to redraw on input
    $('#hrc, #rockwell, #hrb, #hrf, #hv, #hmax').keyup(function () {
        table.draw();
    });
});

$(document).ready(function () {
    var table = $('#moment-bumax').DataTable({
        "responsive": true,
        "order": [],

        "language": {
            "sProcessing": "Henter...",
            "sLengthMenu": "Vis _MENU_ linjer",
            "sZeroRecords": "Ingen linjer matcher s&oslash;gningen",
            "sInfo": "Viser _START_ til _END_ af _TOTAL_ linjer",
            "sInfoEmpty": "Viser 0 til 0 af 0 linjer",
            "sInfoFiltered": "(filtreret fra _MAX_ linjer)",
            "sInfoPostFix": "",
            "sSearch": "S&oslash;g i tabellen:",
            "sUrl": "",
            "oPaginate": {
                "sFirst": "F&oslash;rste",
                "sPrevious": "Forrige",
                "sNext": "N&aelig;ste",
                "sLast": "Sidste"
            }
        },
        "ajax": "/themes/Bolte/content/data/moment-bumax.txt"

    });





    // Event listener to the two range filtering inputs to redraw on input
    $('#hrc, #rockwell, #hrb, #hrf, #hv, #hmax').keyup(function () {
        table.draw();
    });
});

$(document).ready(function () {
    var table = $('#moment-messing').DataTable({
        "responsive": true,
        "order": [],

        "language": {
            "sProcessing": "Henter...",
            "sLengthMenu": "Vis _MENU_ linjer",
            "sZeroRecords": "Ingen linjer matcher s&oslash;gningen",
            "sInfo": "Viser _START_ til _END_ af _TOTAL_ linjer",
            "sInfoEmpty": "Viser 0 til 0 af 0 linjer",
            "sInfoFiltered": "(filtreret fra _MAX_ linjer)",
            "sInfoPostFix": "",
            "sSearch": "S&oslash;g i tabellen:",
            "sUrl": "",
            "oPaginate": {
                "sFirst": "F&oslash;rste",
                "sPrevious": "Forrige",
                "sNext": "N&aelig;ste",
                "sLast": "Sidste"
            }
        },
        "ajax": "/themes/Bolte/content/data/moment-messing.txt"

    });





    // Event listener to the two range filtering inputs to redraw on input
    $('#hrc, #rockwell, #hrb, #hrf, #hv, #hmax').keyup(function () {
        table.draw();
    });
});

$(document).ready(function () {
    var table = $('#moment-polyamid').DataTable({
        "responsive": true,
        "order": [],


        "language": {
            "sProcessing": "Henter...",
            "sLengthMenu": "Vis _MENU_ linjer",
            "sZeroRecords": "Ingen linjer matcher s&oslash;gningen",
            "sInfo": "Viser _START_ til _END_ af _TOTAL_ linjer",
            "sInfoEmpty": "Viser 0 til 0 af 0 linjer",
            "sInfoFiltered": "(filtreret fra _MAX_ linjer)",
            "sInfoPostFix": "",
            "sSearch": "S&oslash;g i tabellen:",
            "sUrl": "",
            "oPaginate": {
                "sFirst": "F&oslash;rste",
                "sPrevious": "Forrige",
                "sNext": "N&aelig;ste",
                "sLast": "Sidste"
            }
        },
        "ajax": "/themes/Bolte/content/data/moment-polyamid.txt"

    });





    // Event listener to the two range filtering inputs to redraw on input
    $('#hrc, #rockwell, #hrb, #hrf, #hv, #hmax').keyup(function () {
        table.draw();
    });
});

$(document).ready(function () {
    var table = $('#rustfri-komposition').DataTable({
        "responsive": true,
        "order": [],


        "language": {
            "sProcessing": "Henter...",
            "sLengthMenu": "Vis _MENU_ linjer",
            "sZeroRecords": "Ingen linjer matcher s&oslash;gningen",
            "sInfo": "Viser _START_ til _END_ af _TOTAL_ linjer",
            "sInfoEmpty": "Viser 0 til 0 af 0 linjer",
            "sInfoFiltered": "(filtreret fra _MAX_ linjer)",
            "sInfoPostFix": "",
            "sSearch": "S&oslash;g",
            "sUrl": "",
            "oPaginate": {
                "sFirst": "F&oslash;rste",
                "sPrevious": "Forrige",
                "sNext": "N&aelig;ste",
                "sLast": "Sidste"
            }
        },
        "ajax": "/themes/Bolte/content/data/rustfri-komposition.txt"

    });

    // DOKUMENTATIONSPAKKE addons (checkout order summary)
    // Persist each per-line checkbox (3.1 / 3.2 / MT-MPI / full traceability) to the server,
    // keyed by its data-flag. Only the 3.1 certificate carries a fee, so only "cert31" needs
    // the order totals refreshed; the other three are boolean only (their checked state is
    // already reflected client-side via ng-model).
    $(document).on("change", ".addon-option input[type='checkbox'][data-flag]", function () {

        var el = this;

        // cart item id (data attribute is robust even if Angular debug info is disabled)
        var sciId = parseInt($(el).attr("data-sci-id"), 10);
        if (!sciId && typeof angular !== "undefined") {
            var s = angular.element(el).scope();
            if (s && s.cartItem) sciId = s.cartItem.id;
        }
        var flag = $(el).attr("data-flag");
        if (!sciId || !flag) return;

        $.post("/BolteTheme/SaveLineFlag", { shoppingCartItemId: sciId, flag: flag, requested: el.checked })
            .done(function () {

                // Only the 3.1 certificate changes the order total. For the others, persisting
                // is enough (no totals refresh needed).
                if (flag !== "cert31") return;

                // Refresh ONLY the order total (where the 100 kr/line certificate fee shows).
                // We intentionally broadcast "resetOrderTotalData" rather than
                // "orderSummaryContextChanged": the latter also re-fetches and re-renders the
                // whole cart item list, which makes the cart flicker/jump on every tick.
                // "resetOrderTotalData" re-fetches the totals from the server only, leaving the
                // cart items (and the checkbox the user just clicked) untouched.
                // NOTE: setting cartItem.updated = true does NOT trigger any refresh in this build.
                if (typeof angular === "undefined") { window.location.reload(); return; }

                var appEl = document.querySelector("[ng-app],[data-ng-app]") || document.body;
                var injector = angular.element(appEl).injector && angular.element(appEl).injector();
                if (!injector) { window.location.reload(); return; }

                var $rootScope = injector.get("$rootScope");
                $rootScope.$broadcast("resetOrderTotalData");
                $rootScope.$applyAsync();
            });
    });





    // Event listener to the two range filtering inputs to redraw on input
    $('#hrc, #rockwell, #hrb, #hrf, #hv, #hmax').keyup(function () {
        table.draw();
    });
});
