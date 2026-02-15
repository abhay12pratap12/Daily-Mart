# City Mall E-commerce - Deployment Guide

This guide covers deploying the City Mall e-commerce application to production.

## 📋 Prerequisites

### Server Requirements
- **PHP**: 8.2 or higher
- **Web Server**: Apache 2.4+ or Nginx 1.18+
- **Database**: MySQL 8.0+ or MariaDB 10.3+
- **Node.js**: 18.0+ (for frontend build)
- **Composer**: Latest version
- **SSL Certificate**: Required for production

### Optional but Recommended
- **Redis**: For caching and sessions
- **Supervisor**: For queue workers
- **Mail Server**: For transactional emails
- **CDN**: For static asset delivery

## 🗄️ Database Setup

### MySQL Configuration
```sql
-- Create database
CREATE DATABASE city_mall CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Create user with privileges
CREATE USER 'citymall'@'localhost' IDENTIFIED BY 'secure_password';
GRANT ALL PRIVILEGES ON city_mall.* TO 'citymall'@'localhost';
FLUSH PRIVILEGES;
```

### Optimized MySQL Settings
```ini
[mysqld]
innodb_buffer_pool_size = 256M
innodb_log_file_size = 64M
innodb_flush_log_at_trx_commit = 1
innodb_flush_method = O_DIRECT
query_cache_size = 64M
query_cache_type = 1
max_connections = 200
```

## 🚀 Backend Deployment

### 1. Clone Repository
```bash
cd /var/www/
git clone <repository-url> city-mall
cd city-mall/backend
```

### 2. Install Dependencies
```bash
composer install --optimize-autoloader --no-dev
```

### 3. Environment Configuration
```bash
cp .env.example .env
nano .env
```

Configure production environment:
```env
APP_NAME="City Mall"
APP_ENV=production
APP_KEY=base64:YOUR_GENERATED_KEY
APP_DEBUG=false
APP_URL=https://your-domain.com

# Database
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=city_mall
DB_USERNAME=citymall
DB_PASSWORD=secure_password

# Cache
CACHE_DRIVER=redis
QUEUE_CONNECTION=redis

# Session
SESSION_DRIVER=redis

# Filesystem
FILESYSTEM_DISK=public

# Twilio
TWILIO_SID=your_production_sid
TWILIO_TOKEN=your_production_token
TWILIO_FROM=your_twilio_number

# Razorpay
RAZORPAY_KEY_ID=your_production_key
RAZORPAY_KEY_SECRET=your_production_secret

# WhatsApp
BUSINESS_WHATSAPP_NUMBER=8506874871
```

### 4. Generate Application Key
```bash
php artisan key:generate --force
```

### 5. Run Migrations
```bash
php artisan migrate --force
```

### 6. Optimize Application
```bash
php artisan config:cache
php artisan route:cache
php artisan view:cache
php artisan optimize
```

### 7. Set Permissions
```bash
chown -R www-data:www-data storage bootstrap/cache
chmod -R 775 storage bootstrap/cache
chmod -R 755 storage/logs
```

### 8. Create Storage Link
```bash
php artisan storage:link
```

## 🌐 Web Server Configuration

### Apache Configuration
Create `/etc/apache2/sites-available/city-mall.conf`:
```apache
<VirtualHost *:80>
    ServerName your-domain.com
    DocumentRoot /var/www/city-mall/backend/public
    
    <Directory /var/www/city-mall/backend/public>
        AllowOverride All
        Require all granted
    </Directory>
    
    # Redirect to HTTPS
    RewriteEngine On
    RewriteCond %{HTTPS} off
    RewriteRule ^(.*)$ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]
</VirtualHost>

<VirtualHost *:443>
    ServerName your-domain.com
    DocumentRoot /var/www/city-mall/backend/public
    
    <Directory /var/www/city-mall/backend/public>
        AllowOverride All
        Require all granted
    </Directory>
    
    # SSL Configuration
    SSLEngine on
    SSLCertificateFile /path/to/your/certificate.crt
    SSLCertificateKeyFile /path/to/your/private.key
    
    # Security Headers
    Header always set X-Frame-Options DENY
    Header always set X-Content-Type-Options nosniff
    Header always set X-XSS-Protection "1; mode=block"
    Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains"
</VirtualHost>
```

Enable site:
```bash
sudo a2ensite city-mall.conf
sudo a2enmod rewrite
sudo a2enmod headers
sudo systemctl reload apache2
```

