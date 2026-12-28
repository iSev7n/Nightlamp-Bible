import { stores } from "./db.js";

// Add bundled translations here after registering their IndexedDB store.
export const TRANSLATIONS = [
  { id: "KJV", language: "English", lang: "en", label: "KJV (English)", xml: "./data/EnglishKJBible.xml", store: () => stores().KJV_VERSES },
  { id: "ESV", language: "English", lang: "en", label: "ESV (English)", xml: "./data/EnglishESVBible.xml", store: () => stores().ESV_VERSES },
  { id: "NIV", language: "English", lang: "en", label: "NIV (English)", xml: "./data/EnglishNIVBible.xml", store: () => stores().NIV_VERSES },
  { id: "AMP", language: "English", lang: "en", label: "AMP (English)", xml: "./data/EnglishAmplifiedBible.xml", store: () => stores().AMP_VERSES },
  { id: "AMPC", language: "English", lang: "en", label: "AMPC (English)", xml: "./data/EnglishAmplifiedClassicBible.xml", store: () => stores().AMPC_VERSES },
  { id: "NVI-ES", language: "Spanish", lang: "es", label: "NVI (Español)", xml: "./data/SpanishNVIBible.xml", store: () => stores().NVI_ES_VERSES },
  { id: "UBG", language: "Polish", lang: "pl", label: "UBG — Polish", xml: "./data/pl_ubg.xml", store: () => stores().UBG_VERSES },
  { id: "VDC", language: "Romanian", lang: "ro", label: "VDC — Romanian", xml: "./data/ro_vdc.xml", store: () => stores().VDC_VERSES },
  { id: "SFB15", language: "Swedish", lang: "sv", label: "SFB15 — Swedish", xml: "./data/sv_sfb15.xml", store: () => stores().SFB15_VERSES },
  { id: "IRVHIN", language: "Hindi", lang: "hi", label: "IRVHIN — Hindi", xml: "./data/hi_irvhin.xml", store: () => stores().IRVHIN_VERSES },
  { id: "VBG", language: "Bulgarian", lang: "bg", label: "VBG — Bulgarian", xml: "./data/bg_vbg.xml", store: () => stores().VBG_VERSES },
  { id: "BKR", language: "Czech", lang: "cs", label: "BKR — Czech", xml: "./data/cs_bkr.xml", store: () => stores().BKR_VERSES },
  { id: "SCH1951", language: "German", lang: "de", label: "SCH1951 — German", xml: "./data/de_sch1951.xml", store: () => stores().SCH1951_VERSES },
  { id: "ASV", language: "English", lang: "en", label: "ASV — English", xml: "./data/en_asv.xml", store: () => stores().ASV_VERSES },
  { id: "CSB", language: "English", lang: "en", label: "CSB — English", xml: "./data/en_csb.xml", store: () => stores().CSB_VERSES },
  { id: "ENGRV", language: "English", lang: "en", label: "ENGRV — English", xml: "./data/en_engrv.xml", store: () => stores().ENGRV_VERSES },
  { id: "GNT", language: "English", lang: "en", label: "GNT — English", xml: "./data/en_gnt.xml", store: () => stores().GNT_VERSES },
  { id: "KJVA", language: "English", lang: "en", label: "KJVA — English (66-book selection)", xml: "./data/en_kjva.xml", store: () => stores().KJVA_VERSES },
  { id: "NASB", language: "English", lang: "en", label: "NASB — English", xml: "./data/en_nasb.xml", store: () => stores().NASB_VERSES },
  { id: "NLT", language: "English", lang: "en", label: "NLT — English", xml: "./data/en_nlt.xml", store: () => stores().NLT_VERSES },
  { id: "WEB", language: "English", lang: "en", label: "WEB — English", xml: "./data/en_web.xml", store: () => stores().WEB_VERSES },
  { id: "APEE", language: "French", lang: "fr", label: "APEE — French", xml: "./data/fr_apee.xml", store: () => stores().APEE_VERSES },
  { id: "IRB20", language: "Italian", lang: "it", label: "IRB20 — Italian", xml: "./data/it_irb20.xml", store: () => stores().IRB20_VERSES },
  { id: "KRV", language: "Korean", lang: "ko", label: "KRV — Korean", xml: "./data/ko_krv.xml", store: () => stores().KRV_VERSES },
  { id: "VULG", language: "Latin", lang: "la", label: "VULG — Latin", xml: "./data/la_vulg.xml", store: () => stores().VULG_VERSES },
  { id: "NVI-PT", language: "Portuguese", lang: "pt", label: "NVI-PT — Portuguese", xml: "./data/pt_nvi.xml", store: () => stores().NVI_PT_VERSES },
  { id: "YTC", language: "Turkish", lang: "tr", label: "YTC — Turkish", xml: "./data/tr_ytc.xml", store: () => stores().YTC_VERSES },
  { id: "CNVS", language: "Chinese (Simplified)", lang: "zh-Hans", label: "CNVS — Chinese (Simplified)", xml: "./data/zh_cnvs.xml", store: () => stores().CNVS_VERSES }
];

export function translationStore(id) {
  const normalized = String(id || "").toUpperCase().replace(/_/g, "-");
  return TRANSLATIONS.find(t => t.id === normalized)?.store() || null;
}
