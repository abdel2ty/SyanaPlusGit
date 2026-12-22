// Remounts on every route change: a soft fade between pages.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="route-in">{children}</div>;
}
