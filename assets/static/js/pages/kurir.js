document.addEventListener("DOMContentLoaded", function () {
    var api = window.ArasKurirApi;
    if (!api) {
        return;
    }

    var modalEl = document.getElementById("kurir-modal");
    var form = document.getElementById("kurir-form");
    var modalTitle = document.getElementById("kurir-modal-title");
    var formAlert = document.getElementById("kurir-form-alert");
    var apiAlert = document.getElementById("kurir-api-alert");
    var btnAdd = document.getElementById("btn-add-kurir");
    var btnSave = document.getElementById("btn-save-kurir");

    var fields = {
        kode: document.getElementById("field-kode"),
        nama: document.getElementById("field-nama")
    };

    var tableBody = document.getElementById("kurir-table-body");
    var emptyState = document.getElementById("kurir-empty-state");
    var countBadge = document.getElementById("kurir-count-badge");

    var modal = modalEl ? new bootstrap.Modal(modalEl) : null;
    var kurirList = [];
    var editingId = null;
    var isLoading = false;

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

    function suggestNextKode() {
        var maxNumber = 0;
        kurirList.forEach(function (item) {
            var match = String(item.kode).match(/^A(\d+)$/i);
            if (match) {
                maxNumber = Math.max(maxNumber, parseInt(match[1], 10));
            }
        });
        return "A" + (maxNumber + 1);
    }

    function render() {
        if (countBadge) {
            countBadge.textContent = kurirList.length + " kurir";
        }

        if (kurirList.length === 0) {
            tableBody.innerHTML = "";
            emptyState.classList.remove("d-none");
            return;
        }

        emptyState.classList.add("d-none");
        tableBody.innerHTML = kurirList
            .map(function (item) {
                return (
                    "<tr>" +
                    '<td><span class="fw-bold">' +
                    escapeHtml(item.kode) +
                    "</span></td>" +
                    "<td>" +
                    escapeHtml(item.nama) +
                    "</td>" +
                    '<td class="text-end text-nowrap">' +
                    '<button type="button" class="btn btn-sm btn-outline-primary me-1" data-action="edit" data-id="' +
                    escapeHtml(item.id) +
                    '" title="Edit kurir">' +
                    '<i class="bi bi-pencil-square"></i> Edit</button>' +
                    '<button type="button" class="btn btn-sm btn-outline-danger" data-action="delete" data-id="' +
                    escapeHtml(item.id) +
                    '" title="Hapus kurir">' +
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
                '<tr><td colspan="3" class="text-center text-muted py-4">' +
                '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>' +
                "Memuat data kurir dari database..." +
                "</td></tr>";
        }
    }

    async function loadKurir() {
        isLoading = true;
        if (btnAdd) {
            btnAdd.disabled = true;
        }
        setApiAlert("");
        renderLoading();

        try {
            var response = await api.list();
            kurirList = Array.isArray(response && response.data) ? response.data : [];
            render();
        } catch (error) {
            kurirList = [];
            render();
            tableBody.innerHTML = "";
            emptyState.classList.add("d-none");
            setApiAlert(error && error.message ? error.message : "Gagal memuat data kurir dari database.");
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
        modalTitle.textContent = "Tambah Kurir";
        btnSave.textContent = "Simpan";
        fields.kode.value = suggestNextKode();
        if (modal) {
            modal.show();
        }
    }

    function openEditModal(id) {
        var numericId = Number(id);
        var item = kurirList.find(function (entry) {
            return entry.id === numericId;
        });

        if (!item) {
            showToast("error", "Data kurir tidak ditemukan");
            loadKurir();
            return;
        }

        editingId = numericId;
        clearErrors();
        modalTitle.textContent = "Edit Kurir";
        btnSave.textContent = "Perbarui";
        fields.kode.value = item.kode;
        fields.nama.value = item.nama;
        if (modal) {
            modal.show();
        }
    }

    function validate() {
        var errors = {};
        var kode = String(fields.kode.value || "").trim().toUpperCase();
        var nama = String(fields.nama.value || "").trim();

        if (!kode) {
            errors.kode = "Kode kurir wajib diisi.";
        } else if (!/^[A-Za-z0-9_-]+$/.test(kode)) {
            errors.kode = "Kode hanya boleh berisi huruf, angka, tanda hubung, atau underscore.";
        } else {
            var duplicate = kurirList.some(function (item) {
                return item.id !== editingId && String(item.kode).toUpperCase() === kode;
            });
            if (duplicate) {
                errors.kode = "Kode kurir sudah digunakan.";
            }
        }

        if (!nama) {
            errors.nama = "Nama kurir wajib diisi.";
        }

        return {
            errors: errors,
            data: {
                kode: kode,
                nama: nama
            }
        };
    }

    function applyServerError(error) {
        var fieldsErrors = error && error.fields ? error.fields : {};
        Object.keys(fieldsErrors).forEach(function (name) {
            if (fieldsErrors[name]) {
                setError(name, fieldsErrors[name]);
            }
        });

        if (error && error.code === "DUPLICATE_KODE" && !fieldsErrors.kode) {
            setError("kode", error.message);
        }

        setFormAlert(
            (error && error.message) || "Gagal menyimpan data kurir. Periksa kembali data yang diisi."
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

        var originalText = btnSave.textContent;
        btnSave.disabled = true;
        btnSave.textContent = editingId !== null ? "Memperbarui..." : "Menyimpan...";

        try {
            if (editingId !== null) {
                await api.update(editingId, result.data);
                showToast("success", "Data kurir berhasil diperbarui");
            } else {
                await api.create(result.data);
                showToast("success", "Data kurir berhasil ditambahkan");
            }

            if (modal) {
                modal.hide();
            }
            await loadKurir();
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
            var item = kurirList.find(function (entry) {
                return entry.id === numericId;
            });
            if (!item) {
                return;
            }

            if (typeof Swal === "undefined") {
                if (window.confirm("Hapus kurir " + item.kode + " - " + item.nama + "?")) {
                    api.remove(numericId)
                        .then(function () {
                            return loadKurir();
                        })
                        .catch(function (error) {
                            window.alert((error && error.message) || "Gagal menghapus data kurir.");
                        });
                }
                return;
            }

            Swal.fire({
                title: "Hapus kurir?",
                html:
                    "Kurir <strong>" +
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
                        showToast("success", "Data kurir berhasil dihapus");
                        return loadKurir();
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

    ["kode", "nama"].forEach(function (name) {
        fields[name].addEventListener("input", function () {
            fields[name].classList.remove("is-invalid");
            var errorEl = form.querySelector('[data-error-for="' + name + '"]');
            if (errorEl) {
                errorEl.textContent = "";
            }
            formAlert.classList.add("d-none");
            formAlert.textContent = "";
        });
    });

    modalEl.addEventListener("hidden.bs.modal", function () {
        editingId = null;
        clearErrors();
    });

    loadKurir();
});
