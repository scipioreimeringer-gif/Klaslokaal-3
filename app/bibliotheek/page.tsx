'use client';
import Nav from '../../components/Nav';
import {useAuth} from '../../components/Auth';
import {StudentLibrary,TeacherLibrary} from '../../components/Library';
export default function Bibliotheek(){const {user,canTeach,mode}=useAuth();return <Nav>{user&&(canTeach&&mode==='teacher'?<TeacherLibrary/>:<StudentLibrary/>)}</Nav>}
