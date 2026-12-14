import '@fontsource/outfit/latin-600.css';
import '@fontsource/outfit/latin-800.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import './styles.css';
import { startApp } from './ui/app';
import { showMoved, startMoved } from './ui/moved';
import { requestPersistentStorage } from './storage';

if (showMoved()) startMoved();
else startApp();
void requestPersistentStorage();
