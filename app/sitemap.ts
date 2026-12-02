// v93: the public pages of Lingavio.
import type {MetadataRoute} from 'next';
const BASE='https://www.lingavio.com';
export default function sitemap():MetadataRoute.Sitemap{return ['/','/privacy','/terms','/contact'].map(p=>({url:BASE+p,changeFrequency:'monthly',priority:p==='/'?1:0.6}))}
