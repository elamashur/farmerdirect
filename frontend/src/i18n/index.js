import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import enTranslation from './en.json';
import msTranslation from './ms.json';

const resources = {
  en: {
    translation: enTranslation,
  },
  ms: {
    translation: msTranslation,
  },
};

// Default to English, check session storage or default browser language
const savedLanguage = sessionStorage.getItem('farmdirect_language') || 'ms';

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: savedLanguage,
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false, // react already safes from xss
    },
  });

export default i18n;
