const http = require('http');

const PORT = process.env.PORT || 3000;

// 模拟数据
const mockProducts = [
  { id: 1, name: '编织袋-50x70cm', spec: '50x70cm 白色', minQty: 100, unit: '个', price: 0.5 },
  { id: 2, name: '编织袋-60x80cm', spec: '60x80cm 白色', minQty: 100, unit: '个', price: 0.6 },
  { id: 3, name: '编织袋-70x90cm', spec: '70x90cm 白色', minQty: 100, unit: '个', price: 0.7 },
  { id: 4, name: '编织袋-80x100cm', spec: '80x100cm 白色', minQty: 100, unit: '个', price: 0.8 },
  { id: 5, name: '编织袋-50x70cm', spec: '50x70cm 红色', minQty: 100, unit: '个', price: 0.55 },
];

const mockUser = {
  id: 1,
  phone: '13800000000',
  realName: '测试客户',
  role: 'customer',
  roleLabel: '客户',
  customerLevel: { id: 1, name: '一级客户', code: 'L1', discountRate: 1.0 }
};

const mockOrders = [
  { id: 1, orderNo: 'ORD20260317001', totalAmount: 500, status: '已完成', createdAt: '2026-03-10' },
  { id: 2, orderNo: 'ORD20260317002', totalAmount: 800, status: '已完成', createdAt: '2026-03-15' },
];

const mockFavorites = [
  { id: 1, productId: 1, productName: '编织袋-50x70cm', spec: '50x70cm 白色', price: 0.5, addAt: '2026-03-01' },
  { id: 2, productId: 2, productName: '编织袋-60x80cm', spec: '60x80cm 白色', price: 0.6, addAt: '2026-03-02' },
];

function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

function sendJson(res, data, statusCode = 200) {
  // 统一转换为前端期望的 { code: 0, data } 格式
  let normalized = data;
  if (data && data.success === true && !('code' in data)) {
    normalized = { code: 0, message: 'ok', data: data.data !== undefined ? data.data : data };
  }
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(normalized, null, 2));
}

const server = http.createServer((req, res) => {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  // 统一去掉 /mini 前缀，兼容 /api/mini/xxx 和 /api/xxx
  const rawUrl = req.url.split('?')[0];
  const url = rawUrl.replace(/^\/api\/mini\//, '/api/');
  console.log(`[Mock Server] ${req.method} ${req.url} -> ${url}`);

  // 健康检查
  if (rawUrl === '/health') {
    sendJson(res, { code: 0, message: 'ok', data: { status: 'ok' } });
    return;
  }

  // 登录
  if (url === '/api/auth/login' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      sendJson(res, {
        success: true,
        data: { token: 'mock-token-123', user: mockUser }
      });
    });
    return;
  }

  // 商品列表
  if (url === '/api/products' && req.method === 'GET') {
    const urlObj = new URL(req.url, `http://localhost:${PORT}`);
    const keyword = urlObj.searchParams.get('keyword') || '';
    let list = mockProducts;
    if (keyword) list = list.filter(p => p.name.includes(keyword));
    sendJson(res, {
      success: true,
      data: { list, total: list.length, customerLevel: mockUser.customerLevel }
    });
    return;
  }

  // 商品详情
  const productDetailMatch = url.match(/^\/api\/products\/(\d+)$/);
  if (productDetailMatch && req.method === 'GET') {
    const id = parseInt(productDetailMatch[1]);
    const product = mockProducts.find(p => p.id === id) || null;
    sendJson(res, { success: true, data: product });
    return;
  }

  // 创建订单
  if (url === '/api/orders' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      const data = JSON.parse(body || '{}');
      const items = data.items || [];
      const totalAmount = items.reduce((sum, item) => sum + (item.price || 0) * (item.quantity || 0), 0);
      const newOrder = {
        id: Date.now(),
        orderNo: `ORD${Date.now()}`,
        totalAmount,
        status: '待确认',
        createdAt: new Date().toISOString().slice(0, 10)
      };
      mockOrders.unshift(newOrder);
      sendJson(res, { success: true, data: newOrder });
    });
    return;
  }

  // 订单列表
  if (url === '/api/orders' && req.method === 'GET') {
    sendJson(res, { success: true, data: { list: mockOrders, total: mockOrders.length } });
    return;
  }

  // 订单详情
  const orderDetailMatch = url.match(/^\/api\/orders\/(\d+)$/);
  if (orderDetailMatch && req.method === 'GET') {
    const id = parseInt(orderDetailMatch[1]);
    const order = mockOrders.find(o => o.id === id) || null;
    sendJson(res, { success: true, data: order });
    return;
  }

  // 取消订单
  const orderCancelMatch = url.match(/^\/api\/orders\/(\d+)\/cancel$/);
  if (orderCancelMatch && req.method === 'POST') {
    sendJson(res, { success: true, data: {} });
    return;
  }

  // 再次购买
  const orderRepurchaseMatch = url.match(/^\/api\/orders\/(\d+)\/repurchase$/);
  if (orderRepurchaseMatch && req.method === 'POST') {
    sendJson(res, { success: true, data: {} });
    return;
  }

  // 收藏列表
  if (url === '/api/favorites' && req.method === 'GET') {
    sendJson(res, { success: true, data: { list: mockFavorites, total: mockFavorites.length } });
    return;
  }

  // 添加收藏
  if (url === '/api/favorites' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      const data = JSON.parse(body || '{}');
      sendJson(res, { success: true, data: { id: Date.now(), productId: data.productId } });
    });
    return;
  }

  // 删除收藏
  const deleteFavMatch = url.match(/^\/api\/favorites\/(\d+)$/);
  if (deleteFavMatch && req.method === 'DELETE') {
    sendJson(res, { success: true, data: {} });
    return;
  }

  // 对账单汇总
  if (url === '/api/statements/summary' && req.method === 'GET') {
    sendJson(res, {
      success: true,
      data: { totalAmount: 1300, paidAmount: 500, unpaidAmount: 800 }
    });
    return;
  }

  // 对账单明细
  if (url === '/api/statements/details' && req.method === 'GET') {
    sendJson(res, { success: true, data: { list: mockOrders, total: mockOrders.length } });
    return;
  }

  // 对账单（兼容旧路由）
  if (url === '/api/statements' && req.method === 'GET') {
    sendJson(res, {
      success: true,
      data: { totalAmount: 1300, paidAmount: 500, unpaidAmount: 800, list: mockOrders }
    });
    return;
  }

  // 404
  console.log(`[Mock Server] 404: ${req.method} ${req.url}`);
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ code: 404, message: 'Not found' }));
});

server.listen(PORT, () => {
  console.log(`\n✅ Mock Server 启动成功！`);
  console.log(`📡 服务地址: http://localhost:${PORT}`);
  console.log(`🔍 健康检查: http://localhost:${PORT}/health\n`);
  console.log(`💡 使用任意手机号即可登录（建议：13800000000）\n`);
});
