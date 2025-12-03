# Frontend - Product AI Application

A modern, responsive web application built with Next.js 16, React 19, and Tailwind CSS. This frontend application provides a user-friendly interface for product management with AI-powered features, authentication, and real-time data synchronization using Firebase.

## 🚀 Tech Stack

- **Framework**: [Next.js 16.0.6](https://nextjs.org/) (Pages Router)
- **React**: 19.2.0
- **Styling**: Tailwind CSS 4.1.17
- **Authentication**: Firebase Authentication
- **Database**: Cloud Firestore
- **Image Storage**: Firebase Storage
- **HTTP Client**: Axios 1.13.2
- **Utilities**: UUID 13.0.0

## 📋 Prerequisites

Before you begin, ensure you have the following installed on your system:

- **Node.js**: Version 18.x or higher ([Download](https://nodejs.org/))
- **npm**: Version 9.x or higher (comes with Node.js)
- **Firebase Project**: A Firebase project with Authentication, Firestore, and Storage enabled
- **Backend API**: The backend API server should be running (see backend README)

## 🛠️ Installation

### Step 1: Clone the Repository

```bash
git clone <repository-url>
cd bxy/frontend
```

### Step 2: Install Dependencies

```bash
npm install
```

Or if you prefer using other package managers:

```bash
# Using yarn
yarn install

# Using pnpm
pnpm install

# Using bun
bun install
```

### Step 3: Environment Variables Setup

Create a `.env.local` file in the `frontend` directory with the following variables:

```env
# Firebase Configuration
NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com  # Required for Firebase Storage
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id

# Backend API URL
# You can use either BACKEND_URL or NEXT_PUBLIC_API_URL
# If multiple URLs are provided (comma-separated), the first one will be used
BACKEND_URL=http://localhost:8000
# OR
NEXT_PUBLIC_API_URL=http://localhost:8000

# Note: ALLOWED_ORIGINS is NOT needed in frontend .env
# CORS is handled by the backend, not the frontend
# Only set ALLOWED_ORIGINS in the backend .env file
```

#### How to Get Firebase Configuration:

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project (or create a new one)
3. Click on the gear icon ⚙️ next to "Project Overview"
4. Select "Project settings"
5. Scroll down to "Your apps" section
6. Click on the web icon `</>` to add a web app
7. Copy the configuration values from the `firebaseConfig` object

#### Enable Firebase Storage:

1. In Firebase Console, go to **Storage** in the left sidebar
2. Click **"Get started"** if Storage is not enabled
3. Choose your storage location (same region as Firestore recommended)
4. Configure security rules (see example below)
5. Make sure `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` is set in your `.env.local`

**Example Storage Security Rules:**
```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /user_uploads/{userId}/{allPaths=**} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

## 🏃 Running the Application

### Development Mode

Start the development server:

```bash
npm run dev
```

The application will be available at [http://localhost:3000](http://localhost:3000)

The page will automatically reload when you make changes to the code.

### Production Build

Build the application for production:

```bash
npm run build
```

Start the production server:

```bash
npm start
```

The production application will be available at [http://localhost:3000](http://localhost:3000)

### Linting

Run ESLint to check for code quality issues:

```bash
npm run lint
```

## 📁 Project Structure

```
frontend/
├── app/                    # Next.js App Router pages
│   ├── admin/             # Admin dashboard page
│   ├── dashboard/         # User dashboard page
│   ├── edit/[id]/         # Product edit page
│   ├── login/             # Login page
│   ├── signup/            # Sign up page
│   ├── upload/            # Product upload page
│   ├── layout.js          # Root layout component
│   └── page.js            # Home page
├── components/            # Reusable React components
│   ├── ClientOnly.js      # Client-side only wrapper
│   ├── ConfirmDialog.js   # Confirmation dialog component
│   ├── InputDialog.js     # Input dialog component
│   ├── Notification.js    # Notification component
│   ├── Pagination.js      # Pagination component
│   └── ProductDetailModal.js  # Product detail modal
├── lib/                   # Utility libraries and helpers
│   ├── firebaseClient.js  # Firebase initialization
│   ├── useNotification.js # Notification hook
│   └── validation.js     # Form validation utilities
├── pages/                 # Next.js Pages Router (API routes)
│   └── api/               # API routes
│       ├── admin/         # Admin API endpoints
│       ├── auth/          # Authentication endpoints
│       ├── (removed) cloudinary/    # No longer used - using Firebase Storage instead
│       └── product/       # Product management endpoints
├── public/                # Static assets
├── styles/                # Global styles
│   └── globals.css        # Global CSS with Tailwind
├── .gitignore            # Git ignore rules
├── eslint.config.mjs     # ESLint configuration
├── jsconfig.json         # JavaScript/TypeScript configuration
├── next.config.mjs       # Next.js configuration
├── package.json          # Dependencies and scripts
└── postcss.config.mjs    # PostCSS configuration
```

## 🔑 Key Features

### Authentication
- User registration and login
- Firebase Authentication integration
- Protected routes
- Session management

### Product Management
- Upload products with images
- View product details
- Edit existing products
- Soft delete products
- Product listing with pagination

### Admin Features
- Admin dashboard
- Product approval/rejection
- Admin authentication

### Image Upload
- Firebase Storage integration for image storage
- Direct upload from client with progress tracking
- Secure authentication-based uploads
- Automatic URL generation

## 🔌 API Integration

The frontend communicates with the backend API. Make sure the backend server is running before using the application.

### Backend URL Configuration

The frontend uses a centralized API configuration utility (`lib/apiConfig.js`) to manage backend URLs. You can configure the backend URL using either:

- `BACKEND_URL` (preferred for server-side API routes)
- `NEXT_PUBLIC_API_URL` (alternative option)

**Default backend URL**: `http://localhost:8000`

**Configuration options:**
```env
# Single backend URL
BACKEND_URL=http://localhost:8000

# Multiple backend URLs (comma-separated) - first one will be used
BACKEND_URL=http://localhost:8000,http://localhost:8001,https://api.yourdomain.com
```

If multiple URLs are provided, the first one will be used. This allows for easy fallback configuration in the future.

## 🎨 Styling

This project uses **Tailwind CSS 4** for styling. You can customize the design by:

1. Modifying `styles/globals.css` for global styles
2. Using Tailwind utility classes in components
3. Configuring Tailwind in `postcss.config.mjs`

## 🐛 Troubleshooting

### Port Already in Use

If port 3000 is already in use, Next.js will automatically try the next available port. You can also specify a custom port:

```bash
PORT=3001 npm run dev
```

### Firebase Connection Issues

- Verify all Firebase environment variables are set correctly
- Check that Firebase Authentication and Firestore are enabled in Firebase Console
- Ensure your Firebase project has the correct security rules

### Build Errors

- Clear the `.next` directory and rebuild:
  ```bash
  rm -rf .next
  npm run build
  ```

- Clear node_modules and reinstall:
  ```bash
  rm -rf node_modules package-lock.json
  npm install
  ```

### CORS Issues

If you encounter CORS errors when connecting to the backend:
- Ensure the backend CORS settings allow your frontend origin (see backend README for configuring `ALLOWED_ORIGINS`)
- Check that `BACKEND_URL` or `NEXT_PUBLIC_API_URL` is correct
- Verify the backend server is running and accessible
- For multiple origins, ensure your frontend origin is included in the backend's `ALLOWED_ORIGINS` (comma-separated)

## 📦 Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Import your repository in [Vercel](https://vercel.com)
3. Add environment variables in Vercel dashboard
4. Deploy!

**Important: Backend URL Configuration for Vercel Deployment**

When deploying to Vercel, your frontend will get a URL like: `https://your-app.vercel.app`

In your Vercel environment variables, set `BACKEND_URL` to point to your Render backend:

```env
# Example: Backend on Render
BACKEND_URL=https://your-backend-app.onrender.com

# Example: If you have a custom domain for Render backend
BACKEND_URL=https://api.yourdomain.com
```

**Environment Variables for Vercel:**

```env
# Firebase Configuration (all required)
NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id

# Backend API URL (point to your Render backend)
BACKEND_URL=https://your-backend-app.onrender.com

# Server API Key (for server-side API routes)
SERVER_API_KEY=your_server_api_key

# Note: ALLOWED_ORIGINS is NOT needed here
# CORS is configured in the backend, not the frontend
```

**Note**: 
- Replace `your-backend-app.onrender.com` with your actual Render backend URL
- The `BACKEND_URL` is used by Next.js API routes to communicate with your backend
- Make sure your Render backend's `ALLOWED_ORIGINS` includes your Vercel frontend URL

### Other Platforms

The application can be deployed to any platform that supports Node.js:
- Netlify
- AWS Amplify
- Railway
- Render

Make sure to set all environment variables in your deployment platform's settings.

## 📚 Additional Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [React Documentation](https://react.dev/)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [Firebase Documentation](https://firebase.google.com/docs)
- [Axios Documentation](https://axios-http.com/docs/intro)

## 🤝 Contributing

1. Create a feature branch
2. Make your changes
3. Test thoroughly
4. Submit a pull request

## 📝 License

[Add your license information here]

## 🆘 Support

For issues and questions:
- Check the troubleshooting section above
- Review the backend README for API documentation
- Open an issue in the repository
