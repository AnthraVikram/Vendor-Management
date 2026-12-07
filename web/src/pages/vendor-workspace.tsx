import { useEffect, useState } from 'react';
import { VendorDetail } from './vendor-detail';
import { Vendors } from './vendors';

// VM-004-FR-036 (approved T024-F, T024-G; research R-08): at 1150 pixels and wider the vendor directory and the
// selected vendor form one workspace. The address (#/vendors/:id) is the selection, so links, reload and back and
// forward work; narrower screens keep the separate directory and profile pages as built.

const WIDE = '(min-width: 1150px)';

function useWide(): boolean {
  const query = typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(WIDE) : null;
  const [wide, setWide] = useState(Boolean(query?.matches));
  useEffect(() => {
    if (!query) return;
    const update = () => setWide(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, [query]);
  return wide;
}

export function VendorWorkspace({ id, onTitle }: { id: string; onTitle?: (name: string) => void }) {
  const wide = useWide();
  if (!wide) return <VendorDetail id={id} onTitle={onTitle} />;
  return (
    <div className="vendor-workspace">
      <Vendors pane={{ selectedId: id }} openVendor={(vendorId) => { window.location.hash = `/vendors/${vendorId}`; }} />
      <div className="vendor-workspace-detail">
        <VendorDetail key={id} id={id} onTitle={onTitle} />
      </div>
    </div>
  );
}
