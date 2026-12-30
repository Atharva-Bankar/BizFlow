const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
if (require.main === module) require('dotenv').config({path:require('path').join(__dirname,'.env')});
const jwt = require('jsonwebtoken');
const User = require('./models/User');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorMiddleware');

// Routes
const authRoutes = require('./routes/authRoutes');
const customerRoutes = require('./routes/customerRoutes');
const employeeRoutes = require('./routes/employeeRoutes');
const serviceRoutes = require('./routes/serviceRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const orderRoutes = require('./routes/orderRoutes');
const invoiceRoutes = require('./routes/invoiceRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const expenseRoutes = require('./routes/expenseRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const reportRoutes = require('./routes/reportRoutes');
const taskRoutes = require('./routes/taskRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const settingsRoutes = require('./routes/settingsRoutes');
const searchRoutes = require('./routes/searchRoutes');
const auditLogRoutes = require('./routes/auditLogRoutes');



const app = express();
const server = http.createServer(app);

// Socket.IO setup for real-time notifications
const clientOrigin = process.env.CLIENT_URL || 'http://localhost:5173';
const io = new Server(server, {
  cors: { origin: clientOrigin, methods: ['GET', 'POST'] }
});

io.use(async (socket, next) => {
  try {
    const claims = jwt.verify(socket.handshake.auth.token, process.env.JWT_SECRET);
    const user = await User.findOne({ _id: claims.id, isActive: true });
    if (!user) throw new Error();
    socket.data.userId = String(user._id);
    socket.data.role = user.role;
    socket.data.expires = claims.exp;
    next();
  } catch { next(new Error('Unauthorized')); }
});
io.on('connection', socket => {
  socket.join(socket.data.userId);
  if (socket.data.role === 'admin') socket.join('role:admin');
  const timer=setTimeout(()=>socket.disconnect(true),Math.max(0,socket.data.expires*1000-Date.now()));
  socket.on('disconnect',()=>clearTimeout(timer));
});

// Make io available in controllers
app.set('io', io);
server.io = io;

// Security Headers & Rate Limiting
const googleEnabled = Boolean(process.env.GOOGLE_CLIENT_ID);
app.use(helmet({
  crossOriginResourcePolicy: false,
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: googleEnabled ? ["'self'", 'https://accounts.google.com'] : ["'self'"],
      frameSrc: googleEnabled ? ["'self'", 'https://accounts.google.com'] : ["'self'"],
      connectSrc: ["'self'", 'ws:', 'wss:', clientOrigin, ...(googleEnabled ? ['https://accounts.google.com'] : [])],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com', ...(googleEnabled ? ['https://accounts.google.com'] : [])],
      fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
      imgSrc: ["'self'", 'data:', 'https:'],
    },
  },
}));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 600, // limit each IP to 600 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests from this IP, please try again later.' }
});
app.use('/api', limiter);

// CORS & Parsing
app.use(cors({ origin: clientOrigin, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: false }));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/audit-logs', auditLogRoutes);

// Optionally serve the production SPA from the API origin.
if (process.env.SERVE_UI === 'true') {
  const ui = require('path').join(__dirname,'../frontend/dist');
  app.use(express.static(ui));
  app.get(/^(?!\/api(?:\/|$)).*/, (req,res) => res.sendFile(require('path').join(ui,'index.html')));
}
// Health check
app.get('/', (req, res) => res.json({ message: 'BizFlow API is running', version: '1.0.0' }));

// 404 handler
app.use((req, res) => res.status(404).json({ success: false, message: 'Route not found' }));

// Global error handler
app.use(errorHandler);

if (require.main === module) {
  connectDB().then(() => server.listen(process.env.PORT || 5000, () => console.log('BizFlow ready')))
    .catch(() => { console.error('Check database and authentication configuration'); process.exitCode=1; });
}
module.exports = server;
