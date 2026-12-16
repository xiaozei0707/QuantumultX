(function () {
    var USE_MAX = true; // true = Max (GOLD)；false = Super (PREMIUM)
    var now = Math.floor(Date.now() / 1000);
    // 账单/到期日期固定为 3039-04-27（Asia/Shanghai，当天 23:59:59）
    var BILL_DATE = 33744441599;
    var VENDOR_ID = "303904270000000";
    var MAX_PRODUCT = "com.duolingo.DuolingoMobile.subscription.Gold.TwelveMonth.24Q2Max.168";
    var SUPER_PRODUCT = "com.duolingo.DuolingoMobile.subscription.Premium.TwelveMonth.26Q3FP230D.Trial30.120";

    function makeSubscriptionItem(user) {
        var isMax = USE_MAX;
        return {
            id: isMax ? "gold_subscription" : "premium_subscription",
            itemName: isMax ? "gold_subscription" : "premium_subscription",
            purchaseId: isMax ? "gold_subscription_local" : "premium_subscription_local",
            purchaseDate: now - 172800,
            purchasePrice: 0,
            quantity: 1,
            purchasedByUserId: user && user.id !== undefined ? user.id : undefined,
            subscriptionInfo: {
                currency: "USD",
                expectedExpiration: BILL_DATE,
                isFreeTrialPeriod: true,
                isIntroOfferPeriod: false,
                isInBillingRetryPeriod: false,
                periodLength: 12,
                price: 0,
                productId: isMax ? MAX_PRODUCT : SUPER_PRODUCT,
                renewer: "APPLE",
                renewing: true,
                renewingType: "APPLE",
                renewingIsFamilyPlan: false,
                tier: "twelve_month",
                type: isMax ? "gold" : "premium",
                vendorPurchaseId: VENDOR_ID,
                promotionalOfferId: ""
            },
            familyPlanInfo: {
                ownerId: user && user.id !== undefined ? user.id : 0,
                secondaryMembers: [],
                inviteToken: "local-" + VENDOR_ID,
                pendingInvites: [],
                pendingInviteSuggestions: []
            }
        };
    }

    function makeSubscriptionConfig() {
        return {
            vendorPurchaseId: VENDOR_ID,
            isInBillingRetryPeriod: false,
            isInGracePeriod: false,
            pauseStart: BILL_DATE,
            pauseEnd: null,
            productId: USE_MAX ? MAX_PRODUCT : SUPER_PRODUCT,
            receiptSource: 1,
            expirationTimestamp: BILL_DATE * 1000,
            isFreeTrialPeriod: true,
            itemType: USE_MAX ? "gold_subscription" : "premium_subscription"
        };
    }

    function isUserObject(o) {
        return !!o && typeof o === "object" && !Array.isArray(o) &&
            (o.subscriberLevel !== undefined ||
             o.shopItems !== undefined ||
             (o.id !== undefined && o.trackingProperties !== undefined));
    }

    function updateSubscriptionItem(item, user) {
        item.subscriptionInfo = item.subscriptionInfo || {};
        item.itemName = item.itemName || (USE_MAX ? "gold_subscription" : "premium_subscription");
        item.purchaseId = item.purchaseId || (USE_MAX ? "gold_subscription_local" : "premium_subscription_local");
        item.purchasePrice = 0;
        item.purchasedByUserId = item.purchasedByUserId !== undefined
            ? item.purchasedByUserId
            : (user && user.id !== undefined ? user.id : undefined);

        var info = item.subscriptionInfo;
        info.currency = "USD";
        info.expectedExpiration = BILL_DATE;
        info.isFreeTrialPeriod = true;
        info.isIntroOfferPeriod = false;
        info.isInBillingRetryPeriod = false;
        info.periodLength = 12;
        info.price = 0;
        info.productId = USE_MAX ? MAX_PRODUCT : SUPER_PRODUCT;
        info.renewer = "APPLE";
        info.renewing = true;
        info.renewingType = "APPLE";
        info.renewingIsFamilyPlan = false;
        info.tier = "twelve_month";
        info.type = USE_MAX ? "gold" : "premium";
        info.vendorPurchaseId = VENDOR_ID;
        info.promotionalOfferId = "";

        if (!item.familyPlanInfo || typeof item.familyPlanInfo !== "object") {
            item.familyPlanInfo = {
                ownerId: user && user.id !== undefined ? user.id : 0,
                secondaryMembers: [],
                inviteToken: "local-" + VENDOR_ID,
                pendingInvites: [],
                pendingInviteSuggestions: []
            };
        }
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
        }
        updateSubscriptionItem(item, user);

        if (!Array.isArray(user.subscriptionConfigs)) user.subscriptionConfigs = [];
        var config = null;
        var wantedItemType = USE_MAX ? "gold_subscription" : "premium_subscription";
        var wantedProduct = USE_MAX ? MAX_PRODUCT : SUPER_PRODUCT;
        for (var c = 0; c < user.subscriptionConfigs.length; c++) {
            var cfg = user.subscriptionConfigs[c];
            if (cfg && (cfg.itemType === wantedItemType || cfg.productId === wantedProduct)) {
                config = cfg;
                break;
            }
        }
        if (!config) {
            config = makeSubscriptionConfig();
            user.subscriptionConfigs.push(config);
        } else {
            config.vendorPurchaseId = VENDOR_ID;
            config.isInBillingRetryPeriod = false;
            config.isInGracePeriod = false;
            config.pauseStart = BILL_DATE;
            config.pauseEnd = null;
            config.productId = wantedProduct;
            config.receiptSource = 1;
            config.expirationTimestamp = BILL_DATE * 1000;
            config.isFreeTrialPeriod = true;
            config.itemType = wantedItemType;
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
        if (USE_MAX) {
            user.trackingProperties.monetizable_status = "free_trial_owner_max";
        }

        if (USE_MAX) {
            if (!user.timerBoostConfig || typeof user.timerBoostConfig !== "object") {
                user.timerBoostConfig = {};
            }
            user.timerBoostConfig.timerBoosts = 8;
            user.timerBoostConfig.hasPurchasedTimerBoost = true;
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
