document.addEventListener("DOMContentLoaded", function () {
    var store = window.ArasCriteriaStore;
    if (!store) {
        return;
    }

    var criteria = store.sortByKode(store.load());
    var totalBobot = store.totalBobot(criteria);
    var benefitCount = criteria.filter(function (item) {
        return item.jenis === "Benefit";
    }).length;
    var costCount = criteria.length - benefitCount;

    function escapeHtml(value) {
        return String(value == null ? "" : value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    var totalEl = document.getElementById("stat-total-kriteria");
    var benefitEl = document.getElementById("stat-kriteria-benefit");
    var costEl = document.getElementById("stat-kriteria-cost");
    var bobotEl = document.getElementById("stat-total-bobot");

    if (totalEl) totalEl.textContent = criteria.length;
    if (benefitEl) benefitEl.textContent = benefitCount;
    if (costEl) costEl.textContent = costCount;
    if (bobotEl) bobotEl.textContent = store.formatNumber(totalBobot) + "%";

    var alertEl = document.getElementById("dashboard-weight-alert");
    if (alertEl) {
        if (criteria.length === 0) {
            alertEl.className = "alert alert-info";
            alertEl.textContent = "Belum ada kriteria. Tambahkan kriteria pada menu Data Kriteria.";
        } else if (Math.abs(totalBobot - 100) > 0.001) {
            alertEl.className = "alert alert-warning";
            alertEl.textContent =
                "Total bobot saat ini " +
                store.formatNumber(totalBobot) +
                "%. Total bobot kriteria harus 100%.";
        } else {
            alertEl.className = "alert alert-success";
            alertEl.textContent = "Total bobot kriteria sudah 100% dan valid.";
        }
    }

    var tableBody = document.getElementById("dashboard-criteria-body");
    var emptyState = document.getElementById("dashboard-criteria-empty");
    if (tableBody) {
        if (criteria.length === 0) {
            tableBody.innerHTML = "";
            if (emptyState) emptyState.classList.remove("d-none");
        } else {
            if (emptyState) emptyState.classList.add("d-none");
            tableBody.innerHTML = criteria
                .map(function (item) {
                    var badgeClass = item.jenis === "Cost" ? "bg-light-danger text-danger" : "bg-light-success text-success";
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
                        store.formatNumber(item.bobot) +
                        "%</td>" +
                        "</tr>"
                    );
                })
                .join("");
        }
    }

    var chartEl = document.getElementById("chart-criteria-weight");
    if (chartEl && typeof ApexCharts !== "undefined") {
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
                    return store.formatNumber(value) + "%";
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
                        return store.formatNumber(value) + "%";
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

        var chart = new ApexCharts(chartEl, options);
        chart.render();
    }
});
