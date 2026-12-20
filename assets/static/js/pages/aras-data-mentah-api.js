(function (global) {
    "use strict";

    var BASE_URL = "api/data-mentah.php";

    function parseResponse(response) {
        return response.text().then(function (text) {
            var payload = null;

            if (text) {
                try {
                    payload = JSON.parse(text);
                } catch (error) {
                    payload = null;
                }
            }

            if (!response.ok) {
                var errorPayload = (payload && payload.error) || {};
                var requestError = new Error(
                    errorPayload.message || "Request gagal (HTTP " + response.status + ")."
                );
                requestError.status = response.status;
                requestError.code = errorPayload.code || "REQUEST_FAILED";
                requestError.fields = errorPayload.fields || {};
                throw requestError;
            }

            return payload;
        });
    }

    function request(method, url, body) {
        var options = {
            method: method,
            cache: "no-store",
            headers: {
                Accept: "application/json"
            }
        };

        if (body !== undefined) {
            options.headers["Content-Type"] = "application/json";
            options.body = JSON.stringify(body);
        }

        return fetch(url, options)
            .catch(function () {
                var networkError = new Error(
                    "Tidak dapat terhubung ke server API. Pastikan PHP dan MySQL berjalan."
                );
                networkError.code = "NETWORK_ERROR";
                networkError.fields = {};
                throw networkError;
            })
            .then(parseResponse);
    }

    function withId(id) {
        return BASE_URL + "?id=" + encodeURIComponent(id);
    }

    global.ArasDataMentahApi = {
        list: function () {
            return request("GET", BASE_URL);
        },
        get: function (id) {
            return request("GET", withId(id));
        },
        create: function (payload) {
            return request("POST", BASE_URL, payload);
        },
        update: function (id, payload) {
            return request("PUT", withId(id), payload);
        },
        remove: function (id) {
            return request("DELETE", withId(id));
        }
    };
})(window);
