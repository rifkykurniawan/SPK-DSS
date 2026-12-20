document.addEventListener("DOMContentLoaded", function () {
    var kurirApi = window.ArasKurirApi;
    var dataApi = window.ArasDataMentahApi;
    if (!kurirApi || !dataApi) {
        return;
    }

    var form = document.getElementById("data-mentah-form");
    var formAlert = document.getElementById("data-mentah-form-alert");
    var listAlert = document.getElementById("data-mentah-list-alert");
    var kurirSelect = document.getElementById("field-kurir");
    var btnSave = document.getElementById("btn-save-data-mentah");
    var tableBody = document.getElementById("data-mentah-table-body");
    var emptyState = document.getElementById("data-mentah-empty-state");
    var countBadge = document.getElementById("data-mentah-count-badge");

    var valueFields = ["c1", "c2", "c3", "c4", "c5", "c6", "c7"];
    var percentFields = ["c1", "c2", "c6"];
    var fieldLabels = {
        c1: "C1 (Absensi)",
        c2: "C2 (TTD Jam 12.00)",
        c3: "C3 (Suskes)",
        c4: "C4 (Pickup)",
        c5: "C5 (Pelatihan)",
        c6: "C6 (QR)",
        c7: "C7 (Retur)"
    };

    var fields = {
        kurir_id: kurirSelect
    };

    valueFields.forEach(function (name) {
        fields[name] = document.getElementById("field-" + name);
    });

    var dataList = [];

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

    function formatDateTime(value) {
        if (!value) {
            return "-";
        }
        var date = new Date(String(value).replace(" ", "T"));
        if (isNaN(date.getTime())) {
            return String(value);
        }
        return date.toLocaleString("id-ID", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    }

    function showAlert(element, type, message) {
        if (!element) {
            return;
        }
        element.className = "alert alert-" + type;
        element.textContent = message;
        element.classList.remove("d-none");
    }

    function hideAlert(element) {
        if (!element) {
            return;
        }
        element.className = "alert alert-danger d-none";
        element.textContent = "";
    }

    function showToast(title) {
        if (typeof Swal === "undefined") {
            return;
        }
        Swal.fire({
            toast: true,
            position: "top-end",
            icon: "success",
            title: title,
            showConfirmButton: false,
            timer: 2200,
            timerProgressBar: true
        });
    }

    function clearErrors() {
        hideAlert(formAlert);
        Object.keys(fields).forEach(function (name) {
            var field = fields[name];
            if (!field) {
                return;
            }
            field.classList.remove("is-invalid");
            var errorEl = form.querySelector('[data-error-for="' + name + '"]');
            if (errorEl) {
                errorEl.textContent = "";
            }
        });
    }

    function setError(name, message) {
        var field = fields[name];
        if (!field) {
            return;
        }
        field.classList.add("is-invalid");
        var errorEl = form.querySelector('[data-error-for="' + name + '"]');
        if (errorEl) {
            errorEl.textContent = message;
        }
    }

    function getNumberValue(input) {
        if (!input) {
            return NaN;
        }
        var raw = String(input.value || "").replace(",", ".").trim();
        if (raw === "") {
            return NaN;
        }
        return Number(raw);
    }

    function validate() {
        var errors = {};
        var payload = {};

        if (!kurirSelect.value) {
            errors.kurir_id = "Kurir wajib dipilih.";
        } else {
            payload.kurir_id = Number(kurirSelect.value);
        }

        valueFields.forEach(function (name) {
            var number = getNumberValue(fields[name]);
            if (!Number.isFinite(number)) {
                errors[name] = fieldLabels[name] + " wajib diisi dengan angka.";
            } else if (number < 0) {
                errors[name] = fieldLabels[name] + " tidak boleh negatif.";
            } else {
                payload[name] = Math.round(number * 100) / 100;
            }
        });

        return {
            errors: errors,
            payload: payload
        };
    }

    function renderTable() {
        if (countBadge) {
            countBadge.textContent = dataList.length + " data";
        }

        if (dataList.length === 0) {
            tableBody.innerHTML = "";
            emptyState.classList.remove("d-none");
            return;
        }

        emptyState.classList.add("d-none");
        tableBody.innerHTML = dataList
            .map(function (item) {
                var valueCells = valueFields
                    .map(function (field) {
                        var suffix = percentFields.indexOf(field) >= 0 ? "%" : "";
                        return (
                            '<td class="text-end">' +
                            escapeHtml(formatNumber(item[field])) +
                            suffix +
                            "</td>"
                        );
                    })
                    .join("");

                return (
                    "<tr>" +
                    '<td class="fw-bold">' +
                    escapeHtml(item.kode_kurir) +
                    "</td>" +
                    "<td>" +
                    escapeHtml(item.nama_kurir) +
                    "</td>" +
                    valueCells +
                    '<td class="text-nowrap">' +
                    escapeHtml(formatDateTime(item.created_at)) +
                    "</td>" +
                    "</tr>"
                );
            })
            .join("");
    }

    function renderLoading() {
        if (emptyState) {
            emptyState.classList.add("d-none");
        }
        if (tableBody) {
            tableBody.innerHTML =
                '<tr><td colspan="10" class="text-center text-muted py-4">' +
                '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>' +
                "Memuat data mentah dari database..." +
                "</td></tr>";
        }
    }

    async function loadKurirOptions() {
        try {
            var response = await kurirApi.list();
            var list = Array.isArray(response && response.data) ? response.data : [];

            kurirSelect.innerHTML = '<option value="">Pilih Kurir</option>';
            if (list.length === 0) {
                kurirSelect.innerHTML = '<option value="">Belum ada data kurir</option>';
                showAlert(
                    formAlert,
                    "warning",
                    "Belum ada data kurir. Tambahkan data kurir terlebih dahulu pada menu Data Kurir."
                );
                return;
            }

            list.forEach(function (item) {
                var option = document.createElement("option");
                option.value = String(item.id);
                option.textContent = item.kode + " - " + item.nama;
                kurirSelect.appendChild(option);
            });
        } catch (error) {
            kurirSelect.innerHTML = '<option value="">Gagal memuat data kurir</option>';
            showAlert(
                formAlert,
                "danger",
                (error && error.message) || "Gagal memuat data kurir."
            );
        }
    }

    async function loadDataMentah() {
        hideAlert(listAlert);
        renderLoading();

        try {
            var response = await dataApi.list();
            dataList = Array.isArray(response && response.data) ? response.data : [];
            renderTable();
        } catch (error) {
            dataList = [];
            renderTable();
            tableBody.innerHTML = "";
            emptyState.classList.add("d-none");
            showAlert(
                listAlert,
                "danger",
                (error && error.message) || "Gagal memuat data mentah dari database."
            );
        }
    }

    form.addEventListener("submit", async function (event) {
        event.preventDefault();
        clearErrors();

        var result = validate();
        var errorNames = Object.keys(result.errors);

        if (errorNames.length > 0) {
            errorNames.forEach(function (name) {
                setError(name, result.errors[name]);
            });
            showAlert(formAlert, "danger", "Periksa kembali data yang diisi.");
            return;
        }

        var originalHtml = btnSave.innerHTML;
        btnSave.disabled = true;
        btnSave.textContent = "Menyimpan...";

        try {
            var response = await dataApi.create(result.payload);
            showToast((response && response.message) || "Data mentah berhasil disimpan.");

            valueFields.forEach(function (name) {
                fields[name].value = "";
                fields[name].classList.remove("is-invalid");
                var errorEl = form.querySelector('[data-error-for="' + name + '"]');
                if (errorEl) {
                    errorEl.textContent = "";
                }
            });

            await loadDataMentah();
            fields.c1.focus();
        } catch (error) {
            var fieldsErrors = error && error.fields ? error.fields : {};
            Object.keys(fieldsErrors).forEach(function (name) {
                if (fieldsErrors[name]) {
                    setError(name, fieldsErrors[name]);
                }
            });
            showAlert(
                formAlert,
                "danger",
                (error && error.message) || "Gagal menyimpan data mentah."
            );
        } finally {
            btnSave.disabled = false;
            btnSave.innerHTML = originalHtml;
        }
    });

    form.addEventListener("reset", function () {
        setTimeout(function () {
            clearErrors();
        }, 0);
    });

    Object.keys(fields).forEach(function (name) {
        var field = fields[name];
        if (!field) {
            return;
        }
        var eventName = name === "kurir_id" ? "change" : "input";
        field.addEventListener(eventName, function () {
            field.classList.remove("is-invalid");
            var errorEl = form.querySelector('[data-error-for="' + name + '"]');
            if (errorEl) {
                errorEl.textContent = "";
            }
            hideAlert(formAlert);
        });
    });

    loadKurirOptions();
    loadDataMentah();
});
