import { createRoot } from 'react-dom/client';
import { App } from '../../ui/App';
import '../../ui/styles.css';
import '../../ui/popup.css';
createRoot(document.getElementById('root')!).render(<App compact />);
