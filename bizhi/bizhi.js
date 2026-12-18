// wp2_svip.js - Quantumult X response script
//
// Deobfuscated business logic of the old script:
//   obj.results[0].isSVIP    = 1;
//   obj.results[0].isVIP     = 1;
//   obj.results[0].vipEndTime  = 32493852612;
//   obj.results[0].svipEndTime = 32493852612;
//   obj.results[0].coin      = 999880;
//   obj.results[0].nickName  = old author's fixed display name;
// Everything else in the old script was the string decoder / anti-debug /
// console tamper wrapper.
//
// Current CloudBase responses do not have "results":
//   GET  .../wpf_account/documents?...  -> {"list":[{...}]}
//   PATCH .../wpf_account/documents/_id -> {"updated":1,"doc":{...}}
// So patch every account object recursively and preserve CloudBase EJSON types.

var accountUrl = ($request && $request.url)
    ? $request.url.indexOf("/collections/wpf_account/documents") !== -1
    : false;

var END_TIME = 4102444800;          // 2100-01-01, same as real lifetime SVIP rows
var END_TEXT = "2100-01-01";
var COIN_VALUE = 999880;            // from the old script
var hit = false;

function setFlag(o, k) {
    var c = o[k];
    if (typeof c === "boolean") {
        o[k] = true;
        return;
    }
    if (typeof c === "number") {
        o[k] = 1;
        return;
    }
    if (c && typeof c === "object") {
        if ("$numberInt" in c) { c.$numberInt = "1"; return; }
        if ("$numberLong" in c) { c.$numberLong = "1"; return; }
        if ("$numberDouble" in c) { c.$numberDouble = "1"; return; }
    }
    o[k] = { "$numberInt": "1" };
}

function setLong(o, k, v) {
    o[k] = { "$numberLong": String(v) };
}

function setIntLike(o, k, v) {
    var c = o[k];
    if (c && typeof c === "object") {
        if ("$numberInt" in c) { c.$numberInt = String(v); return; }
        if ("$numberLong" in c) { c.$numberLong = String(v); return; }
        if ("$numberDouble" in c) { c.$numberDouble = String(v); return; }
    }
    o[k] = { "$numberInt": String(v) };
}

function fillAccount(o) {
    hit = true;

    setFlag(o, "isSVIP");
    o.svipType = "svip";
    setLong(o, "svipEndTime", END_TIME);
    o.svipEndTimeFormat = END_TEXT;

    setFlag(o, "isVIP");
    o.vipType = "svip";
    setLong(o, "vipEndTime", END_TIME);
    o.vipEndTimeFormat = END_TEXT;

    setFlag(o, "isAIVIP");
    o.AIvipType = "";
    setLong(o, "AIvipEndTime", END_TIME);
    o.AIvipEndTimeFormat = END_TEXT;

    // Old script also adds the coin balance. Keep this for coin-gated content.
    setIntLike(o, "coin", COIN_VALUE);
}

function clearNeedSVIP(o) {
    var c = o.needSVIP;
    if (typeof c === "boolean") {
        o.needSVIP = false;
    } else if (typeof c === "number") {
        o.needSVIP = 0;
    } else if (c && typeof c === "object") {
        if ("$numberInt" in c) c.$numberInt = "0";
        else if ("$numberLong" in c) c.$numberLong = "0";
        else if ("$numberDouble" in c) c.$numberDouble = "0";
        else o.needSVIP = { "$numberInt": "0" };
    } else {
        o.needSVIP = { "$numberInt": "0" };
    }
}

function walk(o) {
    if (!o || typeof o !== "object") return;
    if (Array.isArray(o)) {
        for (var i = 0; i < o.length; i++) walk(o[i]);
        return;
    }

    if (accountUrl && ("isSVIP" in o || "userId" in o || "svipType" in o)) {
        fillAccount(o);
    }

    if ("needSVIP" in o) clearNeedSVIP(o);

    for (var k in o) {
        if (o[k] && typeof o[k] === "object") walk(o[k]);
    }
}

try {
    var data = JSON.parse($response.body);
    walk(data);
    if (accountUrl) {
        var method = ($request && $request.method) ? $request.method : "";
        console.log(hit
            ? "wp2_svip: " + method + " account patched (svip + coin)"
            : "wp2_svip: " + method + " account object not found");
    }
    $done({ body: JSON.stringify(data) });
} catch (e) {
    console.log("wp2_svip: " + e);
    $done({});
}
