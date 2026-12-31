# Geluiden van de effecten in het klaslokaal (v251)

`python make.py <map> [nl,pt]` maakt `public/legacy/sfx/*.mp3` opnieuw. Zonder map alleen de effecten en muziekjes (berekend, geen opnames).
Met map ook de stemmen: daarin staan de uitgepakte stemmen en `sherpa-onnx-whisper-small` van
https://github.com/k2-fsa/sherpa-onnx/releases (`tts-models`, `asr-models`). Nodig: Python met numpy, scipy, soundfile, `sherpa-onnx<2`, en ffmpeg.
De site zelf gebruikt hier niets van; er zijn geen kosten per gebruik.

Teksten: `phrases.json` (emoji, nl, pt, en, es, fr, de). Dezelfde tabel staat in blok v251 van `public/legacy/index.html`.

| Taal | Stem (Piper) | Licentie |
|---|---|---|
| nl | nl_NL-pim-medium | CC0 |
| pt | pt_BR-faber-medium | CC0 |
| en | en_US-ljspeech-high (LJ Speech) | publiek domein |
| es | es_ES-davefx-medium | CC0 |
| fr | fr_FR-siwis-medium (SIWIS, University of Edinburgh) | CC BY 4.0 |
| de | de_DE-thorsten-medium (Thorsten Müller) | CC0 |
