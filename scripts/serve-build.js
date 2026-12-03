// Script chạy thư mục build/ tĩnh kèm reverse proxy /api/* tới Backend để giữ nguyên cookie và tránh CORS.
const fs = require('fs');
const path = require('path');
const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');

const ROOT_DIR = path.resolve(__dirname, '..');
const BUILD_DIR = path.join(ROOT_DIR, 'build');
const INDEX_HTML = path.join(BUILD_DIR, 'index.html');
const PACKAGE_JSON = path.join(ROOT_DIR, 'package.json');

const readDefaultProxy = () => {
  try {
    const pkg = JSON.parse(fs.readFileSync(PACKAGE_JSON, 'utf-8'));
    return typeof pkg.proxy === 'string' && pkg.proxy.trim()
      ? pkg.proxy.trim()
      : 'https://alta-api.local:5094';
  } catch {
    return 'https://alta-api.local:5094';
  }
};

if (!fs.existsSync(INDEX_HTML)) {
  console.error(
    'Chưa tìm thấy build/index.html. Vui lòng chạy "npm run build" trước khi chạy serve:build.',
  );
  process.exit(1);
}

const PORT = Number(process.env.PORT) || 3000;
const API_TARGET = (process.env.API_TARGET || readDefaultProxy()).replace(/\/+$/, '');

const app = express();

// 1. Chuyển tiếp toàn bộ request /api/* sang Backend thật
app.use(
  createProxyMiddleware('/api', {
    target: API_TARGET,
    changeOrigin: true,
    secure: false,
    cookieDomainRewrite: '',
    onProxyRes: (proxyRes, req) => {
      // Cho phép trình duyệt lưu HttpOnly Cookie khi chạy proxy HTTP ở máy local (localhost / 127.0.0.1)
      if (!req.secure && Array.isArray(proxyRes.headers['set-cookie'])) {
        proxyRes.headers['set-cookie'] = proxyRes.headers['set-cookie'].map((cookie) =>
          cookie
            .replace(/;\s*Secure/gi, '')
            .replace(/;\s*SameSite\s*=\s*None/gi, '; SameSite=Lax'),
        );
      }
    },
    onError: (err, _req, res) => {
      if (!res.headersSent) {
        res.status(502).json({
          message: `Không kết nối được tới Backend (${API_TARGET}): ${err.message}`,
        });
      }
    },
  }),
);

// 2. Phục vụ file tĩnh trong thư mục build/
app.use(
  express.static(BUILD_DIR, {
    setHeaders: (res, filePath) => {
      if (path.basename(filePath) === 'index.html') {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      }
    },
  }),
);

// 3. SPA fallback cho React Router (tránh 404 khi F5 trên route con)
app.use((_req, res) => {
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.sendFile(INDEX_HTML);
});

app.listen(PORT, () => {
  console.log(`Build server đang chạy tại: http://localhost:${PORT}`);
  console.log(`Đang proxy /api/* -> ${API_TARGET}`);
});

