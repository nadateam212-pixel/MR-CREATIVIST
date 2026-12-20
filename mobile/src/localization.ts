import { useEffect } from "react";
import * as SecureStore from "./storage";
import { getLocales } from "expo-localization";
import { create } from "zustand";

const dictionary = {
  en: { home: "Home", learn: "Learn", market: "Market", work: "Work", profile: "Profile", language: "Language", appearance: "Appearance", explore: "Explore MR Creativist", signIn: "Sign in", createAccount: "Create account", welcome: "Make creativity your work.", welcomeDescription: "Discover creative talent, find opportunities and build your skills with MR Creativist.", settings: "Help & settings" },
  fr: { home: "Accueil", learn: "Apprendre", market: "Marché", work: "Travail", profile: "Profil", language: "Langue", appearance: "Apparence", explore: "Explorer MR Creativist", signIn: "Se connecter", createAccount: "Créer un compte", welcome: "Faites de la créativité votre métier.", welcomeDescription: "Découvrez les talents créatifs, trouvez des opportunités et développez vos compétences avec MR Creativist.", settings: "Aide et paramètres" },
  rw: { home: "Ahabanza", learn: "Kwiga", market: "Isoko", work: "Akazi", profile: "Umwirondoro", language: "Ururimi", appearance: "Imigaragarire", explore: "Menya MR Creativist", signIn: "Injira", createAccount: "Fungura konti", welcome: "Gira guhanga umwuga wawe.", welcomeDescription: "Menya abahanga, shaka amahirwe kandi wongere ubumenyi bwawe ukoresheje MR Creativist.", settings: "Ubufasha n'igenamiterere" }
} as const;

export type Locale = keyof typeof dictionary;
const localeKey = "mrcreativist.locale";
const deviceLanguage = getLocales()[0]?.languageCode;
const initialLocale: Locale = deviceLanguage === "rw" || deviceLanguage === "fr" ? deviceLanguage : "en";

export const useLocale = create<{ locale: Locale; setLocale: (locale: Locale) => void }>((set) => ({
  locale: initialLocale,
  setLocale: (locale) => {
    set({ locale });
    void SecureStore.setItemAsync(localeKey, locale).catch(() => undefined);
  }
}));
export function useRestoreLocale() {
  useEffect(() => {
    void SecureStore.getItemAsync(localeKey).then((value) => {
      if (value === "en" || value === "fr" || value === "rw") useLocale.setState({ locale: value });
    }).catch(() => undefined);
  }, []);
}
export function useCopy() {
  return dictionary[useLocale((state) => state.locale)];
}
export const localeLabels = { en: "English", fr: "Français", rw: "Kinyarwanda" } as const;
