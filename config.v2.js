/**
 * Central API configuration for Spieltag.
 *
 * saisonmanager.de no longer allows direct browser requests from other
 * origins (CORS) and now requires an API key or an anonymous public session.
 * A static GitHub Pages site therefore needs a small proxy.
 *
 * The public Saisonmanager proxy used by floorball.stream is preconfigured.
 * A self-hosted worker/ (see worker/README.md) can still be configured below.
 */
(function () {
    var DEFAULT_API_BASE = "https://sm.floorball.workers.dev";

    // Older deployments pointed at a worker host that no longer resolves.
    // Ignore those so cached localStorage/URL overrides cannot break the app.
    var LEGACY_API_BASES = [
        "https://spieltag-api.sm-spieltag.workers.dev"
    ];

    function normalize(value) {
        return String(value || "").trim().replace(/\/+$/, "");
    }

    function usable(value) {
        var normalized = normalize(value);
        if (!normalized) return "";
        if (/your-subdomain/i.test(normalized)) return "";
        if (LEGACY_API_BASES.indexOf(normalized) !== -1) return "";
        return normalized;
    }

    // Optional overrides for testing:
    //   index.html?api=https://my-worker.workers.dev
    //   localStorage.setItem('spieltagApiBase', 'https://my-worker.workers.dev')
    var params = new URLSearchParams(window.location.search);
    var stored = null;
    try {
        stored = localStorage.getItem("spieltagApiBase");
    } catch (e) {
        /* localStorage may be unavailable */
    }

    var paramBase = usable(params.get("api"));
    var storedBase = usable(stored);
    var base = paramBase || storedBase || DEFAULT_API_BASE;

    window.SPIELTAG_API_BASE = base;
    window.SPIELTAG_API_READY = true;

    window.spieltagApiUrl = function (path) {
        return base + (path.charAt(0) === "/" ? path : "/" + path);
    };

    function publicApiUrl(path) {
        return DEFAULT_API_BASE + (path.charAt(0) === "/" ? path : "/" + path);
    }

    /**
     * fetch() replacement for saisonmanager API calls.
     * Falls back to the public proxy if a custom override cannot be reached.
     */
    window.spieltagFetch = function (path, init) {
        var method = String((init && init.method) || "GET").toUpperCase();
        var request = fetch(window.spieltagApiUrl(path), init);

        if (method !== "GET" || base === DEFAULT_API_BASE) {
            return request;
        }

        return request.catch(function (error) {
            console.warn(
                "API override " + base + " failed, falling back to " + DEFAULT_API_BASE,
                error
            );
            return fetch(publicApiUrl(path), init);
        });
    };
})();
