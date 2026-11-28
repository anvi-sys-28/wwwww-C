import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-4">
      <h2 className="text-2xl font-black mb-2">404 - Page Not Found</h2>
      <p className="text-neutral-400 text-sm mb-4">Could not find requested resource</p>
      <Link
        href="/"
        className="px-4 py-2 bg-amber-500 text-black font-black text-xs rounded-full hover:bg-amber-400 transition-all uppercase tracking-wider"
      >
        Return Home
      </Link>
    </div>
  );
}
