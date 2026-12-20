import { z } from 'zod';

export const ProductFormSchema = z
  .object({
    name: z.string().trim().min(2, 'Product name must be at least 2 characters.'),
    slug: z
      .string()
      .trim()
      .min(2, 'Slug is required.')
      .regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens.'),
    sku: z.string().trim().optional().nullable(),
    category: z.enum(['jewellery', 'clothing', 'footwear', 'daily-essentials', 'accessories']),
    subCategory: z.string().trim().optional().nullable(),
    isGoldPlated: z.boolean().default(false),
    gender: z.enum(['women', 'men', 'unisex']).default('women'),
    style: z
      .enum(['kundan', 'pearl', 'oxidised', 'gold-plated', 'american-diamond', 'minimal', 'traditional'])
      .default('minimal'),
    material: z.string().trim().default(''),
    colour: z.string().trim().default(''),
    tone: z.enum(['gold', 'rose', 'silver', 'oxidised']).default('gold'),
    price: z.coerce.number().int().positive('Price must be greater than 0.'),
    mrp: z.coerce.number().int().positive('MRP must be greater than 0.'),
    stock: z.coerce.number().int().min(0, 'Stock cannot be negative.').default(0),
    weightGrams: z.coerce.number().int().positive('Weight must be greater than 0.').default(100),
    description: z.string().trim().default(''),
    collections: z.array(z.enum(['party-wear', 'daily-wear', 'festive-collection'])).default([]),
    isNew: z.boolean().default(false),
    bestseller: z.boolean().default(false),
    isActive: z.boolean().default(true),
    rating: z.coerce.number().min(0).max(5).default(4.5),
    reviews: z.coerce.number().int().min(0).default(0),
    images: z.array(z.string().url('Each image must be a valid URL.')).default([]),
  })
  .refine((d) => d.mrp >= d.price, {
    message: 'MRP must be greater than or equal to Selling Price.',
    path: ['mrp'],
  });

export type ProductFormInput = z.infer<typeof ProductFormSchema>;
