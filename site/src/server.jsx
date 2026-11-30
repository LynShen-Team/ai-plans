import { renderToString } from 'react-dom/server';
import App from './App.jsx';

export function render({ lang, data, base }) {
  return renderToString(<App lang={lang} base={base} data={data} />);
}
