document.addEventListener("DOMContentLoaded", async function () {
    var api = window.ArasCriteriaApi;
    if (!api) {
        return;
    }

    var alertEl = document.getElementById("dashboard-weight-alert");
    var tableBody = document.getElementById("dashboard-criteria-body");
    var emptyState = document.getElementById("dashboard-criteria-empty");
    var chartEl = document.getElementById("chart-criteria-weight");
    var chartInstance = null;

    function escapeHtml(value) {
        return String(value == null ? "" : value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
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

    function setAlert(className, message) {
        if (!alertEl) {
            return;
        }
        alertEl.className = className;
        alertEl.textContent = message;
    }

    function totalBobot(list) {
        var total = list.reduce(function (sum, item) {
            return sum + Number(item.bobot || 0);
        }, 0);
        return Math.round(total * 100) / 100;
    }

    function renderStats(criteria, total) {
        var benefitCount = criteria.filter(function (item) {
            return item.jenis === "Benefit";
        }).length;
        var costCount = criteria.length - benefitCount;

        var totalEl = document.getElementById("stat-total-kriteria");
        var benefitEl = document.getElementById("stat-kriteria-benefit");
        var costEl = document.getElementById("stat-kriteria-cost");
        var bobotEl = document.getElementById("stat-total-bobot");

        if (totalEl) totalEl.textContent = criteria.length;
        if (benefitEl) benefitEl.textContent = benefitCount;
        if (costEl) costEl.textContent = costCount;
        if (bobotEl) bobotEl.textContent = formatNumber(total) + "%";
    }

    function renderTable(criteria) {
        if (!tableBody) {
            return;
        }

        if (criteria.length === 0) {
            tableBody.innerHTML = "";
            if (emptyState) emptyState.classList.remove("d-none");
            return;
        }

        if (emptyState) emptyState.classList.add("d-none");
        tableBody.innerHTML = criteria
            .map(function (item) {
                var badgeClass =
                    item.jenis === "Cost" ? "bg-light-danger text-danger" : "bg-light-success text-success";
                return (
                    "<tr>" +
                    '<td class="font-bold">' +
                    escapeHtml(item.kode) +
                    "</td>" +
                    "<td>" +
                    escapeHtml(item.nama) +
                    "</td>" +
                    '<td><span class="badge ' +
                    badgeClass +
                    '">' +
                    escapeHtml(item.jenis) +
                    "</span></td>" +
                    '<td class="text-end font-bold">' +
                    formatNumber(item.bobot) +
                    "%</td>" +
                    "</tr>"
                );
            })
            .join("");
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
                        return item.bobot;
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

    function render(criteria) {
        var total = totalBobot(criteria);
        renderStats(criteria, total);
        renderTable(criteria);

        if (criteria.length === 0) {
            setAlert("alert alert-info", "Belum ada kriteria di database. Tambahkan pada menu Data Kriteria.");
        } else if (Math.abs(total - 100) > 0.001) {
            setAlert(
                "alert alert-warning",
                "Total bobot saat ini " + formatNumber(total) + "%. Total bobot kriteria harus 100%."
            );
        } else {
            setAlert("alert alert-success", "Total bobot kriteria sudah 100% dan valid.");
        }

        renderChart(criteria);
    }

    setAlert("alert alert-info", "Memuat data kriteria dari database...");

    try {
        var response = await api.list();
        var criteria = Array.isArray(response && response.data) ? sortByKode(response.data) : [];
        render(criteria);
    } catch (error) {
        renderStats([], 0);
        renderTable([]);
        if (emptyState) {
            emptyState.textContent = "Data gagal dimuat.";
            emptyState.classList.remove("d-none");
        }
        setAlert(
            "alert alert-danger",
            (error && error.message) || "Gagal memuat data kriteria dari database."
        );
        renderChart([]);
    }
});
