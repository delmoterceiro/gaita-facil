import '@fontsource/outfit/latin-600.css';
import '@fontsource/outfit/latin-800.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import './styles.css';
import { startApp } from './ui/app';
import { requestPersistentStorage } from './storage';

startApp();
void requestPersistentStorage();
