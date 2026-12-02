'use client';
// v93: "/" is public. Visitors (and Google) get the landing page, server-rendered; signed-in users get their dashboard
// (app/home-client.tsx). A tiny script in app/layout.tsx marks <html class="has-session"> when a saved session exists, so
// returning users see a loader instead of a flash of the landing page while the session is restored.
import {useEffect} from 'react';
import {useAuth} from '../components/Auth';
import {Landing} from '../components/Landing';
import AppHome from './home-client';
export default function Home(){
 const {user,loading}=useAuth();
 useEffect(()=>{if(!loading&&!user)document.documentElement.classList.remove('has-session')},[loading,user]);
 if(user)return <AppHome/>;
 return <><div className="lp-wait"><div className="loader"/></div><Landing/></>
}
