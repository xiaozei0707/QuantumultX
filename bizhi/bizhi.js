// wp2_svip.js - Quantumult X response script
// Save as wp2_svip.js in: Quantumult X -> Scripts
// Matches wpf_account / wpf_data / wpf_album2 documents responses.

var accountUrl = ($request && $request.url)
    ? $request.url.indexOf("/collections/wpf_account/documents") !== -1
    : false;
var hit = false;

function setNum(o, k, v) {
    var c = o[k];
    if (typeof c === "boolean") {
        o[k] = !!v;
        return;
    }
    if (typeof c === "number") {
        o[k] = v;
        return;
    }
    if (c && typeof c === "object") {
        if ("$numberInt" in c) { c.$numberInt = String(v); return; }
        if ("$numberLong" in c) { c.$numberLong = String(v); return; }
        if ("$numberDouble" in c) { c.$numberDouble = String(v); return; }
    }
    o[k] = { "$numberInt": String(v) };
}

function walk(o) {
    if (!o || typeof o !== "object") return;
    if (Array.isArray(o)) {
        for (var i = 0; i < o.length; i++) walk(o[i]);
        return;
    }

    if (accountUrl && ("isSVIP" in o || "userId" in o || "svipType" in o)) {
        hit = true;
        setNum(o, "isSVIP", 1);
        o.svipType = "year";
        setNum(o, "svipEndTime", 2147483647);
        o.svipEndTimeFormat = "2038-01-19";
        setNum(o, "isVIP", 1);
        o.vipType = "year";
        setNum(o, "vipEndTime", 2147483647);
        o.vipEndTimeFormat = "2038-01-19";
    }

    if ("needSVIP" in o) setNum(o, "needSVIP", 0);

    for (var k in o) {
        if (o[k] && typeof o[k] === "object") walk(o[k]);
    }
}

try {
    var data = JSON.parse($response.body);
    walk(data);
    if (accountUrl) {
        console.log(hit ? "wp2_svip: account patched" : "wp2_svip: account not found");
    }
    $done({ body: JSON.stringify(data) });
} catch (e) {
    console.log("wp2_svip: " + e);
    $done({});
}
