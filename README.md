# ServeNow - Restaurant Management SaaS Platform

A modern, full-stack restaurant management platform built with Next.js 14, TypeScript, and Supabase.

## 🌐 Live URLs

- **Main Website:** https://www.servenow.in
- **Restaurant Dashboard:** https://restaurants.servenow.in
- **Customer Menu:** https://www.servenow.in/[restaurant-slug]/menu

## ✨ Features

### For Restaurants
- 📊 Real-time dashboard with analytics
- 🍽️ Menu management with quantity options
- 📦 Inventory tracking with recipe-based deduction
- 💳 Integrated payment processing (Razorpay)
- 📱 Real-time order notifications
- 🎯 Offers and discount management
- 📈 Revenue analytics and reporting
- 👥 Customer management
- 🔔 Push notifications for new orders

### For Customers
- 🔍 Browse restaurant menus
- 🛒 Place orders (dine-in & online)
- 💰 Online payment via Razorpay
- 📄 Digital invoices
- 📍 Order tracking

### For Admins
- 🏢 Multi-restaurant management
- 📊 Platform-wide analytics
- 👤 User management
- ⚙️ System configuration

## 🚀 Tech Stack

- **Frontend:** Next.js 14 (App Router), React 18, TypeScript
- **Styling:** Tailwind CSS, Framer Motion
- **Backend:** Next.js API Routes
- **Database:** Supabase (PostgreSQL)
- **Authentication:** Supabase Auth + Custom Restaurant Auth
- **Payment:** Razorpay
- **Image Storage:** Cloudinary
- **Email:** Nodemailer (Gmail)
- **State Management:** React Query, Context API
- **UI Components:** Radix UI, Custom components

## 📁 Project Structure

```
Main-ServeNow/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── (public)/          # Public pages
│   │   ├── [restaurant]/      # Dynamic restaurant pages
│   │   ├── admin/             # Admin dashboard
│   │   ├── restaurant/        # Restaurant dashboard
│   │   ├── auth/              # Authentication
│   │   ├── payment/           # Payment flow
│   │   └── api/               # API routes
│   ├── components/            # React components
│   ├── contexts/              # React contexts
│   ├── hooks/                 # Custom hooks
│   ├── lib/                   # Utilities
│   ├── schemas/               # Validation schemas
│   ├── types/                 # TypeScript types
│   └── utils/                 # Helper functions
├── public/                    # Static assets
├── database-migrations/       # SQL migrations
├── middleware.ts              # Subdomain routing
└── next.config.js            # Next.js config
```

## 🛠️ Setup

### Prerequisites

