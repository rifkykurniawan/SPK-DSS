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
    var matrixBody = document.getElementById("decision-matrix-body");
    var matrixEmpty = document.getElementById("decision-matrix-empty");
    var normalizedBody = document.getElementById("normalized-matrix-body");
    var normalizedEmpty = document.getElementById("normalized-matrix-empty");

    var editModalEl = document.getElementById("edit-data-mentah-modal");
    var editForm = document.getElementById("edit-data-mentah-form");
    var editFormAlert = document.getElementById("edit-data-mentah-form-alert");
    var editKurirSelect = document.getElementById("edit-field-kurir");
    var btnUpdate = document.getElementById("btn-update-data-mentah");
    var editModal = editModalEl ? new bootstrap.Modal(editModalEl) : null;

    var valueFields = ["c1", "c2", "c3", "c4", "c5", "c6", "c7"];
    var percentFields = ["c1", "c2", "c6"];
    var scoreFields = ["c1", "c2", "c3", "c4", "c5", "c6"];
    var conversionRules = {
        c1: [95, 90, 85, 80],
        c2: [95, 90, 85, 80],
        c3: [120, 95, 80, 60],
        c4: [60, 55, 50, 45],
        c5: [10, 9, 8, 7],
        c6: [20, 15, 10, 5]
    };
    var fieldLabels = {
        c1: "C1 (Absensi)",
        c2: "C2 (TTD Jam 12.00)",
        c3: "C3 (Suskes)",
        c4: "C4 (Pickup)",
        c5: "C5 (Pelatihan)",
        c6: "C6 (QR)",
        c7: "C7 (Retur)"
    };

    function buildFields(prefix) {
        var map = {
            kurir_id: document.getElementById(prefix + "field-kurir")
        };
        valueFields.forEach(function (name) {
            map[name] = document.getElementById(prefix + "field-" + name);
        });
        return map;
    }

    var createFields = buildFields("");
    var editFields = buildFields("edit-");

    var kurirList = [];
    var dataList = [];
    var editingId = null;
    var c7IsBenefit = false;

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

    function formatNormalized(value) {
        var number = Number(value);
        if (!Number.isFinite(number)) {
            return "0";
        }
        return String(Number(number.toFixed(8)));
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

    function showToast(icon, title) {
        if (typeof Swal === "undefined") {
            return;
        }
        Swal.fire({
            toast: true,
            position: "top-end",
            icon: icon,
            title: title,
            showConfirmButton: false,
            timer: 2200,
            timerProgressBar: true
        });
    }

    function clearFormErrors(targetForm, fieldsMap) {
        Object.keys(fieldsMap).forEach(function (name) {
            var field = fieldsMap[name];
            if (!field) {
                return;
            }
            field.classList.remove("is-invalid");
            var errorEl = targetForm.querySelector('[data-error-for="' + name + '"]');
            if (errorEl) {
                errorEl.textContent = "";
            }
        });
    }

    function setFieldError(targetForm, fieldsMap, name, message) {
        var field = fieldsMap[name];
        if (!field) {
            return;
        }
        field.classList.add("is-invalid");
        var errorEl = targetForm.querySelector('[data-error-for="' + name + '"]');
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

    function validateFields(fieldsMap) {
        var errors = {};
        var payload = {};
        var kurirField = fieldsMap.kurir_id;

        if (!kurirField || !kurirField.value) {
            errors.kurir_id = "Kurir wajib dipilih.";
        } else {
            payload.kurir_id = Number(kurirField.value);
        }

        valueFields.forEach(function (name) {
            var number = getNumberValue(fieldsMap[name]);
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

    function populateKurirSelect(selectEl, selectedValue) {
        if (!selectEl) {
            return;
        }

        selectEl.innerHTML = "";
        var placeholder = document.createElement("option");
        placeholder.value = "";
        placeholder.textContent = kurirList.length > 0 ? "Pilih Kurir" : "Belum ada data kurir";
        selectEl.appendChild(placeholder);

        kurirList.forEach(function (item) {
            var option = document.createElement("option");
            option.value = String(item.id);
            option.textContent = item.kode + " - " + item.nama;
            if (
                selectedValue !== undefined &&
                selectedValue !== null &&
                String(selectedValue) === String(item.id)
            ) {
                option.selected = true;
            }
            selectEl.appendChild(option);
        });
    }

    async function loadKurirOptions() {
        try {
            var response = await kurirApi.list();
            kurirList = Array.isArray(response && response.data) ? response.data : [];

            populateKurirSelect(kurirSelect);
            populateKurirSelect(editKurirSelect);

            if (kurirList.length === 0) {
                showAlert(
                    formAlert,
                    "warning",
                    "Belum ada data kurir. Tambahkan data kurir terlebih dahulu pada menu Data Kurir."
                );
            }
        } catch (error) {
            kurirSelect.innerHTML = '<option value="">Gagal memuat data kurir</option>';
            editKurirSelect.innerHTML = '<option value="">Gagal memuat data kurir</option>';
            showAlert(
                formAlert,
                "danger",
                (error && error.message) || "Gagal memuat data kurir."
            );
        }
    }

    function renderTable() {
        if (countBadge) {
            countBadge.textContent = dataList.length + " data";
        }

        if (dataList.length === 0) {
            tableBody.innerHTML = "";
            emptyState.classList.remove("d-none");
            renderMatrix();
            renderNormalizedMatrix();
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
                    '<td class="text-end text-nowrap">' +
                    '<button type="button" class="btn btn-sm btn-outline-primary me-1" data-action="edit" data-id="' +
                    escapeHtml(item.id) +
                    '" title="Edit data mentah">' +
                    '<i class="bi bi-pencil-square"></i> Edit</button>' +
                    '<button type="button" class="btn btn-sm btn-outline-danger" data-action="delete" data-id="' +
                    escapeHtml(item.id) +
                    '" title="Hapus data mentah">' +
                    '<i class="bi bi-trash"></i> Hapus</button>' +
                    "</td>" +
                    "</tr>"
                );
            })
            .join("");

        renderMatrix();
        renderNormalizedMatrix();
    }

    function renderMatrix() {
        if (!matrixBody) {
            return;
        }

        if (dataList.length === 0) {
            matrixBody.innerHTML = "";
            if (matrixEmpty) {
                matrixEmpty.classList.remove("d-none");
            }
            return;
        }

        if (matrixEmpty) {
            matrixEmpty.classList.add("d-none");
        }

        var sortedRows = dataList.slice().sort(function (a, b) {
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
        var optimalC7 = 0;
        if (c7Values.length > 0) {
            optimalC7 = c7IsBenefit ? Math.max.apply(null, c7Values) : Math.min.apply(null, c7Values);
        }

        var optimalCells = scoreFields
            .map(function () {
                return '<td class="text-center fw-bold">5</td>';
            })
            .join("");

        var rowsHtml =
            '<tr class="table-light fw-bold">' +
            "<td>A0</td>" +
            "<td>Nilai Optimal</td>" +
            optimalCells +
            '<td class="text-center">' +
            escapeHtml(formatNumber(optimalC7)) +
            "</td>" +
            "</tr>";

        sortedRows.forEach(function (item) {
            var scoreCells = scoreFields
                .map(function (field) {
                    return '<td class="text-center">' + convertScore(field, item[field]) + "</td>";
                })
                .join("");

            rowsHtml +=
                "<tr>" +
                '<td class="fw-bold">' +
                escapeHtml(item.kode_kurir) +
                "</td>" +
                "<td>" +
                escapeHtml(item.nama_kurir) +
                "</td>" +
                scoreCells +
                '<td class="text-center">' +
                escapeHtml(formatNumber(item.c7)) +
                "</td>" +
                "</tr>";
        });

        var sumCells = scoreFields
            .map(function (field) {
                var sum = 5;
                sortedRows.forEach(function (item) {
                    sum += convertScore(field, item[field]);
                });
                return '<td class="text-center fw-bold">' + sum + "</td>";
            })
            .join("");

        var c7ColumnValues = [optimalC7].concat(
            sortedRows.map(function (item) {
                return Number(item.c7) || 0;
            })
        );
        var c7SummaryCell;

        if (c7IsBenefit) {
            var totalC7 = c7ColumnValues.reduce(function (total, value) {
                return total + value;
            }, 0);
            c7SummaryCell = '<td class="text-center fw-bold">' + escapeHtml(formatNumber(totalC7)) + "</td>";
        } else {
            var reciprocalTotal = c7ColumnValues.reduce(function (total, value) {
                return total + (value !== 0 ? 1 / value : 0);
            }, 0);
            c7SummaryCell =
                '<td class="text-center fw-bold">' +
                escapeHtml(String(Number(reciprocalTotal.toFixed(8)))) +
                "</td>";
        }

        rowsHtml +=
            "<tr>" +
            "<td></td>" +
            '<td class="fw-bold">Jumlah Kolom (Benefit)</td>' +
            sumCells +
            c7SummaryCell +
            "</tr>";

        matrixBody.innerHTML = rowsHtml;
    }

    function renderNormalizedMatrix() {
        if (!normalizedBody) {
            return;
        }

        if (dataList.length === 0) {
            normalizedBody.innerHTML = "";
            if (normalizedEmpty) {
                normalizedEmpty.classList.remove("d-none");
            }
            return;
        }

        if (normalizedEmpty) {
            normalizedEmpty.classList.add("d-none");
        }

        var sortedRows = dataList.slice().sort(function (a, b) {
            var byKode = String(a.kode_kurir).localeCompare(String(b.kode_kurir), undefined, {
                numeric: true,
                sensitivity: "base"
            });
            if (byKode !== 0) {
                return byKode;
            }
            return Number(a.id) - Number(b.id);
        });

        var totals = {};
        scoreFields.forEach(function (field) {
            var sum = 5;
            sortedRows.forEach(function (item) {
                sum += convertScore(field, item[field]);
            });
            totals[field] = sum;
        });

        var c7Values = sortedRows.map(function (item) {
            return Number(item.c7) || 0;
        });
        var optimalC7 = 0;
        if (c7Values.length > 0) {
            optimalC7 = c7IsBenefit ? Math.max.apply(null, c7Values) : Math.min.apply(null, c7Values);
        }

        var c7ColumnValues = [optimalC7].concat(c7Values);
        var c7Total = 0;
        if (c7IsBenefit) {
            c7Total = c7ColumnValues.reduce(function (total, value) {
                return total + value;
            }, 0);
        } else {
            c7Total = c7ColumnValues.reduce(function (total, value) {
                return total + (value !== 0 ? 1 / value : 0);
            }, 0);
        }

        function normalizeScore(field, value) {
            if (!totals[field]) {
                return 0;
            }
            return convertScore(field, value) / totals[field];
        }

        function normalizeC7(value) {
            var number = Number(value) || 0;
            if (!c7Total) {
                return 0;
            }
            if (c7IsBenefit) {
                return number / c7Total;
            }
            return number !== 0 ? 1 / number / c7Total : 0;
        }

        var optimalCells = scoreFields
            .map(function (field) {
                var optimalScore = totals[field] ? 5 / totals[field] : 0;
                return '<td class="text-end">' + formatNormalized(optimalScore) + "</td>";
            })
            .join("");

        var rowsHtml =
            '<tr class="table-light fw-bold">' +
            "<td>A0</td>" +
            "<td>Nilai Optimal</td>" +
            optimalCells +
            '<td class="text-end">' +
            formatNormalized(normalizeC7(optimalC7)) +
            "</td>" +
            "</tr>";

        sortedRows.forEach(function (item) {
            var scoreCells = scoreFields
                .map(function (field) {
                    return (
                        '<td class="text-end">' +
                        formatNormalized(normalizeScore(field, item[field])) +
                        "</td>"
                    );
                })
                .join("");

            rowsHtml +=
                "<tr>" +
                '<td class="fw-bold">' +
                escapeHtml(item.kode_kurir) +
                "</td>" +
                "<td>" +
                escapeHtml(item.nama_kurir) +
                "</td>" +
                scoreCells +
                '<td class="text-end">' +
                formatNormalized(normalizeC7(item.c7)) +
                "</td>" +
                "</tr>";
        });

        normalizedBody.innerHTML = rowsHtml;
    }

    function renderLoading() {
        if (emptyState) {
            emptyState.classList.add("d-none");
        }
        if (tableBody) {
            tableBody.innerHTML =
                '<tr><td colspan="11" class="text-center text-muted py-4">' +
                '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>' +
                "Memuat data mentah dari database..." +
                "</td></tr>";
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

    function openEditModal(id) {
        var numericId = Number(id);
        var item = dataList.find(function (entry) {
            return entry.id === numericId;
        });

        if (!item) {
            showToast("error", "Data mentah tidak ditemukan");
            loadDataMentah();
            return;
        }

        editingId = numericId;
        clearFormErrors(editForm, editFields);
        hideAlert(editFormAlert);
        populateKurirSelect(editKurirSelect, item.kurir_id);

        valueFields.forEach(function (name) {
            editFields[name].value = formatNumber(item[name]);
            editFields[name].classList.remove("is-invalid");
        });

        if (editModal) {
            editModal.show();
        }
    }

    form.addEventListener("submit", async function (event) {
        event.preventDefault();
        clearFormErrors(form, createFields);
        hideAlert(formAlert);

        var result = validateFields(createFields);
        var errorNames = Object.keys(result.errors);

        if (errorNames.length > 0) {
            errorNames.forEach(function (name) {
                setFieldError(form, createFields, name, result.errors[name]);
            });
            showAlert(formAlert, "danger", "Periksa kembali data yang diisi.");
            return;
        }

        var originalHtml = btnSave.innerHTML;
        btnSave.disabled = true;
        btnSave.textContent = "Menyimpan...";

        try {
            var response = await dataApi.create(result.payload);
            showToast("success", (response && response.message) || "Data mentah berhasil disimpan.");

            valueFields.forEach(function (name) {
                createFields[name].value = "";
                createFields[name].classList.remove("is-invalid");
                var errorEl = form.querySelector('[data-error-for="' + name + '"]');
                if (errorEl) {
                    errorEl.textContent = "";
                }
            });

            await loadDataMentah();
            createFields.c1.focus();
        } catch (error) {
            var fieldsErrors = error && error.fields ? error.fields : {};
            Object.keys(fieldsErrors).forEach(function (name) {
                if (fieldsErrors[name]) {
                    setFieldError(form, createFields, name, fieldsErrors[name]);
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

    editForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        clearFormErrors(editForm, editFields);
        hideAlert(editFormAlert);

        var result = validateFields(editFields);
        var errorNames = Object.keys(result.errors);

        if (errorNames.length > 0) {
            errorNames.forEach(function (name) {
                setFieldError(editForm, editFields, name, result.errors[name]);
            });
            showAlert(editFormAlert, "danger", "Periksa kembali data yang diisi.");
            return;
        }

        if (editingId === null) {
            showAlert(editFormAlert, "danger", "Data yang akan diedit tidak ditemukan.");
            return;
        }

        var originalHtml = btnUpdate.innerHTML;
        btnUpdate.disabled = true;
        btnUpdate.textContent = "Memperbarui...";

        try {
            var response = await dataApi.update(editingId, result.payload);
            showToast("success", (response && response.message) || "Data mentah berhasil diperbarui.");

            if (editModal) {
                editModal.hide();
            }
            await loadDataMentah();
        } catch (error) {
            var fieldsErrors = error && error.fields ? error.fields : {};
            Object.keys(fieldsErrors).forEach(function (name) {
                if (fieldsErrors[name]) {
                    setFieldError(editForm, editFields, name, fieldsErrors[name]);
                }
            });
            showAlert(
                editFormAlert,
                "danger",
                (error && error.message) || "Gagal memperbarui data mentah."
            );
        } finally {
            btnUpdate.disabled = false;
            btnUpdate.innerHTML = originalHtml;
        }
    });

    function deleteRow(id) {
        var numericId = Number(id);
        var item = dataList.find(function (entry) {
            return entry.id === numericId;
        });

        if (!item) {
            showToast("error", "Data mentah tidak ditemukan");
            loadDataMentah();
            return;
        }

        if (typeof Swal === "undefined") {
            if (window.confirm("Hapus data mentah " + item.kode_kurir + " - " + item.nama_kurir + "?")) {
                dataApi.remove(numericId)
                    .then(function () {
                        showToast("success", "Data mentah berhasil dihapus");
                        return loadDataMentah();
                    })
                    .catch(function (error) {
                        window.alert((error && error.message) || "Gagal menghapus data mentah.");
                    });
            }
            return;
        }

        Swal.fire({
            title: "Hapus data mentah?",
            html:
                "Data mentah untuk <strong>" +
                escapeHtml(item.kode_kurir) +
                " - " +
                escapeHtml(item.nama_kurir) +
                "</strong> akan dihapus permanen.",
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#d33",
            cancelButtonColor: "#6c757d",
            confirmButtonText: "Ya, hapus",
            cancelButtonText: "Batal",
            reverseButtons: true
        }).then(function (result) {
            if (!result.isConfirmed) {
                return;
            }

            dataApi.remove(numericId)
                .then(function () {
                    showToast("success", "Data mentah berhasil dihapus");
                    return loadDataMentah();
                })
                .catch(function (error) {
                    Swal.fire({
                        icon: "error",
                        title: "Gagal menghapus",
                        text: (error && error.message) || "Terjadi kesalahan."
                    });
                });
        });
    }

    tableBody.addEventListener("click", function (event) {
        var button = event.target.closest("button[data-action]");
        if (!button) {
            return;
        }

        var id = button.getAttribute("data-id");
        var action = button.getAttribute("data-action");

        if (action === "edit") {
            openEditModal(id);
        } else if (action === "delete") {
            deleteRow(id);
        }
    });

    form.addEventListener("reset", function () {
        setTimeout(function () {
            clearFormErrors(form, createFields);
            hideAlert(formAlert);
        }, 0);
    });

    function bindFieldEvents(targetForm, fieldsMap, alertElement) {
        Object.keys(fieldsMap).forEach(function (name) {
            var field = fieldsMap[name];
            if (!field) {
                return;
            }
            var eventName = name === "kurir_id" ? "change" : "input";
            field.addEventListener(eventName, function () {
                field.classList.remove("is-invalid");
                var errorEl = targetForm.querySelector('[data-error-for="' + name + '"]');
                if (errorEl) {
                    errorEl.textContent = "";
                }
                hideAlert(alertElement);
            });
        });
    }

    bindFieldEvents(form, createFields, formAlert);
    bindFieldEvents(editForm, editFields, editFormAlert);

    if (editModalEl) {
        editModalEl.addEventListener("hidden.bs.modal", function () {
            editingId = null;
            clearFormErrors(editForm, editFields);
            hideAlert(editFormAlert);
        });
    }

    async function loadC7Type() {
        if (!window.ArasCriteriaApi) {
            return;
        }

        try {
            var response = await window.ArasCriteriaApi.list();
            var criteria = Array.isArray(response && response.data) ? response.data : [];
            var c7 = criteria.find(function (item) {
                return String(item.kode).toUpperCase() === "C7";
            });

            if (c7) {
                c7IsBenefit = String(c7.jenis).toLowerCase() === "benefit";
                renderMatrix();
                renderNormalizedMatrix();
            }
        } catch (error) {
            c7IsBenefit = false;
        }
    }

    var matrixCollapseEl = document.getElementById("decision-matrix-collapse");
    var matrixToggleBtn = document.getElementById("btn-toggle-matrix");

    function updateMatrixToggle(expanded) {
        if (!matrixToggleBtn) {
            return;
        }
        matrixToggleBtn.setAttribute("aria-expanded", expanded ? "true" : "false");
        matrixToggleBtn.innerHTML = expanded
            ? '<i class="bi bi-chevron-up"></i> <span>Sembunyikan</span>'
            : '<i class="bi bi-chevron-down"></i> <span>Tampilkan</span>';
    }

    if (matrixCollapseEl && matrixToggleBtn) {
        matrixCollapseEl.addEventListener("shown.bs.collapse", function () {
            updateMatrixToggle(true);
        });
        matrixCollapseEl.addEventListener("hidden.bs.collapse", function () {
            updateMatrixToggle(false);
        });
    }

    loadKurirOptions();
    loadDataMentah();
    loadC7Type();
});
