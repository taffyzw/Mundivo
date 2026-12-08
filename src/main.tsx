import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {AppErrorBoundary} from './components/common/AppErrorBoundary';
import {initializeTheme} from './lib/theme';
import {installExternalLinkHandler} from './lib/externalLinks';
import './index.css';

initializeTheme();
installExternalLinkHandler();

const root = createRoot(document.getElementById('root')!);

const hasSupabaseConfig = Boolean(
  import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
);

const ConfigErrorScreen = ({ message }: { message: string }) => (
  <div className="min-h-screen grid place-items-center bg-[#F7F2E7] p-5">
    <div className="max-w-lg w-full rounded-3xl bg-white border border-stone-200 shadow-xl p-8 text-center space-y-3">
      <h1 className="text-xl font-black text-[#1B3C2B]">Mundivo configuration required</h1>
      <p className="text-sm text-stone-600">{message}</p>
    </div>
  </div>
);

if (!hasSupabaseConfig) {
  root.render(
    <StrictMode>
      <ConfigErrorScreen message="This deployment is missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY. Add both public Supabase variables in the build environment, then redeploy." />
    </StrictMode>,
  );
} else {
  void import('./App.tsx')
    .then(({ default: App }) => {
      root.render(
        <StrictMode>
          <AppErrorBoundary>
            <App />
          </AppErrorBoundary>
        </StrictMode>,
      );
    })
    .catch((error: unknown) => {
      console.error('Unable to start Mundivo:', error);
      root.render(
        <StrictMode>
          <ConfigErrorScreen message="The application could not start. Check the browser console and the deployment configuration." />
        </StrictMode>,
      );
    });
}
