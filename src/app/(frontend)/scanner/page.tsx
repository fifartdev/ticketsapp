import { headers as getHeaders } from 'next/headers'
import { getPayload } from 'payload'
import config from '@payload-config'
import { redirect } from 'next/navigation'
import type { User } from '../../../payload-types'
import ScannerClient from './ScannerClient'

export const metadata = {
  title: 'Gate Scanner – TicketsApp',
}

export default async function ScannerPage() {
  const headersList = await getHeaders()
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: headersList })

  if (!user) {
    redirect('/admin/login?redirect=/scanner')
  }

  const typedUser = user as User
  const allowedRoles = ['super-admin', 'admin', 'gatekeeper']
  if (!typedUser.role || !allowedRoles.includes(typedUser.role)) {
    return (
      <div className="max-w-lg mx-auto px-4 py-24 text-center">
        <div className="bg-red-50 border border-red-200 rounded-2xl p-8">
          <p className="text-4xl mb-4">🚫</p>
          <h1 className="text-xl font-bold text-red-800 mb-2">Access Denied</h1>
          <p className="text-red-600">Your account does not have scanner access.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-zinc-900">Gate Scanner</h1>
        <p className="text-sm text-zinc-500 mt-1">
          Logged in as <strong>{typedUser.firstName} {typedUser.lastName}</strong> ·{' '}
          <span className="capitalize">{typedUser.role}</span>
        </p>
      </div>
      <ScannerClient />
    </div>
  )
}
