import type { NextApiRequest, NextApiResponse } from 'next';
import { addProduct, AddProductRequest } from '../../lib/automation/indiamart';

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '2mb',
    },
    externalResolver: true,
  },
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const body = req.body as AddProductRequest | undefined;
  if (!body || !body.product || !body.product.title || !body.product.description) {
    return res.status(400).json({ error: 'Missing required fields: product.title, product.description' });
  }

  try {
    const result = await addProduct(body);
    if (!result.success) {
      return res.status(500).json({ error: result.message });
    }
    return res.status(200).json({ message: result.message, screenshotDataUrl: result.screenshotDataUrl });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Unexpected error' });
  }
}
