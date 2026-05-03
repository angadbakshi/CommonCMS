import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import multer from 'multer';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'marble@admin2024';

app.use(cors());
app.use(express.json());

// --- Static uploads ---
const uploadsDir = path.join(__dirname, '..', 'public', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
app.use('/uploads', express.static(uploadsDir));

// --- Multer setup ---
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safe = path.basename(file.originalname, ext).replace(/[^a-z0-9]/gi, '-').toLowerCase();
    cb(null, `${safe}-${Date.now()}${ext}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
  fileFilter: (_req, file, cb) => {
    if (/^image\/(jpeg|png|webp|gif)$/.test(file.mimetype)) cb(null, true);
    else cb(new Error('Only JPEG, PNG, WebP or GIF images are allowed'));
  },
});

const videoUpload = multer({
  storage,
  limits: { fileSize: 200 * 1024 * 1024 }, // 200 MB
  fileFilter: (_req, file, cb) => {
    if (/^video\/(mp4|quicktime|webm|x-msvideo)$/.test(file.mimetype)) cb(null, true);
    else cb(new Error('Only MP4, MOV, WebM or AVI videos are allowed'));
  },
});

// --- Data helpers ---
const dataDir = path.join(__dirname, 'data');
const productsFile = path.join(dataDir, 'products.json');
const blogsFile = path.join(dataDir, 'blogs.json');
const enquiriesFile = path.join(dataDir, 'enquiries.json');
const subscribersFile = path.join(dataDir, 'subscribers.json');
const settingsFile = path.join(dataDir, 'settings.json');

function readJSON(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
}

function writeJSON(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

// --- Auth middleware ---
function requireAuth(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const token = auth.slice(7);
  try {
    jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

// --- Auth routes ---
app.post('/api/auth/login', (req, res) => {
  const { password } = req.body;
  if (!password || password !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Invalid password' });
  }
  const token = jwt.sign({ role: 'admin' }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token });
});

// --- Upload route ---
app.post('/api/upload', requireAuth, upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  res.json({ url: `/uploads/${req.file.filename}` });
});

app.post('/api/upload/video', requireAuth, videoUpload.single('video'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  res.json({ url: `/uploads/${req.file.filename}` });
});

// --- Settings routes ---
app.get('/api/settings', (req, res) => {
  res.json(readJSON(settingsFile));
});

app.put('/api/settings', requireAuth, (req, res) => {
  writeJSON(settingsFile, req.body);
  res.json(req.body);
});

// --- llms.txt (AI/LLM discoverability) ---
app.get('/llms.txt', (req, res) => {
  const s = readJSON(settingsFile);
  const products = readJSON(productsFile);
  const blogs = readJSON(blogsFile);
  const siteUrl = s.aeo?.siteUrl || `${req.protocol}://${req.get('host')}`;
  const name = s.brand?.name || 'stone.';
  const desc = s.aeo?.organizationDescription || s.seo?.defaultDescription || '';
  const lines = [
    `# ${name}`,
    `> ${desc}`,
    '',
    `## About`,
    `${name} is a curated natural stone company offering premium marble, granite, and quartzite slabs.`,
    ...(s.aeo?.foundingYear ? [`Founded: ${s.aeo.foundingYear}`] : []),
    ...(s.contact?.address ? [`Address: ${s.contact.address}`] : []),
    ...(s.contact?.phone ? [`Phone: ${s.contact.phone}`] : []),
    ...(s.contact?.email ? [`Email: ${s.contact.email}`] : []),
    '',
    `## Products (${products.length} items)`,
    ...products.map(p => `- [${p.name}](${siteUrl}/products/${p.id}) — ${p.category}, origin: ${p.origin}`),
    '',
    `## Journal / Blog (${blogs.length} posts)`,
    ...blogs.map(b => `- [${b.title}](${siteUrl}/blog/${b.id})${b.date ? ` (${b.date})` : ''}`),
    '',
    `## Important URLs`,
    `- Homepage: ${siteUrl}/`,
    `- Collection: ${siteUrl}/#collection`,
    `- Blog: ${siteUrl}/blog`,
    `- Contact: ${siteUrl}/#contact`,
    '',
    `## Categories`,
    ...(s.categories || []).map(c => `- ${c}`),
    '',
    `*Generated automatically. Last updated: ${new Date().toISOString().split('T')[0]}*`,
  ];
  res.type('text/plain').send(lines.join('\n'));
});

// --- sitemap.xml ---
app.get('/sitemap.xml', (req, res) => {
  const s = readJSON(settingsFile);
  const products = readJSON(productsFile);
  const blogs = readJSON(blogsFile);
  const siteUrl = (s.aeo?.siteUrl || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
  const now = new Date().toISOString().split('T')[0];

  const url = (loc, priority = '0.8', freq = 'weekly') =>
    `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${now}</lastmod>\n    <changefreq>${freq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`;

  const urls = [
    url(`${siteUrl}/`, '1.0', 'daily'),
    url(`${siteUrl}/blog`, '0.8', 'weekly'),
    ...products.map(p => url(`${siteUrl}/products/${p.id}`, '0.9', 'weekly')),
    ...blogs.map(b => url(`${siteUrl}/blog/${b.id}`, '0.7', 'monthly')),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`;
  res.type('application/xml').send(xml);
});

// --- robots.txt ---
app.get('/robots.txt', (req, res) => {
  const s = readJSON(settingsFile);
  const siteUrl = (s.aeo?.siteUrl || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
  res.type('text/plain').send([
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    '',
    `Sitemap: ${siteUrl}/sitemap.xml`,
    `# LLM training / AI indexing`,
    `# llms.txt: ${siteUrl}/llms.txt`,
  ].join('\n'));
});

