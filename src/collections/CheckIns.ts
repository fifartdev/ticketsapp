import type { CollectionConfig } from 'payload'
import { staffAccess, adminOrSuperAdmin } from '../access/roles'

export const CheckIns: CollectionConfig = {
  slug: 'check-ins',
  admin: {
    useAsTitle: 'scannedAt',
    defaultColumns: ['ticket', 'scannerUser', 'scannedAt'],
    description: 'Immutable check-in audit log',
  },
  access: {
    read: staffAccess,
    create: staffAccess,
    update: adminOrSuperAdmin,
    delete: adminOrSuperAdmin,
  },
  fields: [
    {
      name: 'ticket',
      type: 'relationship',
      relationTo: 'tickets',
      required: true,
      index: true,
    },
    {
      name: 'scannedAt',
      type: 'date',
      required: true,
      index: true,
    },
    {
      name: 'scannerUser',
      type: 'relationship',
      relationTo: 'users',
      required: true,
    },
    {
      name: 'scannerDevice',
      type: 'text',
      admin: { description: 'User-agent or device identifier' },
    },
    {
      name: 'match',
      type: 'relationship',
      relationTo: 'matches',
      required: true,
      index: true,
    },
  ],
  timestamps: true,
}
