import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {initAdexiumAds} from './ads/adexium';
import {initMiniAds} from './ads/miniads';
import './index.css';

// No-op outside a real Telegram Mini App session and on /admin routes.
initAdexiumAds();
initMiniAds();

createRoot(document.getElementById('root')!).render(<App />);
