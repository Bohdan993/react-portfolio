import api from '../Assets/api.png';
import css from '../Assets/css.png';
import javascript from '../Assets/javascript.png';
import react from '../Assets/react.png';
import redux from '../Assets/redux.png';

import circle from '../Assets/circle.svg';
import btLogo from '../Assets/bt-logo.svg';

// Hero portrait (the LCP image) lives in public/ rather than being imported,
// so it keeps a stable, unhashed URL that index.html can preload.
const profile = '/images/profile.webp';

const images = {
  api,
  css,
  javascript,
  react,
  redux,
  profile,
  circle,
  btLogo,
};

export default images;