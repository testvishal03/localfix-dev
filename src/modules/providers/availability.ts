export const DAYS=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"] as const;
export function parseAvailability(value:string|undefined){
 const text=value??"";const match=text.match(/^((?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)(?:, (?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday))*): (\d{2}:\d{2})-(\d{2}:\d{2}) \(India time\)(?:\. ([\s\S]*))?$/);
 return match?{days:match[1].split(", "),start:match[2],end:match[3],notes:match[4]??""}:{days:[] as string[],start:"",end:"",notes:text};
}
