"use client";
import { useActionState } from "react";
import { saveDraft, submitReview, reviewProvider } from "@/modules/providers/actions";
import type { ProviderDetails, QueueItem } from "@/modules/providers/schema";
type Service = { id: string; name: string; category_id: string };
type Category = { id: string; name: string };
export function ProviderForm({ details, services, categories }: { details: ProviderDetails | null; services: Service[]; categories: Category[] }) {
  const [state, action, pending] = useActionState(saveDraft, {}); const [submitted, submit, submitting] = useActionState(submitReview, {});
  const editable = !details || ["draft", "needs_correction", "rejected"].includes(details.status);
  return <><p>Review status: <strong>{details?.status.replaceAll("_", " ") ?? "not started"}</strong></p>{details?.feedback && <p>Review feedback: {details.feedback}</p>}
  {editable && <><p>Describe your services and availability. Do not include identity documents or sensitive personal information. Indicative prices are in paise; 100 paise = ₹1.</p><form action={action} className="provider-form"><fieldset disabled={pending}>
  <div className="field"><label htmlFor="bio">Professional introduction</label><textarea id="bio" name="bio" required maxLength={2000} defaultValue={details?.bio}/></div>
  <div className="field"><label htmlFor="experience">Years of experience</label><input id="experience" name="experience" type="number" min="0" max="80" required defaultValue={details?.experience ?? 0}/></div>
  <div className="field"><label htmlFor="availability">Typical availability</label><textarea id="availability" name="availability" required maxLength={500} defaultValue={details?.availability}/></div>
  <fieldset><legend>Services and indicative prices</legend>{categories.map(category => <div key={category.id}><h3>{category.name}</h3>{services.filter(s => s.category_id === category.id).map(service => { const selected=details?.services.find(s => s.serviceId === service.id); return <div className="service-choice" key={service.id}><label><input type="checkbox" name="service" value={service.id} defaultChecked={!!selected}/> {service.name}</label><label>Price in paise <input name={`price-${service.id}`} type="number" min="0" max="100000000" defaultValue={selected?.priceMinor ?? 0}/></label></div>; })}</div>)}</fieldset>
  <div className="field"><label htmlFor="areas">Service areas, one per line: pincode, locality</label><textarea id="areas" name="areas" required defaultValue={details?.areas.map(a => `${a.pincode}, ${a.locality}`).join("\n")}/></div>
  <p role={state.success ? "status" : "alert"} aria-live="polite">{state.message}</p><button className="button button-primary" disabled={pending}>{pending ? "Saving..." : "Save profile"}</button></fieldset></form>
  {details && <form action={submit}><p role={submitted.success ? "status" : "alert"} aria-live="polite">{submitted.message}</p><button className="button button-secondary" disabled={submitting}>{submitting ? "Submitting..." : "Submit for review"}</button></form>}</>}
  {!editable && <p>Your profile is {details?.status.replaceAll("_", " ")}. Changes are unavailable while it is in this state.</p>}</>;
}
export function ReviewForm({ item }: { item: QueueItem }) {
  const [state, action, pending] = useActionState(reviewProvider, {}); const available = item.status === "submitted" || item.status === "approved";
  if (!available) return null;
  return <form action={action} className="provider-form"><input type="hidden" name="providerId" value={item.id}/><input type="hidden" name="expectedStatus" value={item.status}/><fieldset disabled={pending}><div className="field"><label htmlFor={`reason-${item.id}`}>Review reason</label><textarea id={`reason-${item.id}`} name="reason" required maxLength={1000}/></div><div className="field"><label htmlFor={`decision-${item.id}`}>Decision</label><select id={`decision-${item.id}`} name="decision" required defaultValue=""><option value="" disabled>Select a decision</option>{item.status === "submitted" ? <><option value="approved">Approve</option><option value="needs_correction">Request correction</option><option value="rejected">Reject</option></> : <option value="suspended">Suspend</option>}</select></div><p role={state.success ? "status" : "alert"} aria-live="polite">{state.message}</p><button className="button button-primary" disabled={pending}>{pending ? "Recording..." : "Record decision"}</button></fieldset></form>;
}
