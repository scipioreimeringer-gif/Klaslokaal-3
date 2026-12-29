import {createClient, type SupabaseClient} from '@supabase/supabase-js';
import {nativeApp} from './native';
let instance:SupabaseClient|null=null;
export function supabase(){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(!url||!key)return null;
 if(!instance)instance=createClient(url,key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,...(nativeApp()?{flowType:'pkce' as const}:{})}});
 return instance;
}
