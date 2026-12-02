// v93: crawlers may read the public pages (landing, privacy, terms, contact); the app itself needs an account anyway.
import type {MetadataRoute} from 'next';
export default function robots():MetadataRoute.Robots{return {rules:[{userAgent:'*',allow:['/','/privacy','/terms','/contact'],disallow:['/api/']}],sitemap:'https://www.lingavio.com/sitemap.xml'}}
