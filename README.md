# City Mall E-commerce Application

A production-ready, scalable e-commerce platform built with Laravel (backend) and React (frontend).

## 🚀 Features

### Core Functionality
- **Mobile OTP Authentication** - Registration and login via SMS verification
- **Product Management** - Full CRUD with categories, images, and inventory
- **Shopping Cart** - Real-time cart updates with persistent storage
- **Order Processing** - Complete checkout flow with multiple payment methods
- **Payment Integration** - Razorpay, UPI, and Cash on Delivery
- **WhatsApp Notifications** - Automatic order forwarding to business number
- **Admin Dashboard** - Complete admin panel with analytics
- **Analytics Engine** - Revenue tracking, sales metrics, and insights
- **Responsive Design** - Mobile-first, modern UI with animations

### Technical Stack

#### Backend
- **Framework**: Laravel 11 (PHP 8.2+)
- **Database**: MySQL with optimized schema
- **Authentication**: Laravel Sanctum
- **File Storage**: Local storage with image optimization
- **SMS/WhatsApp**: Twilio integration
- **Payments**: Razorpay API
- **Permissions**: Spatie Laravel Permission

#### Frontend
- **Framework**: React 18 with Hooks
- **Build Tool**: Vite
- **State Management**: Redux Toolkit
- **Styling**: Tailwind CSS
- **UI Components**: Headless UI + Custom components
- **Animations**: Framer Motion
- **Icons**: Lucide React

## 📁 Project Structure

```
DAILY MALL/
├── backend/                    # Laravel Application
│   ├── app/
│   │   ├── Http/Controllers/
│   │   │   ├── Api/          # Public API endpoints
│   │   │   ├── Admin/         # Admin panel endpoints
│   │   │   └── Auth/          # Authentication
│   │   ├── Models/           # Eloquent models
│   │   └── Services/         # Business logic
│   ├── database/
│   │   ├── migrations/        # Database schema
│   │   └── seeders/          # Sample data
│   ├── config/               # Configuration files
│   └── routes/               # API routes
├── frontend/                  # React Application
│   ├── src/
│   │   ├── components/       # Reusable UI components
│   │   ├── pages/           # Page components
│   │   ├── store/           # Redux store
│   │   ├── services/         # API services
│   │   └── utils/           # Helper functions
│   ├── public/               # Static assets
│   ├── package.json          # Dependencies
│   └── vite.config.js        # Build configuration
└── docs/                   # Documentation
```

## 🛠️ Installation & Setup

### Prerequisites
- PHP 8.2+
- Node.js 18+
- MySQL 8.0+
- Composer
- npm/yarn

### Backend Setup
```bash
# Clone the repository
git clone <repository-url>
cd DAILY MALL/backend

# Install dependencies
composer install

# Environment setup
cp .env.example .env
# Configure database, Twilio, Razorpay keys

# Generate application key
php artisan key:generate

# Run migrations
php artisan migrate

# Seed database (optional)
php artisan db:seed

# Start development server
php artisan serve
```

### Frontend Setup
```bash
# Navigate to frontend
cd ../frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

## 🔐 Configuration

### Environment Variables

#### Backend (.env)
```env
# Database
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=city_mall
DB_USERNAME=root
DB_PASSWORD=your_password

# Twilio (SMS/WhatsApp)
TWILIO_SID=your_twilio_sid
TWILIO_TOKEN=your_twilio_token
TWILIO_FROM=your_twilio_number

# Razorpay
RAZORPAY_KEY_ID=your_key_id
RAZORPAY_KEY_SECRET=your_key_secret

