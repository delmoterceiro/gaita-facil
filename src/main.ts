import '@fontsource/outfit/600.css';
import '@fontsource/outfit/800.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import './styles.css';
import { startApp } from './ui/app';
import { requestPersistentStorage } from './storage';

startApp();
void requestPersistentStorage();
