'use client';
import Nav from '../../../components/Nav';
import {useAuth} from '../../../components/Auth';
import {WebsiteBookings} from '../../../components/WebsiteBookings';
import {t} from '../../../lib/i18n';

function Page(){const {canTeach}=useAuth();return canTeach?<WebsiteBookings/>:<p className="notice">{t('Alleen voor docenten.')}</p>}
export default function Proeflessen(){return <Nav><Page/></Nav>}
