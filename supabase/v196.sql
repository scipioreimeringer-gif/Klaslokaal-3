-- =====================================================================
-- v196 — the rest of the Dutch grammar, A1 to C1, for the word exercises (the owner, 28 December 2026).
-- Only new rows in practice_topics: the teacher can choose a topic once its sentences are approved and shown on the site.
-- Additive and idempotent. Run after v195.sql. Ends with: klaar = true.
-- =====================================================================
insert into public.practice_topics (code, lang, title, sort) values
  ('nl-personal', 'nl', 'Ik, jij, hij of wij', 27), ('nl-ask', 'nl', 'Vragen maken', 28), ('nl-going', 'nl', 'Gaan en de toekomst', 29),
  ('nl-gladly', 'nl', 'Graag, liever of het liefst', 30), ('nl-clock', 'nl', 'Klok en datum', 31), ('nl-diminutive', 'nl', 'Verkleinwoorden', 32),
  ('nl-placeorder', 'nl', 'Woordvolgorde: wanneer, hoe, waar', 33), ('nl-modalpast', 'nl', 'Modale werkwoorden in de verleden tijd', 34), ('nl-timeconj', 'nl', 'Voegwoorden van tijd en voorwaarde', 35),
  ('nl-verbprep', 'nl', 'Werkwoorden met een vast voorzetsel', 36), ('nl-preppron', 'nl', 'Eraan, daarop en waarover', 37), ('nl-relprep', 'nl', 'Met wie en waarmee', 38),
  ('nl-progressive', 'nl', 'Aan het en zitten te', 39), ('nl-letting', 'nl', 'Laten', 40), ('nl-needing', 'nl', 'Hoeven', 41),
  ('nl-indirect', 'nl', 'Indirecte rede', 42), ('nl-doubleinf', 'nl', 'Dubbele infinitief', 43), ('nl-indefinite', 'nl', 'Iemand, niemand, iets en niets', 44),
  ('nl-signal', 'nl', 'Signaalwoorden', 45), ('nl-wordform', 'nl', 'Woordvorming', 46), ('nl-passiveperf', 'nl', 'Lijdende vorm in de voltooide tijd', 47),
  ('nl-reduced', 'nl', 'Beknopte bijzinnen', 48), ('nl-participial', 'nl', 'Deelwoord voor een naamwoord', 49), ('nl-nominal', 'nl', 'Van werkwoord naar naamwoord', 50),
  ('nl-particle', 'nl', 'Kleine woordjes: even, toch en wel', 51), ('nl-passivemodal', 'nl', 'Lijdende vorm met een modaal werkwoord', 52), ('nl-reference', 'nl', 'Verwijswoorden', 53),
  ('nl-collocation', 'nl', 'Vaste verbindingen', 54), ('nl-irrealis', 'nl', 'Als het anders was gegaan', 55), ('nl-midfield', 'nl', 'Volgorde in het midden van de zin', 56),
  ('nl-relwhat', 'nl', 'Betrekkelijke bijzinnen met wat, wie en waar', 57), ('nl-supposition', 'nl', 'Vermoeden en zekerheid', 58), ('nl-dtspelling', 'nl', 'Werkwoordspelling: d, t of dt', 59),
  ('nl-linking', 'nl', 'Moeilijke verbindingswoorden', 60), ('nl-focus', 'nl', 'Nadruk in de zin', 61), ('nl-modalperf', 'nl', 'Zou hebben en had kunnen', 62),
  ('nl-pairs', 'nl', 'Zowel … als, niet alleen … maar ook', 63), ('nl-agreement', 'nl', 'Enkelvoud of meervoud bij het werkwoord', 64), ('nl-register', 'nl', 'Formeel en informeel', 65)
on conflict (code) do nothing;

select (select count(*) from public.practice_topics where lang = 'nl') >= 65 as klaar;
