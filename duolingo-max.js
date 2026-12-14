/**
 * Duolingo iOS — Quantumult X script-response-body
 * Injects client-side Max (or Super) membership into user / batch responses.
 * Put this file in Quantumult X/Scripts and reference it as duolingo-max.js.
 */
(function () {
    var USE_MAX = true; // true = Max (GOLD), false = Super (PREMIUM)
    var now = Math.floor(Date.now() / 1000);

    function makeSubscriptionItem(user) {
        var item = {
            id: USE_MAX ? "gold_subscription" : "premium_subscription",
            purchaseDate: now - 172800,
            purchasePrice: 0,
            quantity: 1,
            purchasedByUserId: user && user.id !== undefined ? user.id : undefined,
            subscriptionInfo: {
                expectedExpiration: now + 31536000,
                productId: USE_MAX
                    ? "com.duolingo.DuolingoMobile.subscription.Gold.TwelveMonth.24Q2Max.168"
                    : "com.duolingo.DuolingoMobile.subscription.Premium.TwelveMonth.26Q3FP230D.Trial30.120",
                renewer: "APPLE",
                renewing: true,
                renewingType: "APPLE",
                renewingIsFamilyPlan: false,
                isFreeTrialPeriod: false,
                isInBillingRetryPeriod: false,
                isIntroOfferPeriod: false,
                tier: "twelve_month",
                type: USE_MAX ? "gold" : "premium"
            }
        };
        return item;
    }

    function isUserObject(o) {
        return !!o && typeof o === "object" && !Array.isArray(o) &&
            (o.subscriberLevel !== undefined ||
             o.shopItems !== undefined ||
             (o.id !== undefined && o.trackingProperties !== undefined));
    }

    function applyMembership(user) {
        if (!isUserObject(user)) return false;

        user.subscriberLevel = USE_MAX ? "GOLD" : "PREMIUM";
        user.hasMax = USE_MAX;

        if (!Array.isArray(user.shopItems)) user.shopItems = [];
        var wantedId = USE_MAX ? "gold_subscription" : "premium_subscription";
        var wantedType = USE_MAX ? "gold" : "premium";
        var item = null;
        for (var i = 0; i < user.shopItems.length; i++) {
            var it = user.shopItems[i];
            if (it && (it.id === wantedId ||
                       (it.subscriptionInfo && it.subscriptionInfo.type === wantedType))) {
                item = it;
                break;
            }
        }
        if (!item) {
            item = makeSubscriptionItem(user);
            user.shopItems.push(item);
        } else {
            item.subscriptionInfo = item.subscriptionInfo || {};
            item.subscriptionInfo.expectedExpiration = now + 31536000;
            item.subscriptionInfo.renewer = "APPLE";
            item.subscriptionInfo.renewing = true;
            item.subscriptionInfo.type = wantedType;
            item.subscriptionInfo.tier = "twelve_month";
            item.purchasePrice = 0;
        }

        if (user.health && typeof user.health === "object") {
            user.health.unlimitedHeartsAvailable = true;
        }

        if (!user.trackingProperties || typeof user.trackingProperties !== "object") {
            user.trackingProperties = {};
        }
        var flags = [
            "has_item_immersive_subscription",
            "has_item_premium_subscription",
            "has_item_live_subscription"
        ];
        if (USE_MAX) {
            flags.push("has_item_gold_subscription");
            flags.push("has_item_max_subscription");
        }
        for (var f = 0; f < flags.length; f++) {
            user.trackingProperties[flags[f]] = true;
        }
        return true;
    }

    function patchBodyString(body) {
        if (typeof body !== "string" || body.length === 0) return { changed: false };
        var parsed;
        try {
            parsed = JSON.parse(body);
        } catch (e) {
            return { changed: false };
        }

        var changed = false;

        // /2023-05-23/batch style: { responses: [ { body: "...", headers: ... }, ... ] }
        if (parsed && Array.isArray(parsed.responses)) {
            for (var i = 0; i < parsed.responses.length; i++) {
                var r = parsed.responses[i];
                if (!r) continue;
                if (typeof r.body === "string") {
                    try {
                        var inner = JSON.parse(r.body);
                        if (isUserObject(inner)) {
                            applyMembership(inner);
                            r.body = JSON.stringify(inner);
                            changed = true;
                        }
                    } catch (e2) { /* non-JSON body: leave untouched */ }
                } else if (r.body && typeof r.body === "object" && isUserObject(r.body)) {
                    applyMembership(r.body);
                    changed = true;
                }
            }
        }

        if (isUserObject(parsed)) {
            applyMembership(parsed);
            changed = true;
        }

        if (!changed) return { changed: false };
        return { changed: true, body: JSON.stringify(parsed) };
    }

    try {
        var result = patchBodyString($response.body);
        if (result.changed) {
            console.log("[Duolingo] patched membership -> " + (USE_MAX ? "GOLD" : "PREMIUM"));
            $done({ body: result.body });
        } else {
            $done({});
        }
    } catch (e) {
        console.log("[Duolingo] error: " + e);
        $done({});
    }
})();
