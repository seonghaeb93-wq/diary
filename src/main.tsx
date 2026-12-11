import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles.css';

// 저장 공간이 모자랄 때 브라우저가 일기를 지우지 않도록 부탁한다.
navigator.storage?.persist?.().catch(() => {});

createRoot(document.getElementById('root')!).render(<App />);
