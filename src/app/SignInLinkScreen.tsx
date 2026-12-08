/**
 * app/SignInLinkScreen.tsx - a welcome or sign-in link opens while this browser is signed in (approved mockup
 * MOCKUP_MULTI_SIGNIN_2026-12-08, screen 2; decision 4A: always ask first, never switch silently). AppGate
 * draws it instead of the Portal and does what the buttons say:
 *   create  Continue as Y: Microsoft's create-account for Y. X stays in this browser.
 *   signin  Sign in as Y: switch to Y when Y is already here, else Microsoft's sign-in with Y filled in.
 *   same    Welcome back: Continue opens the Portal as the sign-in in use.
 * Stay as X carries on as X (the link's email is dropped from the address).
 */
import type { LinkScreen } from '../arion/build/signInLink';

export interface SignInLinkScreenProps {
  screen: LinkScreen;
  /** The email signed in now. */
  signedInEmail: string;
  /** The business the sign-in in use last opened, when known (Welcome back). */
  businessName?: string | null;
  onContinue: () => void;
  onStay: () => void;
}

export function SignInLinkScreen({ screen, signedInEmail, businessName, onContinue, onStay }: SignInLinkScreenProps) {
  const me = signedInEmail;
  const them = screen.email;
  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10" data-testid="signin-link-screen" data-kind={screen.kind}>
      <div className="mx-auto max-w-md rounded-2xl border border-gray-200 bg-white px-5 py-6 text-center shadow-sm">
        {screen.kind === 'create' && (
          <>
            <div className="text-3xl" aria-hidden="true">&#128100;</div>
            <h1 className="mt-2 break-words text-lg font-semibold text-gray-900">You&apos;re signed in as {me}</h1>
            <p className="mt-2 break-words text-gray-700">This link is for {them}. Continue as {them}?</p>
            <button type="button" data-testid="link-continue" onClick={onContinue}
              className="mt-4 block w-full break-words rounded-lg bg-[#EF6C33] px-4 py-3 font-semibold text-white hover:bg-[#d75a25]">
              Continue as {them}
            </button>
            <button type="button" data-testid="link-stay" onClick={onStay}
              className="mt-2 block w-full break-words rounded-lg border border-gray-300 bg-white px-4 py-3 font-semibold text-gray-800 hover:bg-gray-50">
              Stay as {me}
            </button>
            <p className="mt-3 break-words text-sm text-gray-500">
              &quot;Continue&quot; opens Microsoft&apos;s create-account for {them}. {me} stays in this browser.
            </p>
          </>
        )}
        {screen.kind === 'signin' && (
          <>
            <div className="text-3xl" aria-hidden="true">&#128273;</div>
            <h1 className="mt-2 break-words text-lg font-semibold text-gray-900">{them} already has a sign-in</h1>
            <p className="mt-2 break-words text-gray-700">You&apos;re signed in as {me}. Sign in as {them} instead?</p>
            <button type="button" data-testid="link-continue" onClick={onContinue}
              className="mt-4 block w-full break-words rounded-lg bg-[#EF6C33] px-4 py-3 font-semibold text-white hover:bg-[#d75a25]">
              Sign in as {them}
            </button>
            <button type="button" data-testid="link-stay" onClick={onStay}
              className="mt-2 block w-full break-words rounded-lg border border-gray-300 bg-white px-4 py-3 font-semibold text-gray-800 hover:bg-gray-50">
              Stay as {me}
            </button>
            <p className="mt-3 text-sm text-gray-500">
              No second account is created. Microsoft&apos;s sign-in opens with the email filled in.
            </p>
          </>
        )}
        {screen.kind === 'same' && (
          <>
            <div className="text-3xl" aria-hidden="true">&#9989;</div>
            <h1 className="mt-2 text-lg font-semibold text-gray-900">Welcome back</h1>
            <p className="mt-2 text-gray-700">
              This link is for the sign-in you are already using. Taking you to {businessName || 'your business'}.
            </p>
            <button type="button" data-testid="link-continue" onClick={onContinue}
              className="mt-4 block w-full rounded-lg bg-[#EF6C33] px-4 py-3 font-semibold text-white hover:bg-[#d75a25]">
              Continue
            </button>
          </>
        )}
      </div>
    </div>
  );
}
