"use client";

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { LEGAL } from './legalContent';

// Opens a policy as a pop-up when the address has ?legal=privacy | cookies | security, so each one has a shareable link.
export default function LegalDialog() {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const slug = params.get('legal');
  const doc = slug ? LEGAL[slug] : undefined;

  const close = () => {
    const next = new URLSearchParams(params.toString());
    next.delete('legal');
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  return (
    <Dialog open={!!doc} onOpenChange={(o) => { if (!o) close(); }}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        {doc && (
          <>
            <DialogHeader>
              <DialogTitle className="text-xl">{doc.title}</DialogTitle>
              <DialogDescription>{doc.lead}</DialogDescription>
            </DialogHeader>
            {doc.body}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
