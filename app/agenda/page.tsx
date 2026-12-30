'use client';
import {Suspense} from 'react';
import Nav from '../../components/Nav';
import {useAuth} from '../../components/Auth';
import {AgendaView} from '../../components/Agenda';
import {AgendaList} from '../../components/FilterList';
import {useQueryParam} from '../../lib/useQuery';

function Page(){
 // v57: one central agenda for every role (lessons I give + lessons I follow + personal), independent of the profile switch
 const {user,canTeach}=useAuth();const show=useQueryParam('toon');const openNew=useQueryParam('nieuw')==='1';const openId=useQueryParam('les');const newFor=useQueryParam('leerling');const openBooking=useQueryParam('boeken')==='1';const note=useQueryParam('melding');const report=useQueryParam('verslag'),reportOf=useQueryParam('student');
 if(canTeach&&(show==='gegeven'||show==='gepland'))return <AgendaList key={show} view={show}/>;   // v168: from the dashboard
 return <AgendaView key={user?.id||'none'} openNew={openNew} newFor={newFor} openId={openId} note={note} report={report} reportOf={reportOf} openBooking={openBooking}/>
}
export default function Agenda(){return <Nav><Suspense fallback={<div className="loader small"/>}><Page/></Suspense></Nav>}
