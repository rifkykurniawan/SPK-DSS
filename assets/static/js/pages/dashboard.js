document.addEventListener("DOMContentLoaded", async function () {
    var criteriaApi = window.ArasCriteriaApi;
    var kurirApi = window.ArasKurirApi;
    var dataApi = window.ArasDataMentahApi;

    if (!criteriaApi || !kurirApi || !dataApi) {
        return;
    }

    var alertEl = document.getElementById("dashboard-weight-alert");
    var apiAlertEl = document.getElementById("dashboard-api-alert");
    var chartEl = document.getElementById("chart-criteria-weight");
    var chartInstance = null;

    function formatNumber(value) {
        var number = Number(value);
        if (!Number.isFinite(number)) {
            return "0";
        }
        return Number.isInteger(number) ? String(number) : String(Math.round(number * 100) / 100);
    }

    function sortByKode(list) {
        return list.slice().sort(function (a, b) {
            return String(a.kode).localeCompare(String(b.kode), undefined, {
                numeric: true,
                sensitivity: "base"
            });
        });
    }

    function totalBobot(list) {
        var total = list.reduce(function (sum, item) {
            return sum + Number(item.bobot || 0);
        }, 0);
        return Math.round(total * 100) / 100;
    }

    function setWeightAlert(className, message) {
        if (!alertEl) {
            return;
        }
        alertEl.className = className;
        alertEl.textContent = message;
    }

    function setApiAlert(message) {
        if (!apiAlertEl) {
            return;
        }
        if (message) {
            apiAlertEl.className = "alert alert-danger";
            apiAlertEl.textContent = message;
            apiAlertEl.classList.remove("d-none");
        } else {
            apiAlertEl.className = "alert alert-danger d-none";
            apiAlertEl.textContent = "";
        }
    }

    function renderStats(criteriaList, kurirList, rawRows, total) {
        var totalEl = document.getElementById("stat-total-kriteria");
        var kurirEl = document.getElementById("stat-total-kurir");
        var rawEl = document.getElementById("stat-total-data-mentah");
        var bobotEl = document.getElementById("stat-total-bobot");

        if (totalEl) totalEl.textContent = criteriaList.length;
        if (kurirEl) kurirEl.textContent = kurirList.length;
        if (rawEl) rawEl.textContent = rawRows.length;
        if (bobotEl) bobotEl.textContent = formatNumber(total) + "%";
    }

    function renderChart(criteria) {
        if (!chartEl || typeof ApexCharts === "undefined") {
            return;
        }

        if (chartInstance) {
            chartInstance.destroy();
            chartInstance = null;
        }

        var options = {
            chart: {
                type: "bar",
                height: 320,
                toolbar: { show: false }
            },
            series: [
                {
                    name: "Bobot",
                    data: criteria.map(function (item) {
                        return Number(item.bobot);
                    })
                }
            ],
            colors: ["#435ebe"],
            plotOptions: {
                bar: {
                    borderRadius: 6,
                    columnWidth: "45%"
                }
            },
            dataLabels: {
                enabled: true,
                formatter: function (value) {
                    return formatNumber(value) + "%";
                }
            },
            xaxis: {
                categories: criteria.map(function (item) {
                    return item.kode;
                })
            },
            yaxis: {
                min: 0,
                max: 100,
                labels: {
                    formatter: function (value) {
                        return formatNumber(value) + "%";
                    }
                }
            },
            grid: {
                borderColor: "#e9ecef"
            },
            noData: {
                text: "Belum ada data kriteria"
            }
        };

        chartInstance = new ApexCharts(chartEl, options);
        chartInstance.render();
    }

    var errors = [];

    function capture(promise) {
        return promise.catch(function (error) {
            errors.push(error);
            return { data: [] };
        });
    }

    setWeightAlert("alert alert-info", "Memuat data dashboard dari database...");

    var responses = await Promise.all([
        capture(criteriaApi.list()),
        capture(kurirApi.list()),
        capture(dataApi.list())
    ]);

    var criteriaResponse = responses[0];
    var kurirResponse = responses[1];
    var dataResponse = responses[2];

    var criteriaList = sortByKode(
        Array.isArray(criteriaResponse && criteriaResponse.data) ? criteriaResponse.data : []
    );
    var kurirList = Array.isArray(kurirResponse && kurirResponse.data) ? kurirResponse.data : [];
    var rawRows = Array.isArray(dataResponse && dataResponse.data) ? dataResponse.data : [];

    var total = totalBobot(criteriaList);
    renderStats(criteriaList, kurirList, rawRows, total);
    renderChart(criteriaList);

    if (criteriaList.length === 0) {
        setWeightAlert(
            "alert alert-info",
            "Belum ada kriteria di database. Tambahkan pada menu Data Kriteria."
        );
    } else if (Math.abs(total - 100) > 0.001) {
        setWeightAlert(
            "alert alert-warning",
            "Total bobot saat ini " + formatNumber(total) + "%. Total bobot kriteria harus 100%."
        );
    } else {
        setWeightAlert("alert alert-success", "Total bobot kriteria sudah 100% dan valid.");
    }

    if (errors.length > 0) {
        var firstError = errors[0];
        setApiAlert(
            (firstError && firstError.message) || "Sebagian data dashboard gagal dimuat dari database."
        );
    } else {
        setApiAlert("");
    }
});
