/** One of the sixteen by sixteen pictures in public/sneid/hlutir.png. */
export default function Mynd({ n, className }: { n: number; className?: string }) {
  return <span className={`sn-ic${className ? ` ${className}` : ''}`} style={{ '--n': n } as React.CSSProperties} aria-hidden="true" />;
}
