import type { CollectionConfig } from 'payload'
import { adminOrSuperAdmin, staffAccess } from '../access/roles'

export const Tickets: CollectionConfig = {
  slug: 'tickets',
  admin: {
    useAsTitle: 'ticketCode',
    defaultColumns: ['ticketCode', 'purchaserName', 'match', 'checkedIn', 'issuedAt'],
    description: 'Individual tickets issued for matches',
  },
  access: {
    read: staffAccess,
    create: adminOrSuperAdmin,
    update: staffAccess,
    delete: adminOrSuperAdmin,
  },
  fields: [
    {
      name: 'ticketCode',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: { readOnly: true },
    },
    {
      name: 'qrToken',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: {
        readOnly: true,
        description: 'Secure token embedded in QR code (never expose DB IDs)',
      },
    },
    {
      name: 'qrHash',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: {
        readOnly: true,
        description: 'SHA-256 hash of qrToken for fast DB lookup',
      },
    },
    {
      name: 'purchaserName',
      type: 'text',
      required: true,
    },
    {
      name: 'purchaserEmail',
      type: 'email',
      required: true,
      index: true,
    },
    {
      name: 'match',
      type: 'relationship',
      relationTo: 'matches',
      required: true,
      index: true,
    },
    {
      name: 'order',
      type: 'relationship',
      relationTo: 'orders',
      required: true,
    },
    {
      name: 'issuedAt',
      type: 'date',
      required: true,
      admin: { readOnly: true },
    },
    {
      name: 'checkedIn',
      type: 'checkbox',
      defaultValue: false,
      index: true,
    },
    {
      name: 'checkedInAt',
      type: 'date',
      admin: { readOnly: true, condition: (data) => !!data.checkedIn },
    },
    {
      name: 'checkedInBy',
      type: 'relationship',
      relationTo: 'users',
      admin: { readOnly: true, condition: (data) => !!data.checkedIn },
    },
  ],
  timestamps: true,
}
