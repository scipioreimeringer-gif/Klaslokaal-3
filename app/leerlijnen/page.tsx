'use client';
// v182: the one page of Lesmateriaal (learning line + lessons)
import Nav from '../../components/Nav';
import {useAuth} from '../../components/Auth';
import {TeachingMaterial} from '../../components/TeachingMaterial';
import {t} from '../../lib/i18n';
export default function Leerlijnen(){const {user,canTeach,mode}=useAuth();return <Nav>{!user?null:canTeach&&mode==='teacher'?<TeachingMaterial/>:<div className="notice">{t('Leerlijnen beheer je in je docentprofiel.')}</div>}</Nav>}
