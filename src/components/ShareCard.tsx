import { useEffect, useState } from 'react';
import { Copy, Share2 } from 'lucide-react';
import { toast } from './ui';

export function useQr(text: string, width = 640) {
  const [src, setSrc] = useState('');
  useEffect(() => { let live = true; void import('qrcode').then((m) => m.default.toDataURL(text, { margin: 1, width, errorCorrectionLevel: 'L', color: { dark: '#10253c', light: '#ffffff' } })).then((u) => live && setSrc(u), () => live && setSrc('')); return () => { live = false; }; }, [text, width]);
  return src;
}
export function ShareCard({ link, title, text }: { link: string; title: string; text: string }) {
  const qr = useQr(link);
  const copy = async () => { try { await navigator.clipboard.writeText(link); toast('Link copied'); } catch { toast('Copying is blocked here. Use the QR code.'); } };
  return (
    <div className="grid justify-items-center gap-5"><div className="rounded-3xl border border-line bg-white p-3">{qr ? <img src={qr} alt={`QR code: ${title}`} className="h-64 w-64" /> : <div className="h-64 w-64" />}</div>
      <div className="grid w-full grid-cols-2 gap-3">{'share' in navigator && <button className="btn btn-main" onClick={() => void navigator.share({ title, text, url: link }).catch(() => {})}><Share2 size={20} />Share</button>}<button className={`btn btn-line ${'share' in navigator ? '' : 'col-span-2'}`} onClick={() => void copy()}><Copy size={20} />Copy link</button></div></div>
  );
}
