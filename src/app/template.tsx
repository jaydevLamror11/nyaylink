/** Every page change fades the new page in. Opacity only, so fixed headers keep their position, and it is switched off by reduced-motion. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="nl-page-in">{children}</div>;
}
