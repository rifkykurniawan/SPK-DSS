document.addEventListener("DOMContentLoaded", function () {
    var store = window.ArasCriteriaStore;
    if (!store) {
        return;
    }

    var modalEl = document.getElementById("criteria-modal");
    var form = document.getElementById("criteria-form");
    var modalTitle = document.getElementById("criteria-modal-title");
    var formAlert = document.getElementById("form-alert");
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
    var editingId = null;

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

    function getTotalWithoutCurrent() {
        return store.load().reduce(function (total, item) {
            if (item.id === editingId) {
                return total;
            }
            return total + Number(item.bobot || 0);
        }, 0);
    }

    function updateBobotHint() {
        if (!bobotHint) {
            return;
        }
        var otherTotal = getTotalWithoutCurrent();
        var remaining = 100 - otherTotal;
        var currentBobot = getBobotValue();

        if (!Number.isFinite(currentBobot)) {
            bobotHint.className = "form-text";
            bobotHint.textContent =
                "Sisa bobot yang dapat digunakan: " + store.formatNumber(remaining) + "%.";
            return;
        }

        var afterTotal = otherTotal + currentBobot;
        if (afterTotal > 100) {
            bobotHint.textContent =
                "Total bobot akan menjadi " +
                store.formatNumber(afterTotal) +
                "% (melebihi 100%).";
            bobotHint.className = "form-text text-danger";
        } else {
            bobotHint.textContent =
                "Total bobot setelah disimpan: " +
                store.formatNumber(afterTotal) +
                "% (sisa " +
                store.formatNumber(100 - afterTotal) +
                "%).";
            bobotHint.className = "form-text";
        }
    }

    function suggestNextKode() {
        var list = store.load();
        var maxNumber = 0;
        list.forEach(function (item) {
            var match = String(item.kode).match(/^C(\d+)$/i);
            if (match) {
                maxNumber = Math.max(maxNumber, parseInt(match[1], 10));
            }
        });
        return "C" + (maxNumber + 1);
    }

    function renderSummary(criteria, totalBobot) {
        var totalText = store.formatNumber(totalBobot) + "%";
        if (totalCell) {
            totalCell.textContent = totalText;
        }
        if (countBadge) {
            countBadge.textContent = criteria.length + " kriteria";
        }

        if (totalBadge) {
            var isValid = criteria.length > 0 && Math.abs(totalBobot - 100) <= 0.001;
            totalBadge.textContent = isValid ? "Total 100% — Valid" : "Total " + totalText + " — harus 100%";
            totalBadge.className = "badge " + (isValid ? "bg-light-success text-success" : "bg-light-warning text-warning");
        }
    }

    function render() {
        var criteria = store.sortByKode(store.load());
        var totalBobot = store.totalBobot(criteria);

        renderSummary(criteria, totalBobot);

        if (criteria.length === 0) {
            tableBody.innerHTML = "";
            emptyState.classList.remove("d-none");
            return;
        }

        emptyState.classList.add("d-none");
        tableBody.innerHTML = criteria
            .map(function (item) {
                var jenisBadge = item.jenis === "Cost" ? "bg-light-danger text-danger" : "bg-light-success text-success";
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
                    store.formatNumber(item.bobot) +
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

    function openCreateModal() {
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
        var item = store.load().find(function (entry) {
            return entry.id === id;
        });
        if (!item) {
            showToast("error", "Kriteria tidak ditemukan");
            render();
            return;
        }

        editingId = id;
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

    function validate(list) {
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
            var duplicate = list.some(function (item) {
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
                bobot: Number.isFinite(bobot) ? Math.round(bobot * 100) / 100 : 0
            }
        };
    }

    form.addEventListener("submit", function (event) {
        event.preventDefault();
        clearErrors();

        var list = store.load();
        var result = validate(list);
        var errorNames = Object.keys(result.errors);

        if (errorNames.length > 0) {
            errorNames.forEach(function (name) {
                setError(name, result.errors[name]);
            });
            setFormAlert("Periksa kembali data yang diisi.");
            return;
        }

        var otherTotal = list.reduce(function (total, item) {
            if (item.id === editingId) {
                return total;
            }
            return total + Number(item.bobot || 0);
        }, 0);
        var newTotal = otherTotal + result.data.bobot;

        if (newTotal > 100) {
            var overMessage =
                "Total bobot melebihi 100%. Total saat ini " +
                store.formatNumber(otherTotal) +
                "%, sisa bobot yang tersedia " +
                store.formatNumber(100 - otherTotal) +
                "%.";
            setError("bobot", overMessage);
            setFormAlert(overMessage);
            return;
        }

        if (editingId) {
            var updated = list.map(function (item) {
                if (item.id !== editingId) {
                    return item;
                }
                return {
                    id: item.id,
                    kode: result.data.kode,
                    nama: result.data.nama,
                    jenis: result.data.jenis,
                    bobot: result.data.bobot
                };
            });
            store.save(updated);
            showToast("success", "Kriteria berhasil diperbarui");
        } else {
            var newItem = {
                id: "c" + Date.now() + Math.floor(Math.random() * 1000),
                kode: result.data.kode,
                nama: result.data.nama,
                jenis: result.data.jenis,
                bobot: result.data.bobot
            };
            list.push(newItem);
            store.save(list);
            showToast("success", "Kriteria berhasil ditambahkan");
        }

        if (modal) {
            modal.hide();
        }
        render();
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
            var item = store.load().find(function (entry) {
                return entry.id === id;
            });
            if (!item) {
                return;
            }

            if (typeof Swal === "undefined") {
                if (window.confirm("Hapus kriteria " + item.kode + " - " + item.nama + "?")) {
                    store.save(
                        store.load().filter(function (entry) {
                            return entry.id !== id;
                        })
                    );
                    render();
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
                store.save(
                    store.load().filter(function (entry) {
                        return entry.id !== id;
                    })
                );
                render();
                showToast("success", "Kriteria berhasil dihapus");
            });
        }
    });

    document.getElementById("btn-add-criteria").addEventListener("click", openCreateModal);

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

    window.addEventListener("storage", function (event) {
        if (event.key === store.STORAGE_KEY) {
            render();
        }
    });

    render();
});
