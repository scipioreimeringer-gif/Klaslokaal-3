# Lingavio — domein koppelen (stappenlijst voor de eigenaar)

De app heet sinds v92 overal **Lingavio**. Het oude adres `teachyrooms4u.vercel.app` blijft werken. Doe deze stappen
zodra je het domein hebt gekocht. Plak nooit wachtwoorden of geheime sleutels in een chat.

> Stand 2 dec 2026: `lingavio.com` gekocht via Vercel en gekoppeld. Hoofdadres is **https://www.lingavio.com**;
> `lingavio.com` stuurt daarnaartoe door. Gebruik hieronder dus overal `https://www.lingavio.com`.

## 1. Domein kopen
- `lingavio.com` (hoofdadres), eventueel `lingavio.pt` en `lingavio.nl` (die laat je doorsturen naar de .com).
- Bijvoorbeeld bij Cloudflare Registrar, Namecheap, TransIP (.nl) of PTisp (.pt).

## 2. Vercel (project `teachyrooms4u`)
1. Settings → Domains → **Add** → `lingavio.com` en `www.lingavio.com`.
2. Vercel toont welke DNS-regels je bij je registrar moet zetten (meestal een A-record voor `lingavio.com` en een CNAME
   voor `www`). Zet ze precies zo bij de registrar; na een paar minuten tot uren staat het slotje (https) erop.
3. Maak `lingavio.com` het hoofddomein; laat `www` en de andere domeinen ernaar doorsturen.
4. Extra domeinen (`.pt`, `.nl`): ook toevoegen in Vercel en kiezen voor *Redirect to lingavio.com*.

## 3. Supabase (productieproject)
1. Authentication → URL Configuration → **Site URL**: `https://www.lingavio.com`.
2. **Redirect URLs** toevoegen: `https://lingavio.com/**` en `https://www.lingavio.com/**`.
   Laat `https://teachyrooms4u.vercel.app/**` er voorlopig ook in staan (overgangsperiode).
3. Authentication → Email Templates: staat er nog "TeachyRooms" in onderwerp of tekst van de inlogmail? Vervang door
   "Lingavio".

## 4. Google Cloud Console (zelfde project als het Google-inloggen / de agenda-koppeling)
1. Google Auth Platform → **Branding** (vroeger *OAuth consent screen*): app-naam `Lingavio`; geautoriseerd domein
   `lingavio.com`; en sinds v93 (openbaar, zonder inloggen):
   - Application home page: `https://www.lingavio.com`
   - Privacy policy: `https://www.lingavio.com/privacy`
   - Terms of service: `https://www.lingavio.com/terms`
   Daarna opnieuw verificatie aanvragen; in de toelichting: de homepage is openbaar, het privacybeleid beschrijft
   Google-inloggen en Google Agenda apart (hoofdstuk 3, met Limited Use).
2. APIs & Services → Credentials → de OAuth-client van de **agenda-koppeling**:
   - Authorized JavaScript origins: `https://www.lingavio.com` (en `https://lingavio.com`) toevoegen.
   - Authorized redirect URIs: `https://www.lingavio.com/agenda/google` toevoegen (de oude laten staan).
3. De redirect van het Google-**inloggen** via Supabase (`https://<project>.supabase.co/auth/v1/callback`) verandert
   niet.

## 5. Controleren
- Inloggen met Google en met een e-maillink op `https://lingavio.com`.
- Agenda → Google Calendar koppelen (komt terug op `/agenda/google`).
- Een les starten in het klaslokaal.
Lukt iets niet, stuur dan een schermafbeelding.
