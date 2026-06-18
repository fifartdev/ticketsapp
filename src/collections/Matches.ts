import type { CollectionConfig } from 'payload'
import { adminOrSuperAdmin } from '../access/roles'

export const Matches: CollectionConfig = {
  slug: 'matches',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'matchDate', 'status', 'ticketsSold', 'capacity'],
    description: 'Manage matches and ticket availability',
  },
  access: {
    read: () => true,
    create: adminOrSuperAdmin,
    update: adminOrSuperAdmin,
    delete: adminOrSuperAdmin,
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: {
        description: 'URL-friendly identifier (auto-generated from title)',
      },
      hooks: {
        beforeValidate: [
          ({ data, operation }) => {
            if (operation === 'create' && data?.title && !data?.slug) {
              return data.title
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/^-|-$/g, '')
            }
          },
        ],
      },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'homeTeam',
          type: 'text',
          required: true,
          admin: { width: '50%' },
        },
        {
          name: 'awayTeam',
          type: 'text',
          required: true,
          admin: { width: '50%' },
        },
      ],
    },
    {
      name: 'venue',
      type: 'text',
      required: true,
    },
    {
      type: 'row',
      fields: [
        {
          name: 'matchDate',
          type: 'date',
          required: true,
          index: true,
          admin: {
            width: '50%',
            date: { pickerAppearance: 'dayOnly' },
          },
        },
        {
          name: 'kickoffTime',
          type: 'text',
          required: true,
          admin: {
            width: '50%',
            description: 'e.g. 20:45',
          },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'salesOpen',
          type: 'date',
          required: true,
          admin: { width: '50%', date: { pickerAppearance: 'dayAndTime' } },
        },
        {
          name: 'salesClose',
          type: 'date',
          required: true,
          admin: { width: '50%', date: { pickerAppearance: 'dayAndTime' } },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'ticketPrice',
          type: 'number',
          required: true,
          min: 0,
          admin: {
            width: '50%',
            description: 'Price in EUR (e.g. 15.00)',
          },
        },
        {
          name: 'capacity',
          type: 'number',
          required: true,
          min: 1,
          admin: { width: '50%' },
        },
      ],
    },
    {
      name: 'ticketsSold',
      type: 'number',
      defaultValue: 0,
      admin: { readOnly: true },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'draft',
      options: [
        { label: 'Draft', value: 'draft' },
        { label: 'Published', value: 'published' },
        { label: 'Sold Out', value: 'sold-out' },
        { label: 'Completed', value: 'completed' },
      ],
    },
    {
      name: 'description',
      type: 'textarea',
    },
    {
      name: 'image',
      type: 'upload',
      relationTo: 'media',
    },
  ],
  hooks: {
    beforeChange: [
      async ({ data, operation, originalDoc }) => {
        // Auto-generate slug on create
        if (operation === 'create' && data.title && !data.slug) {
          data.slug = data.title
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '')
        }
        return data
      },
    ],
  },
  timestamps: true,
}
