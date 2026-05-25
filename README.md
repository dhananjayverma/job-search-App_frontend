# Job Application Platform

A modern web application for job listings, applications, and recruitment management. Built with React, TypeScript, and Supabase.

## Features

- **User Authentication**: Secure login and signup with Supabase
- **Job Listings**: Browse and search available job postings
- **Job Applications**: Submit applications to job listings
- **Job Posting**: Create and manage job postings (recruiters)
- **User Dashboard**: Personalized dashboard for job seekers
- **Admin Dashboard**: Administrative controls and oversight
- **Recruiter Dashboard**: Dashboard for managing job postings and applications
- **Messaging**: Direct communication between users
- **Notifications**: Real-time notifications for important updates
- **User Profiles**: Customizable user profiles
- **AI Assistant**: AI-powered assistance (Supabase Edge Functions)

## Tech Stack

- **Frontend**: 
  - React 18
  - TypeScript
  - Vite
  - Tailwind CSS
  - PostCSS
  
- **Backend**: 
  - Supabase (PostgreSQL)
  - Supabase Edge Functions

- **Development Tools**:
  - ESLint
  - Vite

## Installation

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn

### Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd project
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Variables**
   Create a `.env.local` file in the root directory with your Supabase credentials:
   ```
   VITE_SUPABASE_URL=your_supabase_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

4. **Database Setup**
   The project includes Supabase migrations. Apply them to your Supabase project:
   ```bash
   supabase migration up
   ```

## Running the Project

### Development Mode
```bash
npm run dev
```
The application will be available at `http://localhost:5173`

### Build for Production
```bash
npm run build
```

### Preview Production Build
```bash
npm run preview
```

### Linting
```bash
npm run lint
```

## Project Structure

```
src/
├── components/        # Reusable React components
├── context/           # React Context for state management
├── lib/              # Utility functions and library setup
├── pages/            # Page components
└── App.tsx          # Main App component

supabase/
├── functions/        # Supabase Edge Functions
└── migrations/       # Database migrations
```

## Key Pages

- **LoginPage**: User authentication
- **SignupPage**: New user registration
- **DashboardPage**: Main user dashboard
- **JobsPage**: Browse job listings
- **JobDetailPage**: View job details and apply
- **PostJobPage**: Create new job posting
- **ProfilePage**: Manage user profile
- **AdminDashboardPage**: Administrative controls
- **RecruiterDashboardPage**: Recruiter management interface
- **ApplicationsPage**: View job applications
- **MessagesPage**: User messaging
- **NotificationsPage**: View notifications

## Contributing

1. Create a feature branch (`git checkout -b feature/AmazingFeature`)
2. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
3. Push to the branch (`git push origin feature/AmazingFeature`)
4. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support, please open an issue on the repository or contact the development team.
