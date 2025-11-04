import { useCallback, useMemo, useRef, useState } from 'react';
import Papa from 'papaparse';

type ProductInput = {
  title: string;
  description: string;
  price?: string;
  category?: string;
  imageUrl?: string;
};

export default function HomePage() {
  const [cookiesJson, setCookiesJson] = useState('');
  const [product, setProduct] = useState<ProductInput>({ title: '', description: '', price: '' });
  const [logs, setLogs] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [csvText, setCsvText] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const appendLog = useCallback((line: string) => {
    setLogs((prev) => [...prev, `[${new Date().toLocaleTimeString()}] ${line}`]);
  }, []);

  const parsedCookies = useMemo(() => {
    try {
      const arr = JSON.parse(cookiesJson);
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }, [cookiesJson]);

  const handleSingleSubmit = useCallback(async () => {
    setIsSubmitting(true);
    setLogs([]);
    try {
      appendLog('Submitting single product...');
      const response = await fetch('/api/add-product', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cookies: parsedCookies, product })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || 'Request failed');
      appendLog(`Success: ${data.message}`);
      if (data.screenshotDataUrl) {
        appendLog('Screenshot captured.');
      }
    } catch (err: any) {
      appendLog(`Error: ${err?.message || String(err)}`);
    } finally {
      setIsSubmitting(false);
    }
  }, [appendLog, parsedCookies, product]);

  const parseCsvAndRun = useCallback(async () => {
    setIsSubmitting(true);
    setLogs([]);
    try {
      const parseResult = Papa.parse(csvText, { header: true, skipEmptyLines: true });
      if (parseResult.errors?.length) {
        appendLog(`CSV parse errors: ${parseResult.errors.map(e => e.message).join('; ')}`);
      }
      const rows = (parseResult.data as any[]).filter(Boolean);
      appendLog(`Parsed ${rows.length} rows. Starting automation...`);
      let successCount = 0;
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const payload: ProductInput = {
          title: row.title || row.product || row.name || '',
          description: row.description || row.desc || '',
          price: row.price || row.mrp || row.cost || '',
          category: row.category || row.cat || '',
          imageUrl: row.imageUrl || row.image || ''
        };
        if (!payload.title || !payload.description) {
          appendLog(`Row ${i + 1}: Missing title/description. Skipping.`);
          continue;
        }
        appendLog(`Row ${i + 1}: Adding product "${payload.title}"...`);
        try {
          const response = await fetch('/api/add-product', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ cookies: parsedCookies, product: payload })
          });
          const data = await response.json();
          if (!response.ok) throw new Error(data?.error || 'Request failed');
          successCount++;
          appendLog(`Row ${i + 1}: Success.`);
        } catch (err: any) {
          appendLog(`Row ${i + 1}: Error ${err?.message || String(err)}`);
        }
        // small delay to be gentle on server
        await new Promise((r) => setTimeout(r, 1500));
      }
      appendLog(`Completed. Success ${successCount}/${rows.length}.`);
    } catch (err: any) {
      appendLog(`Error: ${err?.message || String(err)}`);
    } finally {
      setIsSubmitting(false);
    }
  }, [appendLog, csvText, parsedCookies]);

  const onFilePick = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setCsvText(String(reader.result || ''));
    reader.readAsText(file);
  }, []);

  return (
    <div style={{ maxWidth: 900, margin: '40px auto', padding: 24, fontFamily: 'Inter, system-ui, Arial' }}>
      <h1>IndiaMART Product Automation</h1>
      <p>Provide IndiaMART cookies (JSON array) and product details. For bulk, upload CSV with headers: title, description, price, category, imageUrl.</p>

      <section style={{ marginTop: 24 }}>
        <h2>Authentication Cookies (JSON)</h2>
        <textarea
          placeholder='[{"name":"sid","value":"...","domain":".indiamart.com","path":"/"}]'
          value={cookiesJson}
          onChange={(e) => setCookiesJson(e.target.value)}
          rows={8}
          style={{ width: '100%', fontFamily: 'monospace' }}
        />
        <div style={{ fontSize: 12, color: '#666' }}>Parsed cookies: {parsedCookies.length}</div>
      </section>

      <section style={{ marginTop: 24 }}>
        <h2>Single Product</h2>
        <div style={{ display: 'grid', gap: 12 }}>
          <input placeholder="Title" value={product.title} onChange={(e) => setProduct(p => ({ ...p, title: e.target.value }))} />
          <textarea placeholder="Description" value={product.description} onChange={(e) => setProduct(p => ({ ...p, description: e.target.value }))} rows={5} />
          <input placeholder="Price" value={product.price || ''} onChange={(e) => setProduct(p => ({ ...p, price: e.target.value }))} />
          <input placeholder="Category (optional)" value={product.category || ''} onChange={(e) => setProduct(p => ({ ...p, category: e.target.value }))} />
          <input placeholder="Image URL (optional)" value={product.imageUrl || ''} onChange={(e) => setProduct(p => ({ ...p, imageUrl: e.target.value }))} />
        </div>
        <button disabled={isSubmitting} style={{ marginTop: 12 }} onClick={handleSingleSubmit}>
          {isSubmitting ? 'Working...' : 'Add Product'}
        </button>
      </section>

      <section style={{ marginTop: 24 }}>
        <h2>Bulk Upload (CSV)</h2>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <input ref={fileInputRef} type="file" accept=".csv" onChange={onFilePick} />
          <button onClick={() => fileInputRef.current?.click()}>Choose File</button>
        </div>
        <textarea
          placeholder="Paste CSV here (optional)"
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          rows={8}
          style={{ width: '100%', fontFamily: 'monospace', marginTop: 8 }}
        />
        <button disabled={isSubmitting} style={{ marginTop: 12 }} onClick={parseCsvAndRun}>
          {isSubmitting ? 'Processing...' : 'Run Bulk Automation'}
        </button>
      </section>

      <section style={{ marginTop: 24 }}>
        <h2>Logs</h2>
        <div style={{ background: '#111', color: '#0f0', padding: 12, borderRadius: 6, minHeight: 120, fontFamily: 'monospace', whiteSpace: 'pre-wrap' }}>
          {logs.map((l, idx) => (<div key={idx}>{l}</div>))}
        </div>
      </section>
    </div>
  );
}
