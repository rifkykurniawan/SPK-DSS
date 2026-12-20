document.addEventListener("DOMContentLoaded", function () {
    var api = window.ArasCriteriaApi;
    if (!api) {
        return;
    }

    var modalEl = document.getElementById("criteria-modal");
    var form = document.getElementById("criteria-form");
    var modalTitle = document.getElementById("criteria-modal-title");
    var formAlert = document.getElementById("form-alert");
    var apiAlert = document.getElementById("criteria-api-alert");
    var btnAdd = document.getElementById("btn-add-criteria");
    var btnSave = document.getElementById("btn-save");
    var bobotHint = document.getElementById("bobot-hint");

    var fields = {
        kode: document.getElementById("field-kode"),
        nama: document.getElementById("field-nama"),
        jenis: document.getElementById("field-jenis"),
        bobot: document.getElementById("field-bobot")
    };

    var tableBody = document.getElementById("criteria-table-body");
    var emptyState = document.getElementById("criteria-empty-state");
    var totalCell = document.getElementById("criteria-total-bobot");
    var totalBadge = document.getElementById("criteria-total-badge");
    var countBadge = document.getElementById("criteria-count-badge");

    var modal = modalEl ? new bootstrap.Modal(modalEl) : null;
    var criteriaList = [];
    var editingId = null;
    var isLoading = false;

    function formatNumber(value) {
        var number = Number(value);
        if (!Number.isFinite(number)) {
            return "0";
        }
        return Number.isInteger(number) ? String(number) : String(Math.round(number * 100) / 100);
    }

    function round2(value) {
        return Math.round(Number(value) * 100) / 100;
    }

    function escapeHtml(value) {
        return String(value == null ? "" : value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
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

    function setApiAlert(message) {
        if (!apiAlert) {
            return;
        }
        if (message) {
            apiAlert.textContent = message;
            apiAlert.classList.remove("d-none");
        } else {
            apiAlert.textContent = "";
            apiAlert.classList.add("d-none");
        }
    }

    function clearErrors() {
        formAlert.classList.add("d-none");
        formAlert.textContent = "";
        Object.keys(fields).forEach(function (name) {
            fields[name].classList.remove("is-invalid");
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

    function setFormAlert(message) {
        formAlert.textContent = message;
        formAlert.classList.remove("d-none");
    }

    function getBobotValue() {
        var raw = String(fields.bobot.value || "").replace(",", ".").trim();
        if (raw === "") {
            return NaN;
        }
        return Number(raw);
    }

    function totalBobot(list) {
        return round2(
            (list || []).reduce(function (total, item) {
                return total + Number(item.bobot || 0);
            }, 0)
        );
    }

    function getTotalWithoutCurrent() {
        return round2(
            criteriaList.reduce(function (total, item) {
                if (editingId !== null && item.id === editingId) {
                    return total;
                }
                return total + Number(item.bobot || 0);
            }, 0)
        );
    }

    function updateBobotHint() {
        if (!bobotHint) {
            return;
        }
        var otherTotal = getTotalWithoutCurrent();
        var remaining = round2(100 - otherTotal);
        var currentBobot = getBobotValue();

        if (!Number.isFinite(currentBobot)) {
            bobotHint.className = "form-text";
            bobotHint.textContent =
                "Sisa bobot yang dapat digunakan: " + formatNumber(remaining) + "%.";
            return;
        }

        var afterTotal = round2(otherTotal + currentBobot);
        if (afterTotal > 100) {
            bobotHint.className = "form-text text-danger";
            bobotHint.textContent =
                "Total bobot akan menjadi " + formatNumber(afterTotal) + "% (melebihi 100%).";
        } else {
            bobotHint.className = "form-text";
            bobotHint.textContent =
                "Total bobot setelah disimpan: " +
                formatNumber(afterTotal) +
                "% (sisa " +
                formatNumber(100 - afterTotal) +
                "%).";
        }
    }

    function suggestNextKode() {
        var maxNumber = 0;
        criteriaList.forEach(function (item) {
            var match = String(item.kode).match(/^C(\d+)$/i);
            if (match) {
                maxNumber = Math.max(maxNumber, parseInt(match[1], 10));
            }
        });
        return "C" + (maxNumber + 1);
    }

    function renderSummary(criteria, total) {
        var totalText = formatNumber(total) + "%";
        if (totalCell) {
            totalCell.textContent = totalText;
        }
        if (countBadge) {
            countBadge.textContent = criteria.length + " kriteria";
        }
        if (totalBadge) {
            var isValid = criteria.length > 0 && Math.abs(total - 100) <= 0.001;
            totalBadge.textContent = isValid
                ? "Total 100% — Valid"
                : "Total " + totalText + " — harus 100%";
            totalBadge.className =
                "badge " + (isValid ? "bg-light-success text-success" : "bg-light-warning text-warning");
        }
    }

    function render() {
        var total = totalBobot(criteriaList);
        renderSummary(criteriaList, total);

        if (criteriaList.length === 0) {
            tableBody.innerHTML = "";
            emptyState.classList.remove("d-none");
            return;
        }

        emptyState.classList.add("d-none");
        tableBody.innerHTML = criteriaList
            .map(function (item) {
                var jenisBadge =
                    item.jenis === "Cost" ? "bg-light-danger text-danger" : "bg-light-success text-success";
                return (
                    "<tr>" +
                    '<td><span class="fw-bold">' +
                    escapeHtml(item.kode) +
                    "</span></td>" +
                    "<td>" +
                    escapeHtml(item.nama) +
                    "</td>" +
                    '<td><span class="badge ' +
                    jenisBadge +
                    '">' +
                    escapeHtml(item.jenis) +
                    "</span></td>" +
                    '<td class="text-end fw-bold">' +
                    formatNumber(item.bobot) +
                    "%</td>" +
                    '<td class="text-end text-nowrap">' +
                    '<button type="button" class="btn btn-sm btn-outline-primary me-1" data-action="edit" data-id="' +
                    escapeHtml(item.id) +
                    '" title="Edit kriteria">' +
                    '<i class="bi bi-pencil-square"></i> Edit</button>' +
                    '<button type="button" class="btn btn-sm btn-outline-danger" data-action="delete" data-id="' +
                    escapeHtml(item.id) +
                    '" title="Hapus kriteria">' +
                    '<i class="bi bi-trash"></i> Hapus</button>' +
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
                '<tr><td colspan="5" class="text-center text-muted py-4">' +
                '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>' +
                "Memuat data kriteria dari database..." +
                "</td></tr>";
        }
    }

    async function loadCriteria() {
        isLoading = true;
        if (btnAdd) {
            btnAdd.disabled = true;
        }
        setApiAlert("");
        renderLoading();

        try {
            var response = await api.list();
            criteriaList = Array.isArray(response && response.data) ? response.data : [];
            render();
        } catch (error) {
            criteriaList = [];
            render();
            tableBody.innerHTML = "";
            emptyState.classList.add("d-none");
            setApiAlert(error && error.message ? error.message : "Gagal memuat data kriteria dari database.");
        } finally {
            isLoading = false;
            if (btnAdd) {
                btnAdd.disabled = false;
            }
        }
    }

    function openCreateModal() {
        if (isLoading) {
            return;
        }
        editingId = null;
        clearErrors();
        form.reset();
        modalTitle.textContent = "Tambah Kriteria";
        btnSave.textContent = "Simpan";
        fields.kode.value = suggestNextKode();
        fields.jenis.value = "Benefit";
        updateBobotHint();
        if (modal) {
            modal.show();
        }
    }

    function openEditModal(id) {
        var numericId = Number(id);
        var item = criteriaList.find(function (entry) {
            return entry.id === numericId;
        });

        if (!item) {
            showToast("error", "Kriteria tidak ditemukan");
            loadCriteria();
            return;
        }

        editingId = numericId;
        clearErrors();
        modalTitle.textContent = "Edit Kriteria";
        btnSave.textContent = "Perbarui";
        fields.kode.value = item.kode;
        fields.nama.value = item.nama;
        fields.jenis.value = item.jenis;
        fields.bobot.value = item.bobot;
        updateBobotHint();
        if (modal) {
            modal.show();
        }
    }

    function validate() {
        var errors = {};
        var kode = String(fields.kode.value || "").trim().toUpperCase();
        var nama = String(fields.nama.value || "").trim();
        var jenis = fields.jenis.value;
        var bobot = getBobotValue();

        if (!kode) {
            errors.kode = "Kode kriteria wajib diisi.";
        } else if (!/^[A-Za-z0-9_-]+$/.test(kode)) {
            errors.kode = "Kode hanya boleh berisi huruf, angka, tanda hubung, atau underscore.";
        } else {
            var duplicate = criteriaList.some(function (item) {
                return item.id !== editingId && String(item.kode).toUpperCase() === kode;
            });
            if (duplicate) {
                errors.kode = "Kode kriteria sudah digunakan.";
            }
        }

        if (!nama) {
            errors.nama = "Nama kriteria wajib diisi.";
        }

        if (jenis !== "Benefit" && jenis !== "Cost") {
            errors.jenis = "Jenis kriteria harus Benefit atau Cost.";
        }

        if (!Number.isFinite(bobot)) {
            errors.bobot = "Bobot wajib diisi dengan angka.";
        } else if (bobot <= 0) {
            errors.bobot = "Bobot harus lebih besar dari 0.";
        } else if (bobot > 100) {
            errors.bobot = "Bobot tidak boleh lebih dari 100%.";
        }

        return {
            errors: errors,
            data: {
                kode: kode,
                nama: nama,
                jenis: jenis,
                bobot: Number.isFinite(bobot) ? round2(bobot) : 0
            }
        };
    }

    function applyServerError(error) {
        var fieldsErrors = error && error.fields ? error.fields : {};
        var errorNames = Object.keys(fieldsErrors);

        errorNames.forEach(function (name) {
            if (fieldsErrors[name]) {
                setError(name, fieldsErrors[name]);
            }
        });

        if (error && error.code === "DUPLICATE_KODE" && !fieldsErrors.kode) {
            setError("kode", error.message);
        }

        setFormAlert(
            (error && error.message) || "Gagal menyimpan kriteria. Periksa kembali data yang diisi."
        );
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
            setFormAlert("Periksa kembali data yang diisi.");
            return;
        }

        var otherTotal = getTotalWithoutCurrent();
        var newTotal = round2(otherTotal + result.data.bobot);

        if (newTotal > 100) {
            var overMessage =
                "Total bobot melebihi 100%. Total saat ini " +
                formatNumber(otherTotal) +
                "%, sisa bobot yang tersedia " +
                formatNumber(100 - otherTotal) +
                "%.";
            setError("bobot", overMessage);
            setFormAlert(overMessage);
            return;
        }

        var originalText = btnSave.textContent;
        btnSave.disabled = true;
        btnSave.textContent = editingId !== null ? "Memperbarui..." : "Menyimpan...";

        try {
            if (editingId !== null) {
                await api.update(editingId, result.data);
                showToast("success", "Kriteria berhasil diperbarui");
            } else {
                await api.create(result.data);
                showToast("success", "Kriteria berhasil ditambahkan");
            }

            if (modal) {
                modal.hide();
            }
            await loadCriteria();
        } catch (error) {
            applyServerError(error);
        } finally {
            btnSave.disabled = false;
            btnSave.textContent = originalText;
        }
    });

    tableBody.addEventListener("click", function (event) {
        var button = event.target.closest("button[data-action]");
        if (!button) {
            return;
        }

        var id = button.getAttribute("data-id");
        var action = button.getAttribute("data-action");

        if (action === "edit") {
            openEditModal(id);
            return;
        }

        if (action === "delete") {
            var numericId = Number(id);
            var item = criteriaList.find(function (entry) {
                return entry.id === numericId;
            });
            if (!item) {
                return;
            }

            if (typeof Swal === "undefined") {
                if (window.confirm("Hapus kriteria " + item.kode + " - " + item.nama + "?")) {
                    api.remove(numericId)
                        .then(function () {
                            return loadCriteria();
                        })
                        .catch(function (error) {
                            window.alert((error && error.message) || "Gagal menghapus kriteria.");
                        });
                }
                return;
            }

            Swal.fire({
                title: "Hapus kriteria?",
                html:
                    "Kriteria <strong>" +
                    escapeHtml(item.kode) +
                    " - " +
                    escapeHtml(item.nama) +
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

                api.remove(numericId)
                    .then(function () {
                        showToast("success", "Kriteria berhasil dihapus");
                        return loadCriteria();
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
    });

    btnAdd.addEventListener("click", openCreateModal);

    ["kode", "nama", "jenis", "bobot"].forEach(function (name) {
        var eventName = name === "jenis" ? "change" : "input";
        fields[name].addEventListener(eventName, function () {
            fields[name].classList.remove("is-invalid");
            var errorEl = form.querySelector('[data-error-for="' + name + '"]');
            if (errorEl) {
                errorEl.textContent = "";
            }
            formAlert.classList.add("d-none");
            formAlert.textContent = "";
            if (name === "bobot") {
                updateBobotHint();
            }
        });
    });

    modalEl.addEventListener("hidden.bs.modal", function () {
        editingId = null;
        clearErrors();
    });

    loadCriteria();
});
