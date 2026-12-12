import './globals.css';
import PwaRegistrar from './PwaRegistrar';

export const metadata = {
  title: 'SoilSense AI Dashboard',
  description: 'AI-Powered Soil Health Recommendation System',
  manifest: '/manifest.json',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="antialiased font-sans min-h-screen">
        <PwaRegistrar />
        {children}
      </body>
    </html>
  );
}