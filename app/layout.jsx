import './globals.css';
import { ThemeProvider } from '../components/ThemeProvider';
import { TreasuryProvider } from '../components/TreasuryProvider';
import { AppShell } from '../components/AppShell';

export const metadata = {
  title: 'TornTreasury | Torn City Financial Operating System',
  description: 'Every Single Penny. Every Single Mug. Complete Financial Sovereignty in Torn City.',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

const themeInitScript = `
  (function() {
    try {
      var saved = localStorage.getItem('torntreasury-theme');
      var isLight = saved === 'light' || (!saved && window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches);
      var root = document.documentElement;
      if (isLight) {
        root.classList.remove('dark');
        root.style.colorScheme = 'light';
      } else {
        root.classList.add('dark');
        root.style.colorScheme = 'dark';
      }
    } catch (e) {}
  })();
`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen bg-[#f4f6fa] dark:bg-[#070a10] text-slate-900 dark:text-slate-100 antialiased selection:bg-emerald-500 selection:text-black transition-colors duration-200">
        <ThemeProvider>
          <TreasuryProvider>
            <AppShell>{children}</AppShell>
          </TreasuryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