# WhatsApp Business
BUSINESS_WHATSAPP_NUMBER=8506874871
```

#### Frontend
Create `.env.local` in frontend directory:
```env
VITE_API_BASE_URL=http://localhost:8000/api
```

## 📊 Database Schema

### Key Tables
- **users** - User accounts with roles
- **otps** - One-time passwords for authentication
- **categories** - Product categories with hierarchy
- **products** - Product catalog with inventory
- **carts** - Shopping cart data
- **cart_items** - Individual cart items
- **orders** - Order information and status
- **order_items** - Order line items
- **payments** - Payment transaction records
- **addresses** - User shipping addresses
- **analytics_logs** - System event tracking

## 🚀 API Endpoints

### Authentication
- `POST /api/auth/send-otp` - Send OTP to mobile
- `POST /api/auth/verify-otp` - Verify OTP and authenticate
- `GET /api/auth/profile` - Get user profile
- `POST /api/auth/logout` - Logout user

### Products
- `GET /api/products` - List products with filters
- `GET /api/products/{id}` - Get product details
- `GET /api/products/featured` - Get featured products
- `GET /api/products/search` - Search products

### Cart
- `GET /api/cart` - Get user cart
- `POST /api/cart/add` - Add item to cart
- `PUT /api/cart/update` - Update cart item
- `DELETE /api/cart/remove/{id}` - Remove item from cart

### Orders
- `GET /api/orders` - Get user orders
- `POST /api/orders` - Create new order
- `GET /api/orders/{id}` - Get order details
- `PATCH /api/orders/{id}/cancel` - Cancel order

### Payments
- `POST /api/payments/razorpay/create-order` - Create Razorpay order
- `POST /api/payments/razorpay/verify` - Verify Razorpay payment
- `POST /api/payments/upi/initiate` - Initiate UPI payment
- `POST /api/payments/cod/confirm` - Confirm COD order

### Admin Panel
- `POST /api/admin/login` - Admin authentication
- `GET /api/admin/dashboard` - Dashboard statistics
- `GET /api/admin/products` - Manage products
- `GET /api/admin/orders` - Manage orders
- `GET /api/admin/analytics` - View analytics
- `GET /api/admin/users` - Manage users

## 🎨 Frontend Components

### UI Components
- **Layout** - Main application layout
- **Header** - Navigation and cart
- **Footer** - Site footer
- **ProductCard** - Product display card
- **CartItem** - Shopping cart item
- **Button** - Custom button component
- **Modal** - Reusable modal
- **Loading** - Loading states
- **Toast** - Notification system

### Pages
- **Home** - Landing page with featured products
- **Products** - Product listing with filters
- **ProductDetail** - Individual product page
- **Cart** - Shopping cart management
- **Checkout** - Order completion flow
- **Orders** - Order history and tracking
- **Profile** - User account management
- **Auth** - Login and registration
- **AdminDashboard** - Admin control panel

## 📱 Features

### User Experience
- **Mobile-First Design** - Optimized for mobile devices
- **Progressive Web App** - PWA capabilities
- **Real-Time Updates** - Live cart and order status
- **Offline Support** - Service worker for offline functionality
- **Dark Mode** - Toggle between light and dark themes
- **Smooth Animations** - Micro-interactions and transitions

### Performance
- **Lazy Loading** - Images and components loaded on demand
- **Code Splitting** - Route-based code splitting
- **Image Optimization** - WebP format with fallbacks
- **Caching Strategy** - API response caching
- **Database Indexing** - Optimized query performance

## 🔒 Security Features

### Authentication & Authorization
- **OTP-Based Login** - Secure mobile verification
- **JWT Tokens** - Secure API authentication
- **Role-Based Access** - User and admin roles
- **Rate Limiting** - API abuse prevention
- **CSRF Protection** - Cross-site request forgery prevention
- **Input Validation** - Comprehensive data validation
- **SQL Injection Prevention** - Parameterized queries

### Data Protection
- **Password Hashing** - Bcrypt encryption
- **Sensitive Data Masking** - Personal information protection
- **Secure Headers** - CORS and security headers
- **HTTPS Enforcement** - SSL/TLS requirements
- **Audit Logging** - Security event tracking

## 📈 Analytics & Reporting

### Metrics Tracked
- **Revenue Analytics** - Daily, weekly, monthly, yearly
- **Order Analytics** - Order volume and status distribution
- **Product Performance** - Best-selling and trending items
- **User Analytics** - Registration and activity metrics
- **Conversion Tracking** - Funnel analysis and optimization

### Reports Available
- **Sales Reports** - Revenue and transaction data
- **Inventory Reports** - Stock levels and movement
- **Customer Reports** - User behavior and preferences
- **Performance Reports** - Site speed and uptime metrics
- **Export Functionality** - CSV and Excel downloads

## 🚀 Deployment

### Production Deployment

#### Backend (Apache/Nginx)
```apache
# Apache .htaccess
<IfModule mod_rewrite.c>
    RewriteEngine On
    RewriteRule ^(.*)$ public/index.php [QSA,L]
