// The speech bubble of Lingavio with a face: on the dashboard (v198) and on the waiting screen of the exercises (v257).
export function Buddy({happy}:{happy:boolean}){
 return <svg className="dh-buddy" viewBox="0 0 160 150" width="160" height="150" aria-hidden="true" focusable="false">
  <path d="M80 14c-39 0-68 25-68 57 0 18 10 34 25 44l-6 22c-1 4 3 7 6 4l25-16c6 1 12 2 18 2 39 0 68-25 68-56S119 14 80 14z" fill="#fff"/>
  {happy?<path d="M50 68q8-11 16 0M94 68q8-11 16 0" fill="none" stroke="#0C4853" strokeWidth="5" strokeLinecap="round"/>
   :<g className="buddy-eyes" fill="#0C4853"><circle cx="58" cy="66" r="6.5"/><circle cx="102" cy="66" r="6.5"/></g>}
  <g fill="#FF9478" opacity=".75"><ellipse cx="42" cy="82" rx="8" ry="5"/><ellipse cx="118" cy="82" rx="8" ry="5"/></g>
  <path d={happy?'M62 82q18 26 36 0z':'M66 84q14 13 28 0'} fill={happy?'#0C4853':'none'} stroke="#0C4853" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>
  <g className="dh-sparks"><circle cx="146" cy="22" r="8" fill="#F5C85B"/><circle cx="128" cy="8" r="4" fill="#FF9478"/>{happy&&<><circle cx="12" cy="24" r="6" fill="#83D9B2"/><circle cx="28" cy="8" r="4" fill="#F5C85B"/><circle cx="150" cy="118" r="5" fill="#FF9478"/></>}</g>
 </svg>
}