### Nginx Configuration
Create `/etc/nginx/sites-available/city-mall`:
```nginx
server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;
    root /var/www/city-mall/backend/public;
    index index.php;

    # SSL Configuration
    ssl_certificate /path/to/your/certificate.crt;
    ssl_certificate_key /path/to/your/private.key;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512:ECDHE-RSA-AES256-GCM-SHA384:DHE-RSA-AES256-GCM-SHA384;
    ssl_prefer_server_ciphers off;

    # Security Headers
    add_header X-Frame-Options DENY always;
    add_header X-Content-Type-Options nosniff always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    # Laravel Configuration
    location / {
        try_files $uri $uri/ /index.php?$query_string;
    }

    location ~ \.php$ {
        fastcgi_pass unix:/var/run/php/php8.2-fpm.sock;
        fastcgi_index index.php;
        fastcgi_param SCRIPT_FILENAME $realpath_root$fastcgi_script_name;
        include fastcgi_params;
    }

    # Static Assets
    location ~* \.(jpg|jpeg|png|gif|ico|css|js|svg|woff|woff2)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

Enable site:
```bash
sudo ln -s /etc/nginx/sites-available/city-mall /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

## 🎨 Frontend Deployment

### 1. Build for Production
```bash
cd /var/www/city-mall/frontend
npm ci --production
npm run build
```

### 2. Configure Production Build
Create `.env.production`:
```env
VITE_API_BASE_URL=https://your-domain.com/api
```

### 3. Deploy to Web Server
```bash
# Copy built files to web root
sudo cp -r dist/* /var/www/city-mall/frontend/

# Set permissions
sudo chown -R www-data:www-data /var/www/city-mall/frontend
sudo chmod -R 755 /var/www/city-mall/frontend
```

### 4. Configure Web Server for SPA
Add to your web server configuration:

**Apache**:
```apache
<Directory /var/www/city-mall/frontend>
    RewriteEngine On
    RewriteCond %{REQUEST_FILENAME} !-f
    RewriteCond %{REQUEST_FILENAME} !-d
    RewriteRule . /index.html [L]
</Directory>
```

**Nginx**:
```nginx
location / {
    try_files $uri $uri/ /index.html;
}
```

## 🗃️ Queue Setup

### Supervisor Configuration
Create `/etc/supervisor/conf.d/city-mall-worker.conf`:
```ini
[program:city-mall-worker]
process_name=%(program_name)s_%(process_num)02d
command=php /var/www/city-mall/backend/artisan queue:work --sleep=3 --tries=3 --max-time=3600
autostart=true
autorestart=true
user=www-data
numprocs=4
redirect_stderr=true
stdout_logfile=/var/log/supervisor/city-mall-worker.log
stopwaitsecs=3600
```

Start workers:
```bash
sudo supervisorctl reread
sudo supervisorctl update
sudo supervisorctl start city-mall-worker:*
```

## 📦 Cache Setup

### Redis Configuration
Edit `/etc/redis/redis.conf`:
```ini
# Memory
maxmemory 256mb
maxmemory-policy allkeys-lru

# Persistence
save 900 1
save 300 10
save 60 10000

# Security
requirepass your_redis_password
```

Start Redis:
```bash
sudo systemctl enable redis
sudo systemctl start redis
```

## 🔒 Security Hardening

### 1. Firewall Configuration
```bash
# UFW (Ubuntu)
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable

# iptables
sudo iptables -A INPUT -p tcp --dport 22 -j ACCEPT
sudo iptables -A INPUT -p tcp --dport 80 -j ACCEPT
sudo iptables -A INPUT -p tcp --dport 443 -j ACCEPT
sudo iptables -A INPUT -j DROP
```

### 2. SSL Certificate (Let's Encrypt)
```bash
# Install Certbot
sudo apt install certbot python3-certbot-apache

# Get certificate
sudo certbot --apache -d your-domain.com

# Auto-renewal
sudo crontab -e
# Add: 0 12 * * * /usr/bin/certbot renew --quiet
```

### 3. File Permissions
```bash
# Secure sensitive files
chmod 600 .env
chmod 600 storage/oauth-*.key
chmod 600 storage/*.key

# Set proper ownership
chown -R www-data:www-data .
```

## 📊 Monitoring Setup

### 1. Log Rotation
Create `/etc/logrotate.d/city-mall`:
```
/var/www/city-mall/backend/storage/logs/*.log {
    daily
    missingok
    rotate 52
    compress
    delaycompress
    notifempty
    create 644 www-data www-data
    postrotate
        /usr/bin/php /var/www/city-mall/backend/artisan log:clear
    endscript
}
```

### 2. Health Check Endpoint
Add to `routes/api.php`:
```php
Route::get('/health', function () {
    return response()->json([
        'status' => 'ok',
        'timestamp' => now()->toISOString(),
        'version' => config('app.version'),
        'environment' => config('app.env')
    ]);
});
```

### 3. Monitoring Script
Create `/usr/local/bin/city-mall-monitor.sh`:
```bash
#!/bin/bash

# Health check
response=$(curl -s -o /dev/null -w "%{http_code}" https://your-domain.com/api/health)

if [ $response != "200" ]; then
    # Send alert (email, Slack, etc.)
    echo "City Mall health check failed with status $response" | mail -s "Health Alert" admin@your-domain.com
fi

# Check disk space
disk_usage=$(df / | awk 'NR==2 {print $5}' | sed 's/%//')
if [ $disk_usage -gt 80 ]; then
    echo "Disk usage is ${disk_usage}%" | mail -s "Disk Alert" admin@your-domain.com
fi
```

