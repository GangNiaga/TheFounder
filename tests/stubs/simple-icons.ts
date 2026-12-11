// Stub for simple-icons — rolldown/oxc in vitest can't parse the full ESM package.
// brand-logos.tsx imports * as simpleIcons and looks up si<Slug> keys; stub exports
// blank icons for every INTEGRATIONS slug so hasBrandMark() returns true.
// Slugs already covered: HANDMADE (slack), LETTERMARK (salesforce, attio, beehiiv,
// openai, plaid, onedrive, canva, gohighlevel, phantom, plaud, superset, vidalytics,
// linkedin). All other slugs need a si* stub below.
export interface SiIcon {
  title: string;
  hex: string;
  path: string;
}

const blank: SiIcon = { title: '', hex: '#000000', path: '' };

export const siGmail: SiIcon | undefined = blank;
export const siWhatsapp: SiIcon | undefined = blank;
export const siDiscord: SiIcon | undefined = blank;
export const siTelegram: SiIcon | undefined = blank;
export const siZoom: SiIcon | undefined = blank;
export const siManychat: SiIcon | undefined = blank;
export const siFathom: SiIcon | undefined = blank;
export const siNotion: SiIcon | undefined = blank;
export const siAirtable: SiIcon | undefined = blank;
export const siGooglesheets: SiIcon | undefined = blank;
export const siGoogledocs: SiIcon | undefined = blank;
export const siClickup: SiIcon | undefined = blank;
export const siTrello: SiIcon | undefined = blank;
export const siCoda: SiIcon | undefined = blank;
export const siHubspot: SiIcon | undefined = blank;
export const siZendesk: SiIcon | undefined = blank;
export const siIntercom: SiIcon | undefined = blank;
export const siGithub: SiIcon | undefined = blank;
export const siLinear: SiIcon | undefined = blank;
export const siJira: SiIcon | undefined = blank;
export const siVercel: SiIcon | undefined = blank;
export const siSentry: SiIcon | undefined = blank;
export const siGitlab: SiIcon | undefined = blank;
export const siGooglecalendar: SiIcon | undefined = blank;
export const siCalendly: SiIcon | undefined = blank;
export const siCaldotcom: SiIcon | undefined = blank;
export const siGooglemeet: SiIcon | undefined = blank;
export const siStripe: SiIcon | undefined = blank;
export const siQuickbooks: SiIcon | undefined = blank;
export const siXero: SiIcon | undefined = blank;
export const siPaypal: SiIcon | undefined = blank;
export const siWise: SiIcon | undefined = blank;
export const siRobinhood: SiIcon | undefined = blank;
export const siMailchimp: SiIcon | undefined = blank;
export const siGoogleanalytics: SiIcon | undefined = blank;
export const siMeta: SiIcon | undefined = blank;
export const siBuffer: SiIcon | undefined = blank;
export const siHootsuite: SiIcon | undefined = blank;
export const siZernio: SiIcon | undefined = blank;
export const siWebinarjam: SiIcon | undefined = blank;
export const siVidalytics: SiIcon | undefined = blank;
export const siTrakyo: SiIcon | undefined = blank;
export const siGoogledrive: SiIcon | undefined = blank;
export const siDropbox: SiIcon | undefined = blank;
export const siBox: SiIcon | undefined = blank;
export const siObsidian: SiIcon | undefined = blank;
export const siAnthropic: SiIcon | undefined = blank;
export const siZapier: SiIcon | undefined = blank;
export const siMake: SiIcon | undefined = blank;
export const siN8n: SiIcon | undefined = blank;
export const siFigma: SiIcon | undefined = blank;
export const siMiro: SiIcon | undefined = blank;
export const siLoom: SiIcon | undefined = blank;
export const siTypeform: SiIcon | undefined = blank;
export const siArcads: SiIcon | undefined = blank;
export const siForeplay: SiIcon | undefined = blank;
export const siApify: SiIcon | undefined = blank;
export const siInstagram: SiIcon | undefined = { title: 'Instagram', hex: '#FF0069', path: '' };
export const siYoutube: SiIcon | undefined = { title: 'YouTube', hex: '#FF0000', path: '' };
