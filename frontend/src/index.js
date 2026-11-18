import React from "react";
import ReactDOM from 'react-dom';
import { App } from './Components/App';

import './i18nextInit';

import '@fontsource-variable/dm-sans';

import './index.css';


ReactDOM.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
  document.getElementById('root')
);
