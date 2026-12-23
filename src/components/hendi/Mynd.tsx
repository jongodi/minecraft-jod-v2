/** One of the sixteen by sixteen pictures in public/hendi/hlutir.png. */
export default function Mynd({ n, className }: { n: number; className?: string }) {
  return <span className={`h-ic${className ? ` ${className}` : ''}`} style={{ '--n': n } as React.CSSProperties} aria-hidden="true" />;
}