- Node.js 18+ and npm
- Supabase account
- Cloudinary account
- Razorpay account (for payments)
- Gmail account (for emails)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd Main-ServeNow
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   
   Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```

   Fill in your credentials:
   ```env
   # Supabase
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
   SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
   
   # App URLs
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   NEXT_PUBLIC_RESTAURANT_URL=http://localhost:3000/restaurant
   
   # Cloudinary
   NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=your_cloud_name
   CLOUDINARY_API_KEY=your_api_key
   CLOUDINARY_API_SECRET=your_api_secret
   
   # Email
   EMAIL_USER=your_email@gmail.com
   EMAIL_APP_PASSWORD=your_app_password
   
   # Encryption
   ENCRYPTION_KEY=your_64_character_hex_key
   ```

4. **Run database migrations**
   
   Execute SQL files in `database-migrations/` in your Supabase SQL editor.

5. **Start development server**
   ```bash
   npm run dev
   ```

   Access at: http://localhost:3000

## 🌐 Subdomain Setup

The restaurant dashboard runs on a subdomain. See detailed guides:

- **Quick Start:** [SUBDOMAIN_QUICK_START.md](./docs/SUBDOMAIN_QUICK_START.md)
- **Full Setup:** [SUBDOMAIN_SETUP.md](./docs/SUBDOMAIN_SETUP.md)
- **Deployment:** [DEPLOYMENT_CHECKLIST.md](./docs/DEPLOYMENT_CHECKLIST.md)

### Quick DNS Setup

Add CNAME record:
```
Type: CNAME
Name: restaurants
Value: cname.vercel-dns.com
```

## 📦 Deployment

### Vercel (Recommended)

1. **Connect repository to Vercel**
   ```bash
   vercel
   ```

2. **Add environment variables** in Vercel dashboard

3. **Add domains:**
   - Main: `www.servenow.in`
   - Restaurant: `restaurants.servenow.in`

4. **Deploy**
   ```bash
   vercel --prod
   ```

### Other Platforms

The app can be deployed to any platform supporting Next.js:
- Netlify
- AWS Amplify
- Railway
- Self-hosted with PM2

## 🔐 Authentication

### Admin Login
- Uses Supabase Auth
- Access: Main domain `/auth/login`

### Restaurant Login
- Custom authentication
- Access: `restaurants.servenow.in` or `/auth/restaurant-login`
- Credentials stored in `restaurants` table

## 💳 Payment Integration

Razorpay is integrated for online payments:

1. Restaurant configures credentials in settings
2. Credentials are encrypted and stored
3. Customers can pay online during checkout
4. Webhooks handle payment verification

## 📊 Database Schema

Key tables:
- `users` - Admin users
- `restaurants` - Restaurant accounts
- `menu_items` - Menu items
- `orders` - Customer orders
- `payment_settings` - Encrypted payment credentials
- `inventory_items` - Stock management
- `recipes` - Ingredient requirements

## 🧪 Testing

```bash
# Run linter
npm run lint

# Fix linting issues
npm run lint:fix

# Build for production
npm run build

# Start production server
npm start
```

## 📝 Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix linting issues

## 🔧 Configuration

### Next.js Config
- Subdomain rewrites
- Payment page headers
- Webpack optimizations
- Console stripping in production

### Middleware
- Subdomain detection
- URL rewriting
- Redirect handling

## 🐛 Troubleshooting

### Common Issues

**Subdomain not working**
- Check DNS propagation
- Verify Vercel domain settings
- Clear browser cache

**Payment errors**
- Verify Razorpay credentials
- Check encryption key
- Review API logs

**Database errors**
- Run migrations
- Check Supabase connection
- Verify service role key

**Build errors**
- Clear `.next` folder
- Delete `node_modules` and reinstall
- Check TypeScript errors

## 📚 Documentation

All documentation is available in the [`docs/`](./docs/) folder:

- [Documentation Index](./docs/DOCUMENTATION_INDEX.md)
- [Subdomain Quick Start](./docs/SUBDOMAIN_QUICK_START.md)
- [Subdomain Setup Guide](./docs/SUBDOMAIN_SETUP.md)
- [Subdomain Architecture](./docs/SUBDOMAIN_ARCHITECTURE.md)
- [Subdomain Summary](./docs/SUBDOMAIN_SUMMARY.md)
- [Deployment Checklist](./docs/DEPLOYMENT_CHECKLIST.md)
- [Migration Guide](./docs/MIGRATION_GUIDE.md)
- [Visual Setup Guide](./docs/VISUAL_SETUP_GUIDE.md)
- [Redirect Test Guide](./docs/REDIRECT_TEST_GUIDE.md)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

[Your License Here]

## 🆘 Support

For issues and questions:
- Create an issue on GitHub
- Contact: servenow.operations@gmail.com

## 🎯 Roadmap

- [ ] Multi-language support
- [ ] Mobile apps (iOS/Android)
- [ ] Advanced analytics
- [ ] Table reservation system
- [ ] Loyalty program
- [ ] Integration with delivery platforms

## 🙏 Acknowledgments

Built with:
- Next.js
- Supabase
- Tailwind CSS
- Radix UI
- Razorpay
- Cloudinary

---

Made with ❤️ by ServeNow Team
