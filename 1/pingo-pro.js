/**
 * Pingo AI — Quantumult X script
 * Handles both request-header (strip cache validators) and response-body (force Pro).
 *
 * [rewrite_local]
 * ^https?://i\.pingo\.ai/user/entitlement/?(?:\?.*)?$ url script-request-header pingo-pro.js
 * ^https?://i\.pingo\.ai/user/entitlement/?(?:\?.*)?$ url script-response-body pingo-pro.js
 *
 * [mitm]
 * hostname = i.pingo.ai
 */
(function () {
    // Request-header phase (QX does not expose $response here).
    if (typeof $response === "undefined") {
        var headers = $request.headers || {};
        var changed = false;
        for (var name in headers) {
            if (/^(if-none-match|if-modified-since)$/i.test(name)) {
                delete headers[name];
                changed = true;
            }
        }
        $done(changed ? { headers: headers } : {});
        return;
    }

    // Response-body phase.
    try {
        if (!$response.body) {
            $done({});
            return;
        }

        var data = JSON.parse($response.body);
        if (!data || typeof data !== "object") {
            $done({});
            return;
        }

        data.isPro = true;
        data.hasHadTrial = true;
        if (data.freeRemaining && typeof data.freeRemaining === "object") {
            data.freeRemaining.conversations = 9999;
            data.freeRemaining.vocabPractice = 9999;
        }

        console.log("[Pingo] patched entitlement -> Pro");
        $done({ body: JSON.stringify(data) });
    } catch (e) {
        console.log("[Pingo] error: " + e);
        $done({});
    }
})();
