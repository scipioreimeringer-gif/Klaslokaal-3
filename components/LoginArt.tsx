// v97: decorative illustration of the sign-in screen (globe on an open book, two language bubbles) — inline SVG, no request.
export function LoginArt(){
 return <svg className="auth-art" viewBox="0 0 240 150" aria-hidden="true" focusable="false">
  <defs>
   <linearGradient id="la-globe" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#6fd6cb"/><stop offset="1" stopColor="#14968c"/></linearGradient>
  </defs>
  <ellipse cx="68" cy="124" rx="58" ry="20" fill="#e2f5f1"/><ellipse cx="174" cy="122" rx="56" ry="19" fill="#e2f5f1"/>
  <circle cx="120" cy="70" r="44" fill="url(#la-globe)"/>
  <path d="M93 46c8-6 17-5 22 0 4 5-2 9 3 14 5 4 1 11-6 11-6 0-7 7-13 7-6-1-9-8-8-15 1-6-5-11 2-17z" fill="#bff0e7" opacity=".85"/>
  <path d="M128 36c7-2 15 1 20 6-3 4-9 3-11 8-2 4 4 8 1 12-4 4-11 1-13-4-2-6-6-8-5-14 1-4 4-7 8-8z" fill="#bff0e7" opacity=".85"/>
  <path d="M140 76c6-2 12 1 15 6-2 7-9 12-15 11-4-1-5-6-3-10 1-3 0-6 3-7z" fill="#bff0e7" opacity=".85"/>
  <path d="M56 108q32-14 64-2v28q-32-12-64 2z" fill="#fff" stroke="#14968c" strokeWidth="3" strokeLinejoin="round"/>
  <path d="M184 108q-32-14-64-2v28q32-12 64 2z" fill="#fff" stroke="#14968c" strokeWidth="3" strokeLinejoin="round"/>
  <path d="M66 114q22-8 44-1M66 122q22-8 44-1M130 113q22-7 44 1M130 121q22-7 44 1" fill="none" stroke="#bfe6e0" strokeWidth="2.2" strokeLinecap="round"/>
  <path d="M50 113v26q35-12 70 3 35-15 70-3v-26" fill="none" stroke="#0f7d76" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round"/>
  <rect x="20" y="24" width="48" height="40" rx="14" fill="#0f7d76"/><path d="M34 62l-6 12 16-11z" fill="#0f7d76"/>
  <text x="44" y="52" textAnchor="middle" fontSize="24" fontWeight="800" fill="#fff" fontFamily="var(--font-display),sans-serif">{'A'}</text>
  <rect x="172" y="46" width="48" height="40" rx="14" fill="#2bb3a3"/><path d="M206 84l6 12-16-11z" fill="#2bb3a3"/>
  <text x="196" y="74" textAnchor="middle" fontSize="22" fontWeight="700" fill="#fff">{'文'}</text>
  <path d="M156 18l4-10M166 26l10-7M170 37l11-1" stroke="#f4b740" strokeWidth="4" strokeLinecap="round"/>
 </svg>
}

/** The Google "G" mark for the sign-in button (Google's sign-in branding guidelines). */
export function GoogleG({size=20}:{size?:number}){
 return <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
 </svg>
}
