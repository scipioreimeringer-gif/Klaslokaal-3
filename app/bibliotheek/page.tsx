'use client';
// The student's lessons. v182: for the teacher everything is on /leerlijnen; an old link or bookmark goes there.
import {useEffect} from 'react';
import {useRouter} from 'next/navigation';
import Nav from '../../components/Nav';
import {useAuth} from '../../components/Auth';
import {StudentLibrary} from '../../components/Library';
export default function Bibliotheek(){const {user,canTeach,mode}=useAuth();const router=useRouter();const teacher=canTeach&&mode==='teacher';
 useEffect(()=>{if(user&&teacher)router.replace('/leerlijnen')},[user,teacher,router]);
 return <Nav>{user&&!teacher&&<StudentLibrary/>}</Nav>}
