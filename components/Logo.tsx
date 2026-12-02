// v96: the Lingavio logo (public/brand/lingavio-logo.svg). Decorative next to the name "Lingavio", so alt is empty.
export function Logo({size=34,className=''}:{size?:number;className?:string}){
 // eslint-disable-next-line @next/next/no-img-element
 return <img className={('brandlogo '+className).trim()} src="/brand/lingavio-logo.svg" alt="" width={size} height={size} aria-hidden="true"/>
}
