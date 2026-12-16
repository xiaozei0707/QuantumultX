/*
 * wp2 SVIP unlock for Quantumult X
 *
 * Matching responses:
 *   /collections/wpf_account/documents   -> account isSVIP / svipType / svipEndTime
 *   /collections/wpf_data/documents      -> item needSVIP gate
 *   /collections/wpf_album2/documents    -> album needSVIP gate
 *
 * Save as wp2_svip.js in:
 *   On My iPhone - Quantumult X - Scripts
 *   or iCloud Drive - Quantumult X - Scripts
 */

var SVIP_TYPE = "year";
var VIP_TYPE = "year";
var END_SECONDS = 2147483647;   // 2038-01-19 03:14:07 UTC (signed Int32 max)
var END_FORMAT = "2038-01-19";

function setNumberField(obj, key, value) {
    var cur = obj[key];
    if (cur && typeof cur === "object") {
        if (Object.prototype.hasOwnProperty.call(cur, "$numberInt")) {
            cur.$numberInt = String(value);
            return;
        }
        if (Object.prototype.hasOwnProperty.call(cur, "$numberLong")) {
            cur.$numberLong = String(value);
            return;
        }
        if (Object.prototype.hasOwnProperty.call(cur, "$numberDouble")) {
            cur.$numberDouble = String(value);
            return;
        }
    }
    if (typeof cur === "number") {
        obj[key] = value;
        return;
    }
    obj[key] = { "$numberInt": String(value) };
}

function setFlagField(obj, key) {
    var cur = obj[key];
    if (typeof cur === "boolean") {
        obj[key] = true;
        return;
    }
    setNumberField(obj, key, 1);
}

function clearFlagField(obj, key) {
    var cur = obj[key];
    if (typeof cur === "boolean") {
        obj[key] = false;
        return;
    }
    setNumberField(obj, key, 0);
}

function patchAccount(doc) {
    if (!doc || typeof doc !== "object") {
        return;
    }

    if (Object.prototype.hasOwnProperty.call(doc, "isSVIP")) {
        setFlagField(doc, "isSVIP");
    }
    if (Object.prototype.hasOwnProperty.call(doc, "svipType")) {
        doc.svipType = SVIP_TYPE;
    }
    if (Object.prototype.hasOwnProperty.call(doc, "svipEndTime")) {
        setNumberField(doc, "svipEndTime", END_SECONDS);
    }
    if (Object.prototype.hasOwnProperty.call(doc, "svipEndTimeFormat")) {
        doc.svipEndTimeFormat = END_FORMAT;
    }

    // SVIP is a superset of VIP; keep the VIP tier active as well.
    if (Object.prototype.hasOwnProperty.call(doc, "isVIP")) {
        setFlagField(doc, "isVIP");
    }
    if (Object.prototype.hasOwnProperty.call(doc, "vipType")) {
        doc.vipType = VIP_TYPE;
    }
    if (Object.prototype.hasOwnProperty.call(doc, "vipEndTime")) {
        setNumberField(doc, "vipEndTime", END_SECONDS);
    }
    if (Object.prototype.hasOwnProperty.call(doc, "vipEndTimeFormat")) {
        doc.vipEndTimeFormat = END_FORMAT;
    }
}

function patchNode(node) {
    if (!node || typeof node !== "object") {
        return;
    }
    if (Array.isArray(node)) {
        for (var i = 0; i < node.length; i++) {
            patchNode(node[i]);
        }
        return;
    }

    if (Object.prototype.hasOwnProperty.call(node, "isSVIP") ||
        Object.prototype.hasOwnProperty.call(node, "svipType") ||
        Object.prototype.hasOwnProperty.call(node, "svipEndTime")) {
        patchAccount(node);
    }

    if (Object.prototype.hasOwnProperty.call(node, "needSVIP")) {
        clearFlagField(node, "needSVIP");
    }

    for (var key in node) {
        if (Object.prototype.hasOwnProperty.call(node, key)) {
            var v = node[key];
            if (v && typeof v === "object") {
                patchNode(v);
            }
        }
    }
}

var body = $response.body;
if (!body) {
    $done({});
} else {
    try {
        var data = JSON.parse(body);
        patchNode(data);
        $done({ "body": JSON.stringify(data) });
    } catch (e) {
        console.log("wp2_svip: " + e);
        $done({});
    }
}
