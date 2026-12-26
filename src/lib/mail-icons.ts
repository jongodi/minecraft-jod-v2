// The small pictures in a letter: beside the welcome's list (src/lib/email-copy.ts,
// welcomeLetter) and on the way back to the site at its foot. They are the site's
// own items (public/sneid/hlutir.png), a file each in public/email since a mail
// app cannot cut one out of a sheet; scripts/sneid/bref.py writes them.

export const MAIL_ICONS = { wall: 'veggur', board: 'taflan', fire: 'kvold', wanted: 'eftirlyst', map: 'heimur' } as const;
export type MailIcon = keyof typeof MAIL_ICONS;
export const isMailIcon = (v: unknown): v is MailIcon => typeof v === 'string' && Object.hasOwn(MAIL_ICONS, v);

/** Where a small picture is. */
export const iconUrl = (assets: string, icon: MailIcon) => `${assets}/email/${MAIL_ICONS[icon]}.png`;
