import { hydrateRoot } from 'react-dom/client';
import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-500.css';
import '@fontsource/ibm-plex-mono/latin-400.css';
import './styles.css';
import App from './App.jsx';

const root = document.getElementById('app');
const data = JSON.parse(document.getElementById('data').textContent);
hydrateRoot(root, <App lang={root.dataset.lang} base={root.dataset.base} data={data} />);
