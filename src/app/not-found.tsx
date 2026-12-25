import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-start justify-center gap-4 p-6">
      <p className="font-mono text-sm font-semibold text-primary">404</p>
      <h1 className="text-3xl tracking-tight">We could not find that page</h1>
      <p className="text-sm text-muted-foreground">The link may be old or mistyped. You can go back to the home page, or visit Help if you need a hand.</p>
      <div className="flex gap-2">
        <Button asChild><Link href="/">Go to home page</Link></Button>
        <Button asChild variant="outline"><Link href="/help">Help</Link></Button>
      </div>
    </div>
  );
}
