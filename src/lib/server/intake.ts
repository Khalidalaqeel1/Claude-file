import "server-only";
import { pickCustomer } from "../metrics";
import { CONSENT_VERSION, type Lead, type Sector } from "../schemas";
import type { Channel, Customer, Tables } from "../types";
import type { Store } from "./store";

type Attr = Partial<Pick<Tables["events"], "page" | "product" | "sector" | "utm_source" | "utm_medium" | "utm_campaign">>;
const attr = (a: Attr) => ({
  page: a.page ?? null, product: a.product ?? null, sector: a.sector ?? null,
  utm_source: a.utm_source ?? null, utm_medium: a.utm_medium ?? null, utm_campaign: a.utm_campaign ?? null,
});

/** Finds the business behind a phone, or records a new one. See pickCustomer for the rules. */
export async function findOrCreateCustomer(store: Store, p: {
  phone: string; business_name?: string | null; business_type?: Sector | null; city?: string | null; channel: Channel; campaign?: string | null;
}): Promise<Customer> {
  const found = pickCustomer(await store.list("customers", { eq: { phone: p.phone } }), p.business_name);
  if (found) {
    const patch: Partial<Customer> = {};
    if (!found.business_name && p.business_name) patch.business_name = p.business_name;
    if (!found.business_type && p.business_type) patch.business_type = p.business_type;
    if (!found.city && p.city) patch.city = p.city;
    if (Object.keys(patch).length) await store.update("customers", found.id, patch);
    return { ...found, ...patch };
  }
  const [row] = await store.insert("customers", [{
    phone: p.phone, business_name: p.business_name ?? null, business_type: p.business_type ?? null, city: p.city ?? null,
    first_channel: p.channel, first_campaign: p.campaign ?? null,
  }]);
  return row;
}

/** A website form submission: customer, inquiry, and the submission event. */
export async function saveLead(store: Store, d: Lead): Promise<string> {
  const customer = await findOrCreateCustomer(store, {
    phone: d.mobile, business_name: d.business_name, business_type: d.business_type, city: d.city, channel: "website", campaign: d.utm_campaign ?? d.utm_source ?? null,
  });
  const [inq] = await store.insert("inquiries", [{
    customer_id: customer.id, channel: "website", business_type: d.business_type, categories: d.categories, city: d.city,
    quantity_note: d.quantity ?? null, spend_band: d.quantity ? null : "unknown", complete: true, locale: d.locale, consent_version: CONSENT_VERSION, ...attr(d),
  }]);
  await store.insert("events", [{ kind: "website_submission", customer_id: customer.id, inquiry_id: inq.id, ...attr(d) }]);
  return inq.id;
}

export { attr };