Add to crontab:
```bash
# Every 5 minutes
*/5 * * * * /usr/local/bin/city-mall-monitor.sh
```

## 🔄 Backup Strategy

### 1. Database Backup
Create `/usr/local/bin/backup-database.sh`:
```bash
#!/bin/bash

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/var/backups/city-mall"
DB_NAME="city_mall"

mkdir -p $BACKUP_DIR

# Create backup
mysqldump -u citymall -p'secure_password' $DB_NAME | gzip > $BACKUP_DIR/db_backup_$DATE.sql.gz

# Remove old backups (keep 7 days)
find $BACKUP_DIR -name "db_backup_*.sql.gz" -mtime +7 -delete
```

### 2. Files Backup
```bash
#!/bin/bash

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/var/backups/city-mall"

# Backup application files
tar -czf $BACKUP_DIR/files_backup_$DATE.tar.gz /var/www/city-mall

# Remove old backups
find $BACKUP_DIR -name "files_backup_*.tar.gz" -mtime +7 -delete
```

### 3. Cron Jobs
```bash
# Database backup at 2 AM
0 2 * * * /usr/local/bin/backup-database.sh

# Files backup at 3 AM on Sunday
0 3 * * 0 /usr/local/bin/backup-files.sh
```

## 🚀 Performance Optimization

### 1. PHP Optimization
Edit `php.ini`:
```ini
memory_limit = 256M
max_execution_time = 300
max_input_time = 300
upload_max_filesize = 20M
post_max_size = 20M
opcache.enable=1
opcache.memory_consumption=128
opcache.interned_strings_buffer=8
opcache.max_accelerated_files=4000
opcache.revalidate_freq=60
opcache.fast_shutdown=1
```

### 2. Database Optimization
```sql
-- Add indexes for better performance
CREATE INDEX idx_products_category_active ON products(category_id, is_active);
CREATE INDEX idx_orders_user_status ON orders(user_id, status);
CREATE INDEX idx_order_items_order_product ON order_items(order_id, product_id);
```

### 3. Web Server Optimization
**Apache**:
```apache
<IfModule mod_deflate.c>
    SetOutputFilter DEFLATE
    AddOutputFilterByType DEFLATE text/plain text/html text/xml text/css text/javascript application/javascript application/xml+rss
</IfModule>

<IfModule mod_expires.c>
    ExpiresActive On
    ExpiresByType image/jpg "access plus 1 year"
    ExpiresByType image/jpeg "access plus 1 year"
    ExpiresByType image/gif "access plus 1 year"
    ExpiresByType image/png "access plus 1 year"
    ExpiresByType text/css "access plus 1 month"
    ExpiresByType application/javascript "access plus 1 month"
</IfModule>
```

## 🔧 Maintenance Mode

### Enable Maintenance
```bash
php artisan down --message="Site under maintenance. Back soon." --retry=60
```

### Disable Maintenance
```bash
php artisan up
```

## 📱 Mobile App Deployment (Future)

### Progressive Web App
The frontend is configured as a PWA with:
- Service worker for offline functionality
- App manifest for installability
- Responsive design for all devices

### Native Apps (Planned)
- React Native for iOS and Android
- Push notifications support
- Offline-first architecture

## 🚨 Troubleshooting

### Common Issues

#### 500 Internal Server Error
```bash
# Check Laravel logs
tail -f storage/logs/laravel.log

# Check permissions
ls -la storage/
```

#### Database Connection Failed
```bash
# Test database connection
php artisan tinker
>>> DB::connection()->getPdo()

# Check MySQL service
sudo systemctl status mysql
```

#### Queue Not Processing
```bash
# Check queue status
php artisan queue:failed

# Restart workers
sudo supervisorctl restart city-mall-worker:*
```

#### SSL Certificate Issues
```bash
# Test SSL configuration
sudo openssl x509 -in /path/to/certificate.crt -text -noout

# Check certificate expiry
sudo openssl x509 -in /path/to/certificate.crt -noout -dates
```

### Performance Issues

#### Slow Database Queries
```bash
# Enable query log
php artisan tinker
>>> DB::enableQueryLog();

# Check slow queries
mysql -u root -p -e "SHOW VARIABLES LIKE 'slow_query_log';"
```

#### High Memory Usage
```bash
# Check PHP memory usage
php -i | grep memory_limit

# Monitor system resources
htop
```

## 📞 Support

### Emergency Contacts
- **Development Team**: dev@your-domain.com
- **System Admin**: admin@your-domain.com
- **Emergency Phone**: +91-XXXXXXXXXX

### Documentation
- **API Documentation**: https://docs.your-domain.com
- **Admin Guide**: https://admin-docs.your-domain.com
- **User Manual**: https://help.your-domain.com

---

**Note**: This deployment guide assumes a Linux-based server. Adjust paths and commands based on your specific server environment.
