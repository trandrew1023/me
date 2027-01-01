import secret from '../images/20181021_064059.jpg';
import cctv from '../images/cctv.png';
import clock from '../images/clock.png';
import clockout from '../images/clockout.JPG';
import drinkersApp from '../images/drinkers-choice.jpg';
import drinkersIcon from '../images/drinkers-choice.png';
import hen from '../images/hen.png';
import logic from '../images/main-page.png';
import pen from '../images/pen.png';
import poster from '../images/Poster-sdmay20-42.jpg';
import raspberryPi from '../images/raspberry-pi.png';
import cameraApp from '../images/Screenshot_20191211-135650_SecurityCam.jpg';
import selfie from '../images/selfie.png';
import shoppingList from '../images/shopping-list.png';

export default {
  '281++': { cover: logic, detail: logic, kind: 'screenshot' },
  aCOUPlefarms: { cover: hen, detail: hen },
  'ClockOut Extension': { cover: clock, detail: clockout },
  "Drinker's Choice": { cover: drinkersIcon, detail: drinkersApp },
  'Economic Home Security System': { cover: cctv, detail: poster },
  'Security Cam': { cover: selfie, detail: cameraApp },
  'S.E.C.R.E.T': { cover: raspberryPi, detail: secret },
  'Shopping List': { cover: shoppingList, detail: shoppingList },
  'EDI Translator': { cover: pen, detail: pen },
};