</IfModule>
```

```nginx
# Nginx configuration
server {
    listen 80;
    server_name your-domain.com;
    root /path/to/DAILY MALL/backend/public;
    
    location / {
        try_files $uri $uri/ /index.php?$query_string;
    }
}
```

#### Frontend
```bash
# Build for production
npm run build

# Deploy to static hosting
# Upload dist/ folder to your web server
```

### Environment Configuration
- **Production Database** - Optimized MySQL configuration
- **Caching Setup** - Redis or Memcached integration
- **Load Balancing** - Multiple server configuration
- **SSL Certificate** - HTTPS setup and enforcement
- **Backup Strategy** - Automated database backups

## 🧪 Testing

### Backend Tests
```bash
# Run PHPUnit tests
php artisan test

# Run specific test
php artisan test --filter ProductTest
```

### Frontend Tests
```bash
# Run Jest tests
npm test

# Run tests with coverage
npm run test:coverage
```

## 📚 Documentation

### API Documentation
- **OpenAPI Specification** - RESTful API documentation
- **Postman Collection** - Complete API testing collection
- **Authentication Guide** - OAuth and JWT implementation
- **Payment Integration** - Razorpay and UPI setup instructions

### Development Documentation
- **Code Standards** - PHP and JavaScript coding guidelines
- **Database Schema** - ERD and table relationships
- **Deployment Guide** - Step-by-step production setup
- **Troubleshooting** - Common issues and solutions

## 🔧 Customization

### Theming
- **Color Palette** - Easily customizable brand colors
- **Typography** - Font family and sizing system
- **Component Library** - Extensible UI components
- **Layout System** - Flexible page layouts

### Business Logic
- **Payment Gateways** - Pluggable payment system
- **Shipping Rules** - Configurable shipping logic
- **Tax Calculation** - Flexible tax system
- **Inventory Management** - Stock tracking and alerts

## 🚀 Performance Optimization

### Database Optimization
- **Query Optimization** - Efficient Eloquent queries
- **Index Strategy** - Proper database indexing
- **Connection Pooling** - Database connection management
- **Caching Layer** - Redis integration

### Frontend Optimization
- **Bundle Analysis** - Webpack/Vite optimization
- **Tree Shaking** - Dead code elimination
- **Asset Compression** - Gzip and Brotli support
- **CDN Integration** - Static asset delivery

## 📞 Support & Maintenance

### Monitoring
- **Error Logging** - Comprehensive error tracking
- **Performance Metrics** - Application performance monitoring
- **Uptime Tracking** - Service availability monitoring
- **Health Checks** - System status endpoints

### Maintenance Tasks
- **Database Backups** - Automated backup scheduling
- **Log Rotation** - Log file management
- **Cache Clearing** - Cache cleanup procedures
- **Security Updates** - Dependency management

## 🤝 Contributing

### Development Workflow
1. Fork the repository
2. Create feature branch
3. Make changes with proper testing
4. Submit pull request with description

### Code Standards
- Follow PSR-12 for PHP code
- Use ESLint for JavaScript code
- Write comprehensive tests
- Document new features

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🌟 Future Enhancements

### Planned Features
- **Multi-vendor Support** - Multiple seller marketplace
- **Advanced Analytics** - AI-powered insights
- **Mobile Apps** - Native iOS and Android applications
- **Progressive Web App** - Enhanced PWA functionality
- **Internationalization** - Multi-language support

---

**Built with ❤️ for modern e-commerce experiences**
