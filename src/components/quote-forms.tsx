"use client";
import { useActionState } from "react";
import { submitQuote,withdrawQuote } from "@/modules/quotes/actions";
import type { QuoteContext } from "@/modules/quotes/schema";
export function QuoteForm({context,keyValue}:{context:QuoteContext;keyValue:string}){
 const [state,action,pending]=useActionState(submitQuote,{});
 return <form action={action} className="provider-form"><input type="hidden" name="key" value={keyValue}/><input type="hidden" name="request" value={context.id}/><input type="hidden" name="requestRevision" value={context.revision}/><input type="hidden" name="previous" value={context.currentQuote?.id??""}/><fieldset disabled={pending}>
 <div className="field"><label htmlFor="scope">Work scope</label><textarea id="scope" name="scope" required maxLength={2000}/></div>
 <div className="field"><label htmlFor="items">Cost breakdown</label><p id="items-help">One item per line: description | quantity | price per item in ₹. For example: Labour | 2 | 250.00</p><textarea id="items" name="items" required maxLength={5000} aria-describedby="items-help"/></div>
 <div className="field"><label htmlFor="duration">Estimated duration (minutes)</label><input id="duration" name="duration" type="number" min="1" max="525600" required/></div>
 <div className="field"><label htmlFor="exclusions">Exclusions (optional)</label><textarea id="exclusions" name="exclusions" maxLength={1000}/></div>
 <div className="field"><label htmlFor="start">Available from (India time)</label><input id="start" name="start" type="datetime-local" required/></div><div className="field"><label htmlFor="end">Available until (India time)</label><input id="end" name="end" type="datetime-local" required/></div><div className="field"><label htmlFor="expires">Valid until (India time)</label><input id="expires" name="expires" type="datetime-local" required/></div>
 <p>The total is calculated from the item quantities and prices when submitted. Submitting a revision replaces your current quotation.</p><p role="alert" aria-live="polite">{state.message}</p><button className="button button-primary" disabled={pending}>{pending?"Submitting...":context.currentQuote?"Submit revision":"Submit quotation"}</button></fieldset></form>;
}
export function WithdrawQuote({id,version}:{id:string;version:number}){const [state,action,pending]=useActionState(withdrawQuote,{});return <form action={action}><input type="hidden" name="id" value={id}/><input type="hidden" name="version" value={version}/><label><input type="checkbox" required/> Withdraw this quotation.</label><p role="alert">{state.message}</p><button className="button button-secondary" disabled={pending}>{pending?"Withdrawing...":"Withdraw quotation"}</button></form>;}
