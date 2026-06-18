import type { CollectionConfig } from 'payload'
import { adminOrSuperAdmin } from '../access/roles'

export const Orders: CollectionConfig = {
  slug: 'orders',
  admin: {
    useAsTitle: 'customerEmail',
    defaultColumns: ['customerEmail', 'customerName', 'paymentStatus', 'totalAmount', 'createdAt'],
    description: 'Ticket purchase orders',
  },
  access: {
    read: adminOrSuperAdmin,
    create: () => true, // Created via webhook
    update: adminOrSuperAdmin,
    delete: adminOrSuperAdmin,
  },
  fields: [
    {
      name: 'customerName',
      type: 'text',
      required: true,
    },
    {
      name: 'customerEmail',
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
      name: 'paymentStatus',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      options: [
        { label: 'Pending', value: 'pending' },
        { label: 'Paid', value: 'paid' },
        { label: 'Failed', value: 'failed' },
        { label: 'Refunded', value: 'refunded' },
      ],
      index: true,
    },
    {
      name: 'paymentProvider',
      type: 'select',
      defaultValue: 'stripe',
      options: [
        { label: 'Stripe', value: 'stripe' },
        { label: 'Viva Payments', value: 'viva' },
      ],
    },
    {
      name: 'paymentReference',
      type: 'text',
      unique: true,
      index: true,
      admin: { description: 'Stripe session/payment intent ID or Viva order code' },
    },
    {
      name: 'totalAmount',
      type: 'number',
      required: true,
      min: 0,
    },
    {
      name: 'quantity',
      type: 'number',
      defaultValue: 1,
      min: 1,
    },
    {
      name: 'metadata',
      type: 'json',
      admin: { readOnly: true },
    },
  ],
  timestamps: true,
}
