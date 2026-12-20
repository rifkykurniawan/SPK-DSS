(function (global) {
    "use strict";

    var STORAGE_KEY = "spk_aras_criteria_v1";

    var DEFAULT_CRITERIA = [
        { id: "c1", kode: "C1", nama: "Ketepatan Waktu Pengiriman", jenis: "Benefit", bobot: 20 },
        { id: "c2", kode: "C2", nama: "Kecepatan Pengiriman", jenis: "Benefit", bobot: 20 },
        { id: "c3", kode: "C3", nama: "Kualitas Layanan", jenis: "Benefit", bobot: 20 },
        { id: "c4", kode: "C4", nama: "Jumlah Pengiriman", jenis: "Benefit", bobot: 15 },
        { id: "c5", kode: "C5", nama: "Rating Pelanggan", jenis: "Benefit", bobot: 5 },
        { id: "c6", kode: "C6", nama: "Kepatuhan SOP", jenis: "Benefit", bobot: 10 },
        { id: "c7", kode: "C7", nama: "Biaya Pengiriman", jenis: "Cost", bobot: 10 }
    ];

    function clone(list) {
        return list.map(function (item) {
            return {
                id: item.id,
                kode: item.kode,
                nama: item.nama,
                jenis: item.jenis,
                bobot: Number(item.bobot)
            };
        });
    }

    function normalize(item, index) {
        var jenis = String(item.jenis || "Benefit");
        if (jenis.toLowerCase() === "cost") {
            jenis = "Cost";
        } else {
            jenis = "Benefit";
        }

        return {
            id: item.id ? String(item.id) : "c" + (index + 1),
            kode: String(item.kode || "").trim().toUpperCase(),
            nama: String(item.nama || "").trim(),
            jenis: jenis,
            bobot: Number.isFinite(Number(item.bobot)) ? Number(item.bobot) : 0
        };
    }

    function load() {
        try {
            var raw = global.localStorage.getItem(STORAGE_KEY);
            if (!raw) {
                return clone(DEFAULT_CRITERIA);
            }
            var parsed = JSON.parse(raw);
            if (!Array.isArray(parsed)) {
                return clone(DEFAULT_CRITERIA);
            }
            return parsed.map(normalize);
        } catch (error) {
            return clone(DEFAULT_CRITERIA);
        }
    }

    function save(list) {
        var normalized = (Array.isArray(list) ? list : []).map(normalize);
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
        global.dispatchEvent(new CustomEvent("aras:criteria-changed", { detail: normalized }));
        return normalized;
    }

    function totalBobot(list) {
        return (list || []).reduce(function (total, item) {
            return total + Number(item.bobot || 0);
        }, 0);
    }

    function sortByKode(list) {
        return (list || []).slice().sort(function (a, b) {
            return String(a.kode).localeCompare(String(b.kode), undefined, {
                numeric: true,
                sensitivity: "base"
            });
        });
    }

    function formatNumber(value) {
        var number = Number(value);
        if (!Number.isFinite(number)) {
            return "0";
        }
        return Number.isInteger(number) ? String(number) : String(Math.round(number * 100) / 100);
    }

    global.ArasCriteriaStore = {
        STORAGE_KEY: STORAGE_KEY,
        DEFAULT_CRITERIA: clone(DEFAULT_CRITERIA),
        load: load,
        save: save,
        totalBobot: totalBobot,
        sortByKode: sortByKode,
        formatNumber: formatNumber
    };
})(window);
