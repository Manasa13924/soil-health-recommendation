'use client';
import { useEffect, useRef, useState } from 'react';

export default function GoogleAuthButton({ onSuccess, isDarkMode = true, labelMode = 'signin' }) {
  const buttonContainerRef = useRef(null);
  const [errorMsg, setErrorMsg] = useState('');
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  useEffect(() => {
    if (!clientId) {
      setErrorMsg('Add NEXT_PUBLIC_GOOGLE_CLIENT_ID to .env.local to enable Google Sign-In.');
      return;
    }

    const initializeGoogle = () => {
      if (!window.google?.accounts?.id || !buttonContainerRef.current) return;

      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async (response) => {
          try {
            setErrorMsg('');
            const res = await fetch('/api/auth/google', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ credential: response.credential }),
            });
            const data = await res.json();
            if (!res.ok) {
              setErrorMsg(data.error || 'Google sign-in failed.');
              return;
            }
            onSuccess?.(data.user);
          } catch (err) {
            console.error(err);
            setErrorMsg('Network error during Google sign-in.');
          }
        },
      });

      buttonContainerRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(buttonContainerRef.current, {
        theme: isDarkMode ? 'filled_black' : 'outline',
        size: 'large',
        text: labelMode === 'signup' ? 'signup_with' : 'continue_with',
        shape: 'pill',
        width: 340,
      });
    };

    if (window.google?.accounts?.id) {
      initializeGoogle();
      return;
    }

    const existingScript = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (existingScript) {
      existingScript.addEventListener('load', initializeGoogle);
      return () => existingScript.removeEventListener('load', initializeGoogle);
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initializeGoogle;
    document.head.appendChild(script);

    return () => {
      script.onload = null;
    };
  }, [clientId, isDarkMode, labelMode, onSuccess]);

  return (
    <div className="space-y-2 flex flex-col items-center">
      <div ref={buttonContainerRef} className="w-full flex justify-center min-h-[42px]" />
      {errorMsg && <p className="text-[11px] text-rose-400 text-center">{errorMsg}</p>}
    </div>
  );
}