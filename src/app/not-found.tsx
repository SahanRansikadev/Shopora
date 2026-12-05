import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="customer-state">
      <h1>Page not found</h1>
      <p>The page you requested does not exist.</p>
      <Link className="button button-primary" href="/">Return to Shopora</Link>
    </main>
  );
}
