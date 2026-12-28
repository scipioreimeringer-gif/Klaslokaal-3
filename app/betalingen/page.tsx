'use client';
import {Wallet} from 'lucide-react';
import {PageIcon} from '../../components/PageIcon';
import {Suspense} from 'react';
import Nav from '../../components/Nav';
import {useAuth} from '../../components/Auth';
import {PaymentsPage,StudentPayments} from '../../components/Payments';
import {t} from '../../lib/i18n';
/** v173: the learner has an own page with all payments; the teacher's page is unchanged. */
function Page(){const {mode}=useAuth();return mode==='teacher'?<PaymentsPage/>:<><div className="page-head ph tone-gold"><PageIcon icon={Wallet}/><div><h1>{t('Betalingen')}</h1></div></div><StudentPayments page/></>}
export default function Betalingen(){return <Nav><Suspense fallback={<div className="loader small"/>}><Page/></Suspense></Nav>}
