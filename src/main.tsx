import { createRoot } from 'react-dom/client';
import App from './App';
import { initTelegram } from './lib/telegram';
import './styles/base.css';
import './styles/houses.css';
import './styles/item.css';

initTelegram();
createRoot(document.getElementById('root')!).render(<App />);
