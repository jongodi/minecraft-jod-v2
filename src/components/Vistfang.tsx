import { Fragment } from 'react';
import { SERVER_IP } from '@/components/badlands/data';

/** The server's address as it is to be read off the screen and typed into the
    game: one of the typeface's own pixels more on either side of each dot, so
    no letter's tail or foot is taken for part of it. It is the spacing of the
    dot and the letter before it, which a line under the address runs through. */
export const Vistfang = () => SERVER_IP.split('.').map((part, i, all) => (
  i === all.length - 1 ? part : <Fragment key={part}>{part.slice(0, -1)}<span style={{ letterSpacing: '0.125em' }}>{part.slice(-1)}.</span></Fragment>
));
