import './styles/main.css';
import { AppController } from './ui/appController';

const root = document.getElementById('app');
if (!root) {
  throw new Error('Root element #app not found');
}

const controller = new AppController(root);
controller.mount();
