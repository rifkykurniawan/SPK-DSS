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

    var scoreFields = ["c1", "c2", "c3", "c4", "c5", "c6"];
    var conversionRules = {
        c1: [95, 90, 85, 80],
        c2: [95, 90, 85, 80],
        c3: [120, 95, 80, 60],
        c4: [60, 55, 50, 45],
        c5: [10, 9, 8, 7],
        c6: [20, 15, 10, 5]
    };

    function escapeHtml(value) {
        return String(value == null ? "" : value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    function formatNormalized(value) {
        var number = Number(value);
        if (!Number.isFinite(number)) {
            return "0";
        }
        return String(Number(number.toFixed(8)));
    }

    function formatHasilNilai(value) {
        return Number(value || 0).toFixed(9);
    }

    function convertScore(field, value) {
        var thresholds = conversionRules[field];
        var number = Number(value);

        if (!thresholds) {
            return Number.isFinite(number) ? number : 0;
        }
        if (!Number.isFinite(number)) {
            return 1;
        }
        if (number >= thresholds[0]) {
            return 5;
        }
        if (number >= thresholds[1]) {
            return 4;
        }
        if (number >= thresholds[2]) {
            return 3;
        }
        if (number >= thresholds[3]) {
            return 2;
        }
        return 1;
    }

    function computeRanking(criteria, rows) {
        if (!rows.length) {
            return [];
        }

        var weights = {
            c1: 20,
            c2: 20,
            c3: 20,
            c4: 15,
            c5: 5,
            c6: 10,
            c7: 10
        };
        var c7Benefit = false;

        criteria.forEach(function (item) {
            var key = String(item.kode).toLowerCase();
            if (key === "c7") {
                c7Benefit = String(item.jenis).toLowerCase() === "benefit";
            }
            if (Object.prototype.hasOwnProperty.call(weights, key)) {
                var weight = Number(item.bobot);
                if (Number.isFinite(weight)) {
                    weights[key] = weight;
                }
            }
        });

        var sortedRows = rows.slice().sort(function (a, b) {
            var byKode = String(a.kode_kurir).localeCompare(String(b.kode_kurir), undefined, {
                numeric: true,
                sensitivity: "base"
            });
            if (byKode !== 0) {
                return byKode;
            }
            return Number(a.id) - Number(b.id);
        });

        var c7Values = sortedRows.map(function (item) {
            return Number(item.c7) || 0;
        });
        var optimalC7 = c7Benefit ? Math.max.apply(null, c7Values) : Math.min.apply(null, c7Values);

        var totals = {};
        scoreFields.forEach(function (field) {
            var sum = 5;
            sortedRows.forEach(function (item) {
                sum += convertScore(field, item[field]);
            });
            totals[field] = sum;
        });

        var c7Column = [optimalC7].concat(c7Values);
        var c7Total = 0;
        if (c7Benefit) {
            c7Total = c7Column.reduce(function (total, value) {
                return total + value;
            }, 0);
        } else {
            c7Total = c7Column.reduce(function (total, value) {
                return total + (value !== 0 ? 1 / value : 0);
            }, 0);
        }

        function weightOf(field) {
            var weight = Number(weights[field]);
            return Number.isFinite(weight) ? weight / 100 : 0;
        }

        function normalizeScore(field, value) {
            return totals[field] ? convertScore(field, value) / totals[field] : 0;
        }

        function normalizeC7(value) {
            var number = Number(value) || 0;
            if (!c7Total) {
                return 0;
            }
            if (c7Benefit) {
                return number / c7Total;
            }
            return number !== 0 ? 1 / number / c7Total : 0;
        }

        var optimalNilai = 0;
        scoreFields.forEach(function (field) {
            var normalized = totals[field] ? 5 / totals[field] : 0;
            optimalNilai += normalized * weightOf(field);
        });
        optimalNilai += normalizeC7(optimalC7) * weightOf("c7");

        var entries = sortedRows.map(function (item, index) {
            var nilai = 0;
            scoreFields.forEach(function (field) {
                nilai += normalizeScore(field, item[field]) * weightOf(field);
            });
            nilai += normalizeC7(item.c7) * weightOf("c7");

            return {
                kode: item.kode_kurir,
                nama: item.nama_kurir,
                nilaiSi: nilai,
                utility: optimalNilai ? nilai / optimalNilai : 0,
                order: index
            };
        });

        var sorted = entries.slice().sort(function (a, b) {
            if (Math.abs(b.utility - a.utility) > 1e-12) {
                return b.utility - a.utility;
            }
            return a.order - b.order;
        });

        var currentRank = 1;
        sorted.forEach(function (entry, index) {
            if (index > 0 && Math.abs(entry.utility - sorted[index - 1].utility) > 1e-12) {
                currentRank = index + 1;
            }
            entry.peringkat = currentRank;
        });

        return sorted;
    }

    function renderRanking(ranking) {
        var container = document.getElementById("dashboard-ranking-list");
        var empty = document.getElementById("dashboard-ranking-empty");

        if (!container) {
            return;
        }

        if (!ranking || ranking.length === 0) {
            container.innerHTML = "";
            if (empty) {
                empty.classList.remove("d-none");
            }
            return;
        }

        if (empty) {
            empty.classList.add("d-none");
        }

        container.innerHTML = ranking
            .map(function (item) {
                var percent = Math.max(0, Math.min(100, Number(item.utility) * 100 || 0));
                var badgeClass =
                    item.peringkat === 1
                        ? "bg-warning text-dark"
                        : item.peringkat === 2
                          ? "bg-secondary text-white"
                          : item.peringkat === 3
                            ? "bg-danger text-white"
                            : "bg-light-primary text-primary";
                var borderClass = item.peringkat === 1 ? " border-warning" : "";

                return (
                    '<div class="d-flex align-items-center gap-3 p-3 border rounded-3' +
                    borderClass +
                    '">' +
                    '<div class="rounded-circle d-flex align-items-center justify-content-center fw-bold ' +
                    badgeClass +
                    '" style="width: 44px; height: 44px; flex-shrink: 0;">' +
                    item.peringkat +
                    "</div>" +
                    '<div class="flex-grow-1">' +
                    '<div class="d-flex flex-wrap justify-content-between align-items-start gap-2">' +
                    "<div>" +
                    '<h5 class="mb-1 fw-bold">' +
                    escapeHtml(item.kode) +
                    " - " +
                    escapeHtml(item.nama) +
                    "</h5>" +
                    '<small class="text-muted">Nilai Si: ' +
                    formatHasilNilai(item.nilaiSi) +
                    " · Utilitas Ki: " +
                    formatNormalized(item.utility) +
                    "</small>" +
                    "</div>" +
                    '<div class="text-end">' +
                    '<h5 class="mb-0 fw-bold">' +
                    (item.utility * 100).toFixed(2) +
                    "%</h5>" +
                    '<small class="text-muted">Peringkat ' +
                    item.peringkat +
                    "</small>" +
                    "</div>" +
                    "</div>" +
                    '<div class="progress mt-2" style="height: 8px;">' +
                    '<div class="progress-bar bg-primary" role="progressbar" style="width: ' +
                    percent.toFixed(2) +
                    '%;" aria-valuenow="' +
                    percent.toFixed(2) +
                    '" aria-valuemin="0" aria-valuemax="100"></div>' +
                    "</div>" +
                    "</div>" +
                    "</div>"
                );
            })
            .join("");
    }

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
    renderRanking(computeRanking(criteriaList, rawRows));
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
