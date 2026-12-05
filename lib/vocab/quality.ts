// v106: vocabulary quality — one rule for every place where words are extracted or translated (lesson analysis, canvas,
// glosses): a fixed expression is ONE item with all its words (prepositions, particles, negations, reflexive pronouns),
// and each meaning is a correct translation of exactly that item. Example (Portuguese → Dutch):
//   aguentar = verdragen, volhouden · aguentar mais = langer volhouden · não aguentar mais = het niet meer trekken.
export const EXPRESSION_RULE = 'Keep every fixed expression complete, exactly as used: never drop or move its prepositions, particles, negations or reflexive pronouns (e.g. Portuguese "não aguentar mais" = "het niet meer trekken" stays one item; "aguentar mais" = "langer volhouden"; "aguentar" = "verdragen, volhouden"; Dutch "zin hebben in", "niet meer kunnen"; English "put up with"). A negated or prepositional expression is a different item from its verb: translate the WHOLE expression with its idiomatic meaning, never the bare verb. Several meanings of one item are separated by ", " or "; ".';

