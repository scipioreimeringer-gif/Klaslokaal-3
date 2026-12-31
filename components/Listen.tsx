'use client';
// v211: the listen button. It only exists when this device has a voice for the language (lib/speech.ts).
import {useEffect, useState} from 'react';
import {Volume2} from 'lucide-react';
import {t} from '../lib/i18n';
import {pickVoice, spoken} from '../lib/speech';

const synth = () => (typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window ? window.speechSynthesis : null);
/** The list of voices often comes a moment after the page. */
export function useVoice(lang: string) {
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(() => pickVoice(synth()?.getVoices() || [], lang));
  useEffect(() => { const s = synth(); if (!s) return; const read = () => setVoice(pickVoice(s.getVoices(), lang)); read(); s.addEventListener?.('voiceschanged', read); return () => s.removeEventListener?.('voiceschanged', read); }, [lang]);
  return voice;
}
export function Listen({text, lang}: {text: string; lang: string}) {
  const voice = useVoice(lang), say = spoken(text), [busy, setBusy] = useState(false);
  useEffect(() => () => { synth()?.cancel(); setBusy(false); }, [say]);   // the next card or question: stop
  if (!voice || !say) return null;
  function play() {
    const s = synth(); if (!s || !voice) return; s.cancel(); if (busy) { setBusy(false); return; }
    const u = new SpeechSynthesisUtterance(say); u.voice = voice; u.lang = voice.lang; u.rate = 0.9; u.onend = u.onerror = () => setBusy(false); setBusy(true); s.speak(u);
  }
  return <button type="button" className={'listen' + (busy ? ' on' : '')} aria-pressed={busy} onClick={play}><Volume2 size={16} aria-hidden/> {t('Luister')}</button>;
}
