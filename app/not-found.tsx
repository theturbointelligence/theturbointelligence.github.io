import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap py-24">
      <h1 className="text-3xl font-semibold text-navy">Page not found</h1>
      <p className="mt-4 text-muted">
        The page you asked for isn&apos;t here. <Link href="/" className="text-blue underline">Go to the home page</Link>.
      </p>
    </div>
  );
}
