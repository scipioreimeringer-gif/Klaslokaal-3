-- =====================================================================
-- v206 — the rest of the grammar of Brazilian Portuguese for the word exercises, up to C1 (the owner, 28 December 2026).
-- Only new rows in practice_topics. Additive and idempotent. Run after v197.sql. Ends with: klaar = true.
-- =====================================================================
insert into public.practice_topics (code, lang, title, sort) values
  ('pt-ter', 'pt', 'Tem en há: hebben en er is', 33),
  ('pt-pronoun', 'pt', 'Eu, você, a gente en nós', 34),
  ('pt-modal', 'pt', 'Kunnen, willen en moeten', 35),
  ('pt-time', 'pt', 'Klok, dagen en maanden', 36),
  ('pt-preposition', 'pt', 'De, em, com, para of sem', 37),
  ('pt-much', 'pt', 'Muito, muita, pouco of poucas', 38),
  ('pt-futuresimple', 'pt', 'Toekomst: eu farei, ele terá', 39),
  ('pt-timeword', 'pt', 'Há, desde, até, já en ainda', 40),
  ('pt-prepphrase', 'pt', 'Perto de, ao lado de, antes de', 41),
  ('pt-superlative', 'pt', 'Het meest: o maior, caríssimo', 42),
  ('pt-diminutive', 'pt', 'Verkleinwoorden: cafezinho', 43),
  ('pt-adverb', 'pt', 'Bem of bom, mal of mau, -mente', 44),
  ('pt-know', 'pt', 'Saber of conhecer', 45),
  ('pt-ifclause', 'pt', 'Se eu tiver, se eu tivesse', 46),
  ('pt-sepassive', 'pt', 'Vende-se, fala-se, precisa-se', 47),
  ('pt-reported', 'pt', 'Vertellen wat iemand zei: ele disse que', 48),
  ('pt-linking', 'pt', 'Porém, portanto, além disso', 49),
  ('pt-aspect', 'pt', 'Acabar de, deixar de, voltar a', 50),
  ('pt-perfcomp', 'pt', 'De laatste tijd: tenho trabalhado', 51),
  ('pt-compsubj', 'pt', 'Tenha feito, tivesse feito, tiver feito', 52),
  ('pt-thirdcond', 'pt', 'Se eu tivesse sabido, teria ido', 53),
  ('pt-clitic', 'pt', 'De plaats van me, se, lhe en -lo', 54),
  ('pt-concession', 'pt', 'Embora, desde que, a não ser que', 55),
  ('pt-regency', 'pt', 'Obedecer a, preferir a, orgulho de', 56),
  ('pt-agreement', 'pt', 'Houve, faz dez anos, fui eu que', 57),
  ('pt-wordform', 'pt', 'Woorden maken: decidir, decisão', 58),
  ('pt-relprep', 'pt', 'Com quem, o qual, cujo', 59),
  ('pt-doublepart', 'pt', 'Twee deelwoorden: preso, prendido', 60),
  ('pt-idiom', 'pt', 'Vaste uitdrukkingen: vale a pena', 61),
  ('pt-connadv', 'pt', 'Conquanto, porquanto, não obstante', 62),
  ('pt-academic', 'pt', 'Formele en academische taal', 63),
  ('pt-regadv', 'pt', 'Aspirar a, prescindir de, haja vista', 64),
  ('pt-concadv', 'pt', 'Por mais que, seja como for', 65),
  ('pt-subtle', 'pt', 'Terá ido, teria dito, fizera', 66),
  ('pt-reduced', 'pt', 'Verkorte bijzinnen: concluída a reunião', 67)
on conflict (code) do nothing;

select (select count(*) from public.practice_topics where lang = 'pt') >= 67 as klaar;
