import { AlertCircle } from 'lucide-react';
import { isFirebaseConfigured } from '../firebase/config';

export function FirebaseSetupBanner() {
  if (isFirebaseConfigured) return null;

  return (
    <div className="bg-[#FDF4EA] border-b border-[#E8DCC7] px-4 py-4">
      <div className="mx-auto max-w-6xl flex items-start gap-3 text-sm text-[#252B26]">
        <AlertCircle className="h-5 w-5 text-[#9B6334] shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <p className="font-semibold">Firebase configuration required</p>
          <p className="mt-1 text-[#5E5245] leading-relaxed">
            Pustaka requires a valid Firebase project to enable authentication, Firestore book records,
            and cover uploads. Copy <code className="font-mono text-xs">.env.example</code> to{' '}
            <code className="font-mono text-xs">.env</code> and fill in your{' '}
            <code className="font-mono text-xs">VITE_FIREBASE_*</code> variables, or verify{' '}
            <code className="font-mono text-xs">firebase-applet-config.json</code>.
          </p>
        </div>
      </div>
    </div>
  );
}
