# Geluiden van de effecten in het klaslokaal (v251, zonder stem sinds v257)

`python make.py` maakt `public/legacy/sfx/*.mp3` opnieuw: het geluid van elk effect en per taal een kort muziekje. Alles wordt berekend, er zijn
geen opnames gebruikt. Nodig: Python met numpy, scipy en soundfile, en ffmpeg. De site zelf gebruikt hier niets van; er zijn geen kosten per gebruik.

Teksten op het scherm: `phrases.json` (emoji, nl, pt, en, es, fr, de). Dezelfde tabel staat in blok v251 van `public/legacy/index.html`.
