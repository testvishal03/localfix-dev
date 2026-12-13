// The database rechecks these conditions under lock; this only controls the review UI.
export function canReviewQuotation(request:{status:string;revision:number},quote:{request_revision:number;status:string;expires_at:string;proposed_start:string},now=Date.now()){
 return request.status==="open"&&request.revision===quote.request_revision&&quote.status==="submitted"&&Date.parse(quote.expires_at)>now&&Date.parse(quote.proposed_start)>now;
}
