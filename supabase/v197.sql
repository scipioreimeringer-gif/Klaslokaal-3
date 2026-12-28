-- =====================================================================
-- v197 — grammar of Brazilian Portuguese for the word exercises (the owner, 28 December 2026).
-- Only new rows in practice_topics: the teacher can choose a topic once its sentences are approved and shown on the site.
-- Additive and idempotent. Run after v195.sql. Ends with: klaar = true.
-- =====================================================================
insert into public.practice_topics (code, lang, title, sort) values
  ('pt-present', 'pt', 'Tegenwoordige tijd: regelmatig', 1),
  ('pt-irregular', 'pt', 'Tegenwoordige tijd: onregelmatig', 2),
  ('pt-serestar', 'pt', 'Ser of estar', 3),
  ('pt-article', 'pt', 'O, a, os of as', 4),
  ('pt-plural', 'pt', 'Meervoud', 5),
  ('pt-adjective', 'pt', 'Bijvoeglijk naamwoord aanpassen', 6),
  ('pt-contraction', 'pt', 'No, na, do, da en ao', 7),
  ('pt-possessive', 'pt', 'Meu, minha, seu en dele', 8),
  ('pt-demonstrative', 'pt', 'Esse, essa, aquele en isso', 9),
  ('pt-question', 'pt', 'Vraagwoorden', 10),
  ('pt-negation', 'pt', 'Nada, ninguém, algum en todo', 11),
  ('pt-future', 'pt', 'Ir en de toekomst', 12),
  ('pt-gerund', 'pt', 'Bezig zijn: estar en -ndo', 13),
  ('pt-perfect', 'pt', 'Pretérito perfeito', 14),
  ('pt-imperfect', 'pt', 'Pretérito imperfeito', 15),
  ('pt-pastchoice', 'pt', 'Perfeito of imperfeito', 16),
  ('pt-reflexive', 'pt', 'Wederkerende werkwoorden', 17),
  ('pt-comparison', 'pt', 'Vergelijken: mais, melhor, maior', 18),
  ('pt-object', 'pt', 'Me, te, mim en comigo', 19),
  ('pt-imperative', 'pt', 'Gebiedende wijs', 20),
  ('pt-porpara', 'pt', 'Por of para', 21),
  ('pt-conjunction', 'pt', 'Voegwoorden', 22),
  ('pt-subjunctive', 'pt', 'Presente do subjuntivo', 23),
  ('pt-futuresubj', 'pt', 'Futuro do subjuntivo', 24),
  ('pt-imperfectsubj', 'pt', 'Imperfeito do subjuntivo', 25),
  ('pt-conditional', 'pt', 'Futuro do pretérito', 26),
  ('pt-relative', 'pt', 'Que, quem, onde of cujo', 27),
  ('pt-passive', 'pt', 'Lijdende vorm', 28),
  ('pt-pluperfect', 'pt', 'Voltooid verleden tijd', 29),
  ('pt-personalinf', 'pt', 'Persoonlijke infinitief', 30),
  ('pt-verbprep', 'pt', 'Werkwoorden met een vast voorzetsel', 31),
  ('pt-crase', 'pt', 'A of à', 32)
on conflict (code) do nothing;

select (select count(*) from public.practice_topics where lang = 'pt') >= 32 as klaar;