// --- Products routes ---
app.get('/api/products', (req, res) => {
  res.json(readJSON(productsFile));
});

app.get('/api/products/:id', (req, res) => {
  const products = readJSON(productsFile);
  const product = products.find(p => p.id === req.params.id);
  if (!product) return res.status(404).json({ error: 'Not found' });
  res.json(product);
});

app.post('/api/products', requireAuth, (req, res) => {
  const products = readJSON(productsFile);
  const newProduct = { ...req.body };
  if (!newProduct.id) {
    newProduct.id = newProduct.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }
  if (products.find(p => p.id === newProduct.id)) {
    return res.status(409).json({ error: 'Product with this ID already exists' });
  }
  products.push(newProduct);
  writeJSON(productsFile, products);
  res.status(201).json(newProduct);
});

app.put('/api/products/:id', requireAuth, (req, res) => {
  const products = readJSON(productsFile);
  const idx = products.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  products[idx] = { ...products[idx], ...req.body, id: req.params.id };
  writeJSON(productsFile, products);
  res.json(products[idx]);
});

app.delete('/api/products/:id', requireAuth, (req, res) => {
  const products = readJSON(productsFile);
  const idx = products.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  products.splice(idx, 1);
  writeJSON(productsFile, products);
  res.json({ success: true });
});

// --- Blogs routes ---
app.get('/api/blogs', (req, res) => {
  res.json(readJSON(blogsFile));
});

app.get('/api/blogs/:id', (req, res) => {
  const blogs = readJSON(blogsFile);
  const blog = blogs.find(b => b.id === req.params.id);
  if (!blog) return res.status(404).json({ error: 'Not found' });
  res.json(blog);
});

app.post('/api/blogs', requireAuth, (req, res) => {
  const blogs = readJSON(blogsFile);
  const newBlog = { ...req.body };
  if (!newBlog.id) {
    newBlog.id = newBlog.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }
  if (!newBlog.date) newBlog.date = new Date().toISOString().split('T')[0];
  if (blogs.find(b => b.id === newBlog.id)) {
    return res.status(409).json({ error: 'Blog with this ID already exists' });
  }
  blogs.push(newBlog);
  writeJSON(blogsFile, blogs);
  res.status(201).json(newBlog);
});

app.put('/api/blogs/:id', requireAuth, (req, res) => {
  const blogs = readJSON(blogsFile);
  const idx = blogs.findIndex(b => b.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  blogs[idx] = { ...blogs[idx], ...req.body, id: req.params.id };
  writeJSON(blogsFile, blogs);
  res.json(blogs[idx]);
});

app.delete('/api/blogs/:id', requireAuth, (req, res) => {
  const blogs = readJSON(blogsFile);
  const idx = blogs.findIndex(b => b.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  blogs.splice(idx, 1);
  writeJSON(blogsFile, blogs);
  res.json({ success: true });
});

// --- Enquiries routes ---
app.post('/api/enquiries', (req, res) => {
  const { firstName, lastName, email, phone, projectInterest, message } = req.body;
  if (!firstName || !email) return res.status(400).json({ error: 'firstName and email are required' });
  const enquiries = readJSON(enquiriesFile);
  const entry = {
    id: Date.now(),
    firstName, lastName, email, phone,
    projectInterest: projectInterest || '',
    message: message || '',
    submittedAt: new Date().toISOString(),
  };
  enquiries.push(entry);
  writeJSON(enquiriesFile, enquiries);
  res.status(201).json({ success: true });
});

app.get('/api/enquiries', requireAuth, (req, res) => {
  res.json(readJSON(enquiriesFile));
});

app.delete('/api/enquiries/:id', requireAuth, (req, res) => {
  const enquiries = readJSON(enquiriesFile);
  const idx = enquiries.findIndex(e => String(e.id) === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  enquiries.splice(idx, 1);
  writeJSON(enquiriesFile, enquiries);
  res.json({ success: true });
});

// --- Subscribers routes ---
app.post('/api/subscribers', (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'email is required' });
  const subscribers = readJSON(subscribersFile);
  if (subscribers.find(s => s.email === email)) {
    return res.status(409).json({ error: 'Already subscribed' });
  }
  subscribers.push({ email, subscribedAt: new Date().toISOString() });
  writeJSON(subscribersFile, subscribers);
  res.status(201).json({ success: true });
});

app.get('/api/subscribers', requireAuth, (req, res) => {
  res.json(readJSON(subscribersFile));
});

app.delete('/api/subscribers/:email', requireAuth, (req, res) => {
  const subscribers = readJSON(subscribersFile);
  const idx = subscribers.findIndex(s => s.email === decodeURIComponent(req.params.email));
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  subscribers.splice(idx, 1);
  writeJSON(subscribersFile, subscribers);
  res.json({ success: true });
});

app.listen(PORT, () => {
  console.log(`Stone CMS API running on http://localhost:${PORT}`);
});
