import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'

import { CustomerPage } from '@/components/CustomerPage'
import { Layout } from '@/components/Layout'
import { Toaster } from '@/components/Toaster'
import Board from '@/pages/Board'
import Customers from '@/pages/Customers'
import Intake from '@/pages/Intake'
import Invoices from '@/pages/Invoices'
import Job from '@/pages/Job'
import Parts from '@/pages/Parts'
import Technicians from '@/pages/Technicians'
import { useShop } from '@/store/useShop'

export default function App() {
  const { pathname } = useLocation()
  const desk = useShop((s) => s.viewer === 'desk')
  // Braces matter: newer browsers return a promise from scrollTo, which React would treat as a cleanup.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <>
      <Routes>
        <Route path="/estimate/:token" element={<CustomerPage />} />
        <Route element={<Layout />}>
          <Route index element={<Board />} />
          <Route path="/jobs/:id" element={<Job />} />
          <Route path="/parts" element={<Parts />} />
          <Route path="/technicians" element={<Technicians />} />
          {desk && <Route path="/check-in" element={<Intake />} />}
          {desk && <Route path="/customers" element={<Customers />} />}
          {desk && <Route path="/customers/:id" element={<Customers />} />}
          {desk && <Route path="/invoices" element={<Invoices />} />}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
      <Toaster />
    </>
  )
}
