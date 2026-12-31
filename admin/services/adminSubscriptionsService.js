import {
  adminApiRequest,
  buildQuery,
  encodePathSegment,
} from "./adminApiClient";

function subscriptionPath(subscriptionId, action = "") {
  const base = `/admin/subscriptions/${encodePathSegment(subscriptionId, "Subscription ID")}`;
  return action ? `${base}/${action}` : base;
}

export const adminSubscriptionsService = {
  getSubscriptions(params = {}) {
    const query = buildQuery(
      { ...params, planId: params.planId || params.plan },
      ["page", "limit", "status", "planId"],
    );
    return adminApiRequest(`/admin/subscriptions${query}`);
  },

  getSubscriptionStats() {
    return adminApiRequest("/admin/subscriptions/stats");
  },

  getSubscriptionDetail(subscriptionId) {
    return adminApiRequest(subscriptionPath(subscriptionId));
  },

  changePlan(subscriptionId, settings = {}) {
    return adminApiRequest(subscriptionPath(subscriptionId, "plan"), {
      method: "PATCH",
      body: JSON.stringify({
        planId: settings.planId || settings.newPlanId,
        billingCycle: settings.billingCycle,
      }),
    });
  },

  grantTrial(subscriptionId, settings = {}) {
    return adminApiRequest(subscriptionPath(subscriptionId, "trial"), {
      method: "PATCH",
      body: JSON.stringify({ days: Number(settings.days ?? settings.durationDays ?? 14) }),
    });
  },

  extendTrial(subscriptionId, settings = {}) {
    return this.grantTrial(subscriptionId, {
      days: settings.days ?? settings.additionalDays ?? 7,
    });
  },

  cancelSubscription(subscriptionId, reason) {
    return adminApiRequest(subscriptionPath(subscriptionId, "cancel"), {
      method: "PATCH",
      body: JSON.stringify({ reason: String(reason || "") }),
    });
  },


  reactivate(subscriptionId, settings = {}) {
    const days = typeof settings === "number" ? settings : settings.days;
    return adminApiRequest(subscriptionPath(subscriptionId, "reactivate"), {
      method: "PATCH",
      body: JSON.stringify({ days: Number(days ?? 30) }),
    });
  },

  updateEntitlement(subscriptionId, settings = {}) {
    return adminApiRequest(subscriptionPath(subscriptionId, "entitlement"), {
      method: "PATCH",
      body: JSON.stringify({
        days: Number(settings.days ?? 30),
        reason: String(settings.reason || ""),
      }),
    });
  },


  recordOfflinePayment(subscriptionId, settings = {}) {
    return adminApiRequest(subscriptionPath(subscriptionId, "offline-payment"), {
      method: "POST",
      body: JSON.stringify({
        userId: settings.userId,
        planId: settings.planId,
        billingCycle: settings.billingCycle,
        amount: Number(settings.amount),
        paymentReference: settings.paymentReference || settings.providerReference || settings.ref,
        notes: settings.notes || settings.reason || "",
      }),
    });
  },
};
