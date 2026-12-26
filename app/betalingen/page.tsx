'use client';
import {Suspense} from 'react';
import Nav from '../../components/Nav';
import {PaymentsPage} from '../../components/Payments';
export default function Betalingen(){return <Nav><Suspense fallback={<div className="loader small"/>}><PaymentsPage/></Suspense></Nav>}
