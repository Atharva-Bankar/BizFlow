import { useEffect, useRef, useState } from 'react';
import { useTheme } from '../context/ThemeContext';

const GOOGLE_SCRIPT = 'https://accounts.google.com/gsi/client';
let googleScriptPromise;

const loadGoogleIdentity = () => {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!googleScriptPromise) {
    googleScriptPromise = new Promise((resolve, reject) => {
      const existingScript = document.querySelector(`script[src="${GOOGLE_SCRIPT}"]`);
      const script = existingScript || document.createElement('script');
      script.src = GOOGLE_SCRIPT;
      script.async = true;
      script.defer = true;
      script.onload = resolve;
      script.onerror = () => {
        googleScriptPromise = undefined;
        reject(new Error('Google Identity Services failed to load'));
      };
      if (!existingScript) document.head.appendChild(script);
    });
  }
  return googleScriptPromise;
};

// Official Google Multi-Color SVG Icon
const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" className="google-mark-svg">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.66v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.15z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.24v3.15C3.26 21.36 7.33 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.24C.45 8.16 0 9.94 0 12s.45 3.84 1.24 5.42l4.04-3.15z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.24 6.58l4.04 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
    />
  </svg>
);

const GoogleSignIn = ({ onCredential, disabled = false, onError }) => {
  const buttonRef = useRef(null);
  const onCredentialRef = useRef(onCredential);
  const onErrorRef = useRef(onError);
  const [scriptError, setScriptError] = useState(false);
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const { theme } = useTheme();

  useEffect(() => {
    onCredentialRef.current = onCredential;
    onErrorRef.current = onError;
  }, [onCredential, onError]);

  useEffect(() => {
    if (!clientId || !buttonRef.current) return undefined;
    let active = true;

    loadGoogleIdentity().then(() => {
      if (!active || !buttonRef.current) return;
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: (response) => {
          if (response.credential) onCredentialRef.current(response.credential);
          else onErrorRef.current?.();
        },
      });
      buttonRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(buttonRef.current, {
        type: 'standard',
        theme: theme === 'dark' ? 'filled_black' : 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'rectangular',
        logo_alignment: 'left',
        width: Math.floor(buttonRef.current.getBoundingClientRect().width || 340),
      });
    }).catch(() => {
      if (active) setScriptError(true);
    });

    return () => { active = false; };
  }, [clientId, theme]);

  if (!clientId) {
    return (
      <div className="google-signin-wrap">
        <button
          className="google-signin-fallback"
          type="button"
          disabled
          aria-label="Continue with Google"
          title="Google sign-in is not configured yet. (Set VITE_GOOGLE_CLIENT_ID in environment)"
        >
          <GoogleIcon />
          <span>Continue with Google</span>
        </button>
      </div>
    );
  }

  if (scriptError) {
    return (
      <div className="google-signin-wrap">
        <button className="google-signin-fallback" type="button" disabled>
          <GoogleIcon />
          <span>Continue with Google</span>
        </button>
      </div>
    );
  }

  return (
    <div className="google-signin-wrap">
      <div className="google-signin-control">
        <div ref={buttonRef} className="google-signin-button" aria-label="Continue with Google" />
        {disabled && <div className="google-signin-loading">Connecting...</div>}
      </div>
    </div>
  );
};

export default GoogleSignIn;