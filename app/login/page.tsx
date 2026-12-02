'use client';
// v93: sign-in / sign-up page. AuthGate shows the sign-in card while nobody is signed in; once signed in (and a profile
// is chosen) this page forwards to the dashboard on "/".
import {useEffect} from 'react';
import {useRouter} from 'next/navigation';
export default function Login(){const r=useRouter();useEffect(()=>{r.replace('/')},[r]);return <div className="auth-wrap"><div className="loader"/></div>}
