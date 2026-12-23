import { createRoot } from 'react-dom/client';
import App from './App';
import { enableMouseDrag, keepPageScale } from './lib/gestures';
import { initTelegram } from './lib/telegram';
import './styles/base.css';
import './styles/houses.css';
import './styles/item.css';

initTelegram();
keepPageScale();
enableMouseDrag();
createRoot(document.getElementById('root')!).render(<App />);
