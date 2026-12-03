// v100: the older standard goals of English, Spanish, French and German (v34, codes like en-A1-gr-1) and the new
// topics that cover them. supabase/v100.sql copies a student's progress on an old goal to these topics (never
// overwriting an existing assessment); the old goals stay stored. Old goals without a mapping (vocabulary,
// pronunciation, communication) stay visible in the learning line under "Overige doelen".
// Rows: old code | new code(s) separated by spaces.
export default `
en-A1-gr-1|en-a1-01
en-A1-gr-2|en-a1-02 en-a1-03
en-A1-gr-3|en-a1-04
en-A1-gr-4|en-a1-05 en-a1-15
en-A1-gr-5|en-a1-11
en-A1-zb-1|en-a1-13
en-A1-gr-6|en-a1-14
en-A2-gr-1|en-a2-01 en-a2-02
en-A2-gr-2|en-a2-06
en-A2-gr-3|en-a2-07
en-A2-gr-4|en-a1-09 en-a2-09
en-A2-gr-5|en-a2-03
en-B1-gr-1|en-b1-01
en-B1-gr-2|en-a2-13 en-b1-05
en-B1-gr-3|en-b1-12
en-B1-gr-4|en-b1-07
en-B1-gr-5|en-a2-10
en-B1-zb-1|en-b1-16
en-B2-gr-1|en-b2-01
en-B2-gr-2|en-b1-08
en-B2-gr-3|en-b1-02
en-B2-ws-1|en-b2-15
en-C1-gr-1|en-c1-01
es-A1-gr-1|es-a1-02
es-A1-gr-2|es-a1-04
es-A1-gr-3|es-a1-05
es-A1-gr-4|es-a1-03
es-A1-gr-5|es-a1-09
es-A1-zb-1|es-a1-08
es-A2-gr-1|es-a2-01
es-A2-gr-2|es-a2-02 es-a2-03
es-A2-gr-3|es-a2-04
es-A2-gr-4|es-a1-13
es-A2-gr-5|es-a2-06 es-a2-07
es-A2-gr-6|es-a2-10
es-B1-gr-1|es-a2-05 es-b1-01
es-B1-gr-2|es-b1-05
es-B1-gr-3|es-b1-03 es-b1-04
es-B1-gr-4|es-a2-09
es-B1-zb-1|es-a2-13 es-b1-16
es-B2-gr-1|es-b1-10 es-b1-11
es-B2-gr-2|es-b1-12
es-B2-gr-3|es-b1-13
es-C1-gr-1|es-c1-01
fr-A1-gr-1|fr-a1-01 fr-a1-02
fr-A1-gr-2|fr-a1-04
fr-A1-gr-3|fr-a1-08
fr-A1-gr-4|fr-a1-03
fr-A1-gr-5|fr-a1-05
fr-A1-zb-1|fr-a1-07
fr-A2-gr-1|fr-a2-01
fr-A2-gr-2|fr-a2-03
fr-A2-gr-3|fr-a1-14 fr-a2-05
fr-A2-gr-4|fr-a2-07
fr-A2-gr-5|fr-a1-12
fr-A2-gr-6|fr-a2-09
fr-B1-gr-1|fr-a2-04
fr-B1-gr-2|fr-b1-05
fr-B1-gr-3|fr-b1-03
fr-B1-gr-4|fr-a2-11 fr-b1-07
fr-B1-gr-5|fr-a2-08
fr-B1-zb-1|fr-b1-14
fr-B2-gr-1|fr-b1-01 fr-b2-02
fr-B2-gr-2|fr-b1-11
fr-B2-gr-3|fr-b1-10
fr-C1-gr-1|fr-b2-03 fr-c1-01
de-A1-gr-1|de-a1-01 de-a1-02
de-A1-gr-2|de-a1-04
de-A1-gr-3|de-a1-06
de-A1-gr-4|de-a1-12
de-A1-gr-5|de-a1-11
de-A1-zb-1|de-a1-10
de-A1-gr-6|de-a1-07
de-A2-gr-1|de-a2-01
de-A2-gr-2|de-a1-13 de-a2-04
de-A2-gr-3|de-a2-05
de-A2-gr-4|de-a2-03
de-A2-gr-5|de-a2-07
de-A2-zb-1|de-a2-09
de-B1-gr-1|de-a2-06 de-b1-07
de-B1-gr-2|de-b1-01
de-B1-gr-3|de-b1-08
de-B1-gr-4|de-b1-04
de-B1-gr-5|de-b1-09
de-B1-zb-1|de-b1-14
de-B2-gr-1|de-b1-06
de-B2-gr-2|de-b2-02
de-B2-gr-3|de-b2-07 de-b2-08
de-C1-ws-1|de-b2-13
`;
