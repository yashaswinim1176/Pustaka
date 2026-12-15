import { AlertCircle } from 'lucide-react';
import { isFirebaseConfigured } from '../firebase/config';

export function FirebaseSetupBanner() {
  if (isFirebaseConfigured) return null;

  return (
    <div className="bg-[#2B2014]/85 backdrop-blur-md border-b border-[#D99A63]/30 px-4 py-4">
      <div className="mx-auto max-w-6xl flex items-start gap-3 text-sm text-[#F7F4EB]">
        <AlertCircle className="h-5 w-5 text-[#D99A63] shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <p className="font-semibold">Firebase configuration required</p>
          <p className="mt-1 text-[#E8DCC7]/85 leading-relaxed">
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
