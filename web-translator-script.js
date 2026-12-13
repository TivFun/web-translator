// ==UserScript==
// @name         Minimalist AI Translator (Tampermonkey Version)
// @namespace    https://tampermonkey.net/
// @version      1.2.0
// @description  A minimalist translator using AI APIs (ChatGPT, Gemini, Claude, DeepSeek) with per-provider API keys
// @author       You
// @match        *://*/*
// @exclude      https://chrome.google.com/webstore/*
// @exclude      https://addons.mozilla.org/*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_xmlhttpRequest
// @grant        GM_registerMenuCommand
// @grant        GM_unregisterMenuCommand
// @grant        GM_addStyle
// @run-at       document-end
// @connect      api.openai.com
// @connect      generativelanguage.googleapis.com
// @connect      api.anthropic.com
// @connect      api.deepseek.com
// ==/UserScript==

(function () {
  ("use strict");

  // Configuration and variables
  let selectionTimeout = null;
  let selectionIcon = null;
  let lastMousePosition = { x: 0, y: 0 };
  let delaySeconds = 0.5; // Default delay time in seconds
  let maxWidth = 400; // Default maximum width
  let targetLanguage = "chinese"; // Default target language
  let isTranslating = false;
  let translationBox = null;
  let selectionInProgress = false; // Add tracking variable for selection state
  let interfaceLanguage = "en"; // Set in loadConfiguration() (saved choice or browser language)

  // UI text translation table
  const uiTexts = {
    en: {
      translatingTo: "Translating to {lang}…",
      copyButton: "Copy",
      copied: "Copied",
      translationError: "Translation error:",
      requestFailed: "Translation request failed:",
      pleaseConfigureApi:
        "Please configure an API key and select an AI model in settings first.",
      settingsTitle: "Translator Settings",
      interfaceLanguageLabel: "文/A",
      aiSelectLabel: "Select AI",
      apiKeyLabel: "API Key",
      apiKeyPlaceholder: "Enter API Key",
      modelLabel: "Model",
      modelPlaceholder: "Model name, e.g. gpt-6-luna",
      modelDefaultPlaceholder: "Leave empty to use the default: ",
      advancedSettings: "Advanced settings",
      fetchModelsButton: "Fetch list",
      fetchingModels: "Fetching…",
      modelsFetched: "Found {n} models. Click the Model box to pick one.",
      noModelsFound: "No usable models found.",
      enterApiKeyFirst: "Enter an API key first.",
      errInvalidKey: "The API key is invalid or doesn't have permission.",
      errNotFound: "Not found (404). The provider may have changed its API.",
      errRateLimit: "Too many requests, or your quota has run out.",
      errNetwork:
        "Network error: couldn't reach the provider (or the connection wasn't allowed in Tampermonkey).",
      errCannotDerive: "Can't work out the model list address from this endpoint URL.",
      targetLanguageLabel: "Target Language",
      delaySecondsLabel: "Icon Display Delay (seconds)",
      maxWidthLabel: "Translation Box Max Width (pixels)",
      saveButton: "Save Settings",
      settingsSaved: "Settings saved",
      openSettings: "Open Translator Settings",
      // Reply: translate your own text back into the source language
      replyPlaceholder:
        "Type a reply… (Enter to translate, Shift+Enter for a new line)",
      replyTranslateTo: "Translate to",
      replyButton: "Translate",
      replyTranslating: "Translating…",
    },
    zh: {
      translatingTo: "正在翻译成{lang}…",
      copyButton: "复制",
      copied: "已复制",
      translationError: "翻译错误：",
      requestFailed: "翻译请求失败：",
      pleaseConfigureApi: "请先在设置中输入 API 密钥并选择 AI 模型。",
      settingsTitle: "翻译插件设置",
      interfaceLanguageLabel: "文/A",
      aiSelectLabel: "选择 AI",
      apiKeyLabel: "API 密钥",
      apiKeyPlaceholder: "输入API密钥",
      modelLabel: "模型",
      modelPlaceholder: "模型名，如 gpt-6-luna",
      modelDefaultPlaceholder: "留空则使用默认模型：",
      advancedSettings: "高级设置",
      fetchModelsButton: "获取列表",
      fetchingModels: "获取中…",
      modelsFetched: "已获取 {n} 个模型，点模型输入框即可选择。",
      noModelsFound: "没有找到可用的模型。",
      enterApiKeyFirst: "请先填写 API 密钥。",
      errInvalidKey: "API 密钥无效或没有权限。",
      errNotFound: "找不到接口（404），服务商可能调整了 API。",
      errRateLimit: "请求太频繁，或额度已用完。",
      errNetwork: "网络错误：连不上服务商（或未在 Tampermonkey 中允许该连接）。",
      errCannotDerive: "无法根据这个接口地址推出模型列表地址。",
      targetLanguageLabel: "翻译目标语言",
      delaySecondsLabel: "图标显示延迟 (秒)",
      maxWidthLabel: "翻译框最大宽度 (像素)",
      saveButton: "保存设置",
      settingsSaved: "设置已保存",
      openSettings: "打开翻译器设置",
      // 回复：把自己输入的内容翻译回原文语言
      replyPlaceholder: "输入回复内容…（Enter 翻译，Shift+Enter 换行）",
      replyTranslateTo: "翻译成",
      replyButton: "翻译",
      replyTranslating: "翻译中…",
    },
    ja: {
      translatingTo: "{lang}に翻訳中…",
      copyButton: "コピー",
      copied: "コピーしました",
      translationError: "翻訳エラー：",
      requestFailed: "翻訳リクエストに失敗しました：",
      pleaseConfigureApi: "先に設定で API キーを入力し、AI を選択してください。",
      settingsTitle: "翻訳ツールの設定",
      interfaceLanguageLabel: "文/A",
      aiSelectLabel: "AI を選択",
      apiKeyLabel: "API キー",
      apiKeyPlaceholder: "API キーを入力",
      modelLabel: "モデル",
      modelPlaceholder: "モデル名（例：gpt-6-luna）",
      modelDefaultPlaceholder: "空欄の場合はデフォルトを使用：",
      advancedSettings: "詳細設定",
      fetchModelsButton: "一覧を取得",
      fetchingModels: "取得中…",
      modelsFetched: "{n} 件のモデルを取得しました。モデル欄をクリックして選択できます。",
      noModelsFound: "利用できるモデルが見つかりませんでした。",
      enterApiKeyFirst: "先に API キーを入力してください。",
      errInvalidKey: "API キーが無効か、権限がありません。",
      errNotFound: "見つかりません（404）。プロバイダーの API が変更された可能性があります。",
      errRateLimit: "リクエストが多すぎるか、利用枠を使い切りました。",
      errNetwork:
        "ネットワークエラー：プロバイダーに接続できません（または Tampermonkey で接続が許可されていません）。",
      errCannotDerive: "このエンドポイント URL からモデル一覧のアドレスを特定できません。",
      targetLanguageLabel: "翻訳先の言語",
      delaySecondsLabel: "アイコン表示までの遅延（秒）",
      maxWidthLabel: "翻訳ボックスの最大幅（ピクセル）",
      saveButton: "設定を保存",
      settingsSaved: "設定を保存しました",
      openSettings: "翻訳ツールの設定を開く",
      // 返信：自分の文章を原文の言語に翻訳する
      replyPlaceholder: "返信を入力…（Enter で翻訳、Shift+Enter で改行）",
      replyTranslateTo: "翻訳先",
      replyButton: "翻訳",
      replyTranslating: "翻訳中…",
    },
  };

  // Interface languages: native name (for the language picker) and the locale
  // used to name other languages ("ko" -> "韩语" / "韓国語" / "Korean").
  // To add one: add a block to uiTexts and an entry here.
  const UI_LANGUAGES = {
    zh: { name: "中文", locale: "zh-CN" },
    ja: { name: "日本語", locale: "ja" },
    en: { name: "English", locale: "en" },
  };

  // First interface language that matches the browser's preferred languages
  function detectInterfaceLanguage() {
    const prefs =
      navigator.languages && navigator.languages.length
        ? navigator.languages
        : [navigator.language || ""];
    for (const tag of prefs) {
      const primary = String(tag).toLowerCase().split("-")[0];
      if (UI_LANGUAGES[primary] && uiTexts[primary]) return primary;
    }
    return "en";
  }

  // The saved interface language, or the browser's if none was saved yet
  function getInterfaceLanguage() {
    const saved = getStoredValue("interfaceLanguage", "");
    return UI_LANGUAGES[saved] && uiTexts[saved]
      ? saved
      : detectInterfaceLanguage();
  }

  // "Target Language" setting -> language code, used to show its name
  const TARGET_LANGUAGE_CODES = {
    chinese: "zh",
    japanese: "ja",
    "british-english": "en-GB",
  };

  // ─── Provider registry ────────────────────────────────────────────────────
  // Supported providers. Each entry is plain data:
  //   label        — name shown in the dropdown
  //   defaultModel — used when the user leaves the model field empty
  //   url          — API endpoint
  //   type:
  //     "openai-compat" — standard OpenAI chat/completions format (OpenAI,
  //                       DeepSeek and most other providers)
  //     "gemini"        — Google Generative Language API (model + key go in URL)
  //     "anthropic"     — Anthropic Messages API
  const BUILTIN_PROVIDERS = {
    openai: {
      label: "ChatGPT",
      defaultModel: "gpt-6-luna",
      type: "openai-compat",
      url: "https://api.openai.com/v1/chat/completions",
    },
    gemini: {
      label: "Gemini",
      defaultModel: "gemini-3.5-flash-lite",
      type: "gemini",
      url: "https://generativelanguage.googleapis.com/v1beta/models",
    },
    anthropic: {
      label: "Claude",
      defaultModel: "claude-haiku-5-5",
      type: "anthropic",
      url: "https://api.anthropic.com/v1/messages",
    },
    deepseek: {
      label: "DeepSeek",
      defaultModel: "deepseek-flash",
      type: "openai-compat",
      url: "https://api.deepseek.com/chat/completions",
    },
  };

  // Defaults used before v1.2. The settings form used to pre-fill these and
  // save them, pinning users to models that have since been retired.
  const OLD_DEFAULT_MODELS = {
    openai: "gpt-3.5-turbo",
    gemini: "gemini-2.0-flash",
    anthropic: "claude-3-haiku-20240307",
    deepseek: "deepseek-chat",
  };

  function getAllProviders() {
    return BUILTIN_PROVIDERS;
  }
  // Build the request URL for a provider (gemini needs model + key inlined).
  function buildProviderUrl(provider, model, apiKey) {
    if (provider.type === "gemini") {
      return `${provider.url}/${model}:generateContent?key=${apiKey}`;
    }
    return provider.url;
  }

  // ─── Model list ───────────────────────────────────────────────────────────
  // Where a provider lists its models, derived from its chat endpoint.
  function getModelsUrl(provider) {
    const url = provider.url || "";
    if (provider.type === "gemini") return url; // …/v1beta/models
    if (provider.type === "anthropic") {
      return /\/messages\/?$/.test(url)
        ? url.replace(/\/messages\/?$/, "/models")
        : null;
    }
    return /\/chat\/completions\/?$/.test(url)
      ? url.replace(/\/chat\/completions\/?$/, "/models")
      : null;
  }

  // OpenAI's list also contains audio, image, embedding… models; keep chat ones
  function isOpenAIChatModel(id) {
    return (
      /^(gpt-|o\d)/.test(id) &&
      !/(audio|realtime|tts|transcribe|image|embedding|search|moderation|whisper|dall-e|codex|instruct|live)/.test(
        id
      )
    );
  }

  // Turn an HTTP error into a message a non-developer can act on
  function friendlyHttpError(status, data) {
    const t = uiTexts[interfaceLanguage];
    const err = data && data.error;
    const msg = err ? (typeof err === "string" ? err : err.message) : "";
    if (status === 401 || status === 403) return t.errInvalidKey;
    // Gemini answers 400 (not 401) for a bad key
    if (status === 400 && /api key/i.test(msg || "")) return t.errInvalidKey;
    if (status === 404) return msg || t.errNotFound;
    if (status === 429) return t.errRateLimit;
    return `HTTP ${status}${msg ? ": " + msg : ""}`;
  }

  // Ask the provider which models this API key can use. Resolves to an array
  // of model ids, newest first where the API says.
  function fetchModelList(provider, apiKey) {
    return new Promise((resolve, reject) => {
      const t = uiTexts[interfaceLanguage];
      let url = getModelsUrl(provider);
      if (!url) {
        reject(new Error(t.errCannotDerive));
        return;
      }
      const headers = {};
      if (provider.type === "gemini") {
        url +=
          (url.includes("?") ? "&" : "?") +
          "pageSize=1000&key=" +
          encodeURIComponent(apiKey);
      } else if (provider.type === "anthropic") {
        url += "?limit=1000";
        headers["x-api-key"] = apiKey;
        headers["anthropic-version"] = "2023-06-01";
      } else {
        headers.Authorization = `Bearer ${apiKey}`;
      }

      GM_xmlhttpRequest({
        method: "GET",
        url,
        headers,
        timeout: 15000,
        onload(response) {
          let data = null;
          try {
            data = JSON.parse(response.responseText);
          } catch (e) {}
          if (response.status !== 200) {
            reject(new Error(friendlyHttpError(response.status, data)));
            return;
          }
          if (!data) {
            reject(new Error(`HTTP ${response.status}`));
            return;
          }
          let ids;
          if (provider.type === "gemini") {
            ids = (data.models || [])
              .filter((m) =>
                (m.supportedGenerationMethods || []).includes("generateContent")
              )
              .map((m) => String(m.name || "").replace(/^models\//, ""))
              .filter((id) => id && !/(tts|image|embedding|audio|live)/.test(id))
              .sort()
              .reverse();
          } else {
            const list = (data.data || []).slice();
            if (list.some((m) => typeof m.created === "number")) {
              list.sort((a, b) => (b.created || 0) - (a.created || 0));
            }
            ids = list.map((m) => m.id).filter(Boolean);
            if (/api\.openai\.com/.test(provider.url)) {
              ids = ids.filter(isOpenAIChatModel);
            }
          }
          resolve([...new Set(ids)]);
        },
        onerror() {
          reject(new Error(t.errNetwork));
        },
        ontimeout() {
          reject(new Error(t.errNetwork));
        },
      });
    });
  }
  // ──────────────────────────────────────────────────────────────────────────

  // Storage functions using GM API
  function getStoredValue(key, defaultValue = null) {
    return GM_getValue(key, defaultValue);
  }

  function setStoredValue(key, value) {
    GM_setValue(key, value);
  }

  // ─── Per-provider API key & model ─────────────────────────────────────────
  // Each provider keeps its own key/model under "apiKey_<id>" / "model_<id>",
  // so switching providers no longer wipes what you typed for the others.
  function getApiKeyFor(providerId) {
    return getStoredValue("apiKey_" + providerId, "");
  }
  function setApiKeyFor(providerId, value) {
    setStoredValue("apiKey_" + providerId, value);
  }
  function getModelFor(providerId) {
    return getStoredValue("model_" + providerId, "");
  }
  function setModelFor(providerId, value) {
    setStoredValue("model_" + providerId, value);
  }

  // One-time migration: older versions stored a single global apiKey/modelName.
  // Move them onto whatever provider was selected at the time.
  function migrateLegacyKeyIfNeeded() {
    if (getStoredValue("legacyKeyMigrated", false)) return;
    const legacyId = getStoredValue("selectedAI", "");
    const legacyKey = getStoredValue("apiKey", "");
    const legacyModel = getStoredValue("modelName", "");
    if (legacyId) {
      if (legacyKey && !getApiKeyFor(legacyId)) setApiKeyFor(legacyId, legacyKey);
      if (legacyModel && !getModelFor(legacyId))
        setModelFor(legacyId, legacyModel);
    }
    setStoredValue("legacyKeyMigrated", true);
  }

  // One-time migration for v1.2 (new default models).
  function migrateProvidersIfNeeded() {
    if (getStoredValue("providersMigratedV12", false)) return;

    // Models saved only because the form pre-filled the old default: clear
    // them so the current default applies (and future updates do too).
    Object.entries(OLD_DEFAULT_MODELS).forEach(([id, oldDefault]) => {
      if (getModelFor(id) === oldDefault) setModelFor(id, "");
    });

    setStoredValue("providersMigratedV12", true);
  }
  // ──────────────────────────────────────────────────────────────────────────

  // Load configuration from storage
  function loadConfiguration() {
    delaySeconds = getStoredValue("delaySeconds", 0.5);
    maxWidth = getStoredValue("maxWidth", 400);
    targetLanguage = getStoredValue("targetLanguage", "chinese");
    interfaceLanguage = getInterfaceLanguage();

    console.log("Configuration loaded:", {
      delaySeconds,
      maxWidth,
      targetLanguage,
      interfaceLanguage,
    });
  }

  // Get target language text description
  function getTargetLanguageDescription(langCode) {
    const languages = {
      chinese: "Chinese",
      japanese: "Japanese",
      "british-english": "English",
    };
    if (languages[langCode]) return languages[langCode];
    // ISO codes such as "ko" or "zh-Hant" (used by the reply feature)
    if (langCode) {
      try {
        const name = new Intl.DisplayNames(["en"], { type: "language" }).of(
          langCode
        );
        if (name) return name;
      } catch (e) {}
      return langCode;
    }
    return "Chinese";
  }

  // Get system prompt optimised for different languages
  function getSystemPrompt(languageCode, preserveFormat) {
    // Base prompt
    let basePrompt = "You are a precise translation assistant.";

    // Add format preservation instructions
    if (preserveFormat) {
      basePrompt +=
        "Please maintain the original format structure (headings, paragraphs, etc.), ensuring the translated text matches the original format exactly.";
    }

    // Add language-specific instructions
    switch (languageCode) {
      case "chinese":
        basePrompt +=
          "Please translate the text into fluent, natural Chinese, using modern Mandarin expressions and avoiding literal translations.";
        break;
      case "japanese":
        basePrompt +=
          "Please translate the text into standard Japanese, using appropriate honorifics and grammatical structures, ensuring it conforms to Japanese expression habits.";
        break;
      case "british-english":
        basePrompt +=
          "Please translate the text into British English, using British spelling conventions (such as 'colour' rather than 'color'), and British expressions.";
        break;
      default:
        basePrompt += `Please translate the text into natural, fluent ${getTargetLanguageDescription(
          languageCode
        )}. Output only the translation, without explanations.`;
    }

    return basePrompt;
  }

  // ─── Source-language detection & reply languages ──────────────────────────
  // When translating a selection we ask the model to put the source language
  // code on the first line, e.g. "[[ko]]". The reply box then translates the
  // user's own text back into that language.
  const SOURCE_LANG_INSTRUCTION =
    " Before the translation, output the language code of the ORIGINAL text on its own first line, in the exact form [[xx]] using an ISO 639-1 code (e.g. [[ko]], [[en]], [[ja]]; for Chinese use [[zh-Hans]] or [[zh-Hant]]). After that line, output only the translation.";

  // Languages offered in the reply dropdown (the detected one is added if missing)
  const REPLY_LANGUAGES = [
    "ko", "ja", "en", "zh-Hans", "zh-Hant", "fr", "de", "es",
    "pt", "it", "ru", "vi", "th", "id", "ar",
  ];

  function normalizeLangCode(code) {
    if (!code) return null;
    const lower = String(code).trim().replace(/_/g, "-").toLowerCase();
    if (["zh", "zh-cn", "zh-sg", "zh-hans"].includes(lower)) return "zh-Hans";
    if (["zh-tw", "zh-hk", "zh-mo", "zh-hant"].includes(lower)) return "zh-Hant";
    // Keep only the primary subtag for everything else ("en-US" -> "en")
    const primary = lower.split("-")[0];
    return /^[a-z]{2,3}$/.test(primary) ? primary : null;
  }

  // Strip the "[[xx]]" marker from a model reply. Returns { lang, text }.
  function extractSourceLang(raw) {
    const m = /^\s*\[\[\s*([A-Za-z]{2,3}(?:[-_][A-Za-z0-9]{2,8})*)\s*\]\]\s*/.exec(
      raw || ""
    );
    if (!m) return { lang: null, text: raw };
    return { lang: normalizeLangCode(m[1]), text: raw.slice(m[0].length) };
  }

  // Fallback when the model ignored the instruction: guess from the script.
  function detectLangByScript(text) {
    if (/[\uac00-\ud7af\u1100-\u11ff\u3130-\u318f]/.test(text)) return "ko";
    if (/[\u3040-\u30ff]/.test(text)) return "ja";
    if (/[\u4e00-\u9fff]/.test(text)) return "zh-Hans";
    if (/[\u0400-\u04ff]/.test(text)) return "ru";
    if (/[\u0e00-\u0e7f]/.test(text)) return "th";
    if (/[\u0600-\u06ff]/.test(text)) return "ar";
    return null; // Latin script etc. — can't tell reliably
  }

  // Language name in the interface language ("ko" -> "韩语" / "韓国語" / "Korean")
  function getLanguageDisplayName(code) {
    try {
      const locale = (UI_LANGUAGES[interfaceLanguage] || UI_LANGUAGES.en).locale;
      return (
        new Intl.DisplayNames([locale], { type: "language" }).of(code) || code
      );
    } catch (e) {
      return code;
    }
  }

  // True if translateText() resolved with one of its own error messages
  function isErrorResult(raw) {
    return Object.values(uiTexts).some(
      (t) =>
        raw === t.pleaseConfigureApi ||
        (typeof raw === "string" && raw.startsWith(t.translationError))
    );
  }
  // ──────────────────────────────────────────────────────────────────────────

  // Translate text function
  async function translateText(
    text,
    preserveFormat = false,
    structure = null,
    requestTargetLang = null,
    options = {}
  ) {
    console.log("Starting text translation:", text);
    console.log("Preserve format:", preserveFormat);
    console.log("Requested target language:", requestTargetLang);

    try {
      // Get selected provider, then its own stored API key & model
      const selectedAI = getStoredValue("selectedAI");
      const apiKey = getApiKeyFor(selectedAI);
      const storedTargetLanguage = getStoredValue("targetLanguage", "chinese");
      // Model name for this provider (user-configurable, may be empty)
      const modelName = getModelFor(selectedAI);
      const uiLang = getInterfaceLanguage();

      if (!apiKey) {
        return uiTexts[uiLang].pleaseConfigureApi;
      }

      if (!selectedAI) {
        return uiTexts[uiLang].pleaseConfigureApi;
      }

      // Prioritise target language from request, then stored setting, then default to Chinese
      const languageCode =
        requestTargetLang || storedTargetLanguage || "chinese";
      const languageName = getTargetLanguageDescription(languageCode);
      console.log("Target language:", languageName);
      const systemPrompt =
        getSystemPrompt(languageCode, preserveFormat) +
        (options.detectSource ? SOURCE_LANG_INSTRUCTION : "");

      let prompt = "";
      if (preserveFormat && structure) {
        // If format preservation needed, use special prompt instructions
        prompt = `Please translate the following text to ${languageName}, maintaining the original text format structure (such as paragraphs, headings, etc.). Please maintain the same language style whilst translating:\n\n${text}`;
      } else {
        // Normal translation prompt
        prompt = `Please translate the following text to ${languageName}:\n\n${text}`;
      }

      let translatedText = "";

      console.log("Using AI provider:", selectedAI);
      console.log("Prompt content:", prompt);

      const provider = getAllProviders()[selectedAI];
      if (!provider) {
        return uiTexts[uiLang].pleaseConfigureApi;
      }
      const effectiveModel = modelName || provider.defaultModel;

      return new Promise((resolve, reject) => {
        const requestDetails = {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          onload: function (response) {
            let data = null;
            try {
              data = JSON.parse(response.responseText);
            } catch (e) {}
            if (response.status !== 200 || !data) {
              reject(new Error(friendlyHttpError(response.status, data)));
              return;
            }

            try {
              if (provider.type === "gemini") {
                translatedText =
                  data.candidates[0].content.parts[0].text.trim();
              } else if (provider.type === "anthropic") {
                translatedText = (
                  data.content && data.content[0] && data.content[0].text
                    ? data.content[0].text
                    : ""
                ).trim();
              } else {
                // openai-compat: OpenAI, DeepSeek
                translatedText = data.choices[0].message.content.trim();
              }
              resolve(translatedText);
            } catch (error) {
              reject(error);
            }
          },
          onerror: function () {
            reject(new Error(uiTexts[interfaceLanguage].errNetwork));
          },
        };

        const providerType = provider ? provider.type : "openai-compat";
        if (providerType === "gemini") {
          requestDetails.url = buildProviderUrl(provider, effectiveModel, apiKey);
          requestDetails.data = JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text:
                      systemPrompt +
                      "\n" +
                      prompt,
                  },
                ],
              },
            ],
          });
        } else if (providerType === "anthropic") {
          requestDetails.url = buildProviderUrl(provider, effectiveModel, apiKey);
          requestDetails.headers["x-api-key"] = apiKey;
          requestDetails.headers["anthropic-version"] = "2023-06-01";
          requestDetails.data = JSON.stringify({
            model: effectiveModel,
            system: systemPrompt,
            messages: [{ role: "user", content: prompt }],
            max_tokens: 1024,
          });
        } else {
          // openai-compat — fall back to OpenAI URL if provider unknown
          requestDetails.url =
            (provider && provider.url) || BUILTIN_PROVIDERS.openai.url;
          requestDetails.headers.Authorization = `Bearer ${apiKey}`;
          requestDetails.data = JSON.stringify({
            model: effectiveModel,
            messages: [
              {
                role: "system",
                content: systemPrompt,
              },
              { role: "user", content: prompt },
            ],
          });
        }

        GM_xmlhttpRequest(requestDetails);
      });
    } catch (error) {
      console.error("Error during translation:", error);
      return `${uiTexts[getInterfaceLanguage()].translationError}${error.message}`;
    }
  }

  // Function to remove selection icon and translation box
  function removeUIElements() {
    // Remove icon
    if (selectionIcon) {
      selectionIcon.remove();
      selectionIcon = null;
    }

    // Remove translation box
    if (translationBox) {
      translationBox.remove();
      translationBox = null;
    }
  }

  // Monitor mouse movement
  document.addEventListener("mousemove", (event) => {
    lastMousePosition.x = event.clientX;
    lastMousePosition.y = event.clientY;
  });

  // Monitor mouse down - Start new selection
  document.addEventListener("mousedown", (e) => {
    // Ignore interactions inside translator UI
    if (
      (translationBox && translationBox.contains(e.target)) ||
      (selectionIcon && selectionIcon.contains(e.target))
    ) {
      return;
    }
    if (!isTranslating) {
      selectionInProgress = true;
      clearTimeout(selectionTimeout);
      removeUIElements();
    }
  });

  // Monitor text selection changes - ignore events inside UI
  document.addEventListener("selectionchange", () => {
    if (!isTranslating) {
      const sel = window.getSelection();
      const selectedText = sel.toString().trim();

      const anchor = sel.anchorNode;
      const focus = sel.focusNode;
      const inBox =
        translationBox &&
        ((anchor &&
          translationBox.contains(
            anchor.nodeType === 1 ? anchor : anchor.parentElement
          )) ||
          (focus &&
            translationBox.contains(
              focus.nodeType === 1 ? focus : focus.parentElement
            )) ||
          (document.activeElement &&
            translationBox.contains(document.activeElement)));
      const inIcon =
        selectionIcon &&
        document.activeElement &&
        selectionIcon.contains(document.activeElement);

      if (inBox || inIcon) return;

      if (selectedText.length === 0 && !selectionInProgress) {
        clearTimeout(selectionTimeout);
        removeUIElements();
      }
    }
  });

  // Only process selected text and display icon when mouse is released
  document.addEventListener("mouseup", () => {
    // Mark selection process as ended
    selectionInProgress = false;

    // If translating, don't process selection
    if (isTranslating) return;

    const selection = window.getSelection();

    // Ignore mouseups that belong to the translation box, e.g. selecting text
    // in the reply input and releasing the mouse outside the box
    if (translationBox) {
      const anchor = selection.anchorNode;
      const anchorEl =
        anchor && (anchor.nodeType === 1 ? anchor : anchor.parentElement);
      if (
        translationBox.contains(document.activeElement) ||
        (anchorEl && translationBox.contains(anchorEl))
      ) {
        return;
      }
    }
    const selectedText = selection.toString().trim();

    // Clear any existing timeout
    clearTimeout(selectionTimeout);

    if (selectedText.length > 0) {
      console.log("Text selection detected:", selectedText);

      // Set delayed icon display
      selectionTimeout = setTimeout(() => {
        // Ensure no existing UI elements
        removeUIElements();
        console.log("Displaying translation icon");
        showSelectionIcon();
      }, delaySeconds * 1000);
    } else {
      // No text selected, remove UI elements
      removeUIElements();
    }
  });

  // Display selection icon
  function showSelectionIcon() {
    try {
      // If icon already exists or translating, don't create new icon
      if (selectionIcon || isTranslating) return;

      // Create icon
      selectionIcon = document.createElement("div");
      selectionIcon.className = "ai-translator-icon";
      selectionIcon.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M5 8l6 6M9 6l7 7M4 14l4 4 4-4M10.5 8.5c1.5-1.5 3.5-1.5 5 0s1.5 3.5 0 5-3.5 1.5-5 0-1.5-3.5 0-5z"/>
                </svg>
            `;

      // Set style and position
      Object.assign(selectionIcon.style, {
        position: "fixed",
        top: lastMousePosition.y + 10 + "px",
        left: lastMousePosition.x + 10 + "px",
        width: "30px",
        height: "30px",
        borderRadius: "50%",
        backgroundColor: "#5a95f5",
        color: "white",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: "pointer",
        zIndex: "10000",
        boxShadow: "0 2px 5px rgba(0,0,0,0.2)",
        transition: "transform 0.2s, background-color 0.2s",
      });

      // Add hover effect and translation trigger
      selectionIcon.addEventListener("mouseenter", () => {
        if (!isTranslating) {
          selectionIcon.style.transform = "scale(1.1)";
          selectionIcon.style.backgroundColor = "#347af0";
          translateSelectedText();
        }
      });

      selectionIcon.addEventListener("mouseleave", () => {
        selectionIcon.style.transform = "scale(1)";
        selectionIcon.style.backgroundColor = "#5a95f5";
      });

      // Add to page
      document.body.appendChild(selectionIcon);

      // Add document click event, close UI when clicking outside area
      document.addEventListener("click", handleDocumentClick);
    } catch (error) {
      console.error("Error displaying translation icon:", error);
    }
  }

  // Handle document click event
  function handleDocumentClick(e) {
    // Check if clicked inside translation box
    if (translationBox && translationBox.contains(e.target)) {
      return; // If clicked in translation box, do nothing
    }

    // Check if clicked on icon
    if (selectionIcon && selectionIcon.contains(e.target)) {
      return; // If clicked on icon, do nothing
    }

    // If clicked elsewhere, remove UI elements
    if (selectionIcon || translationBox) {
      removeUIElements();
      document.removeEventListener("click", handleDocumentClick);
    }
  }

  // Translate selected text
  function translateSelectedText() {
    const selectedText = window.getSelection().toString().trim();
    if (!selectedText) return;

    isTranslating = true;

    // Show loading prompt, including the target language's name
    const displayLanguage = getLanguageDisplayName(
      TARGET_LANGUAGE_CODES[targetLanguage] || "zh"
    );
    const loadingText = uiTexts[interfaceLanguage].translatingTo.replace(
      "{lang}",
      displayLanguage
    );
    showTranslationBox(loadingText, true);

    // Translate text
    translateText(selectedText, true, null, targetLanguage, {
      detectSource: true,
    })
      .then((raw) => {
        if (isErrorResult(raw)) {
          showTranslationBox(raw, false);
          return;
        }
        const { lang, text } = extractSourceLang(raw);
        const sourceLang = lang || detectLangByScript(selectedText);
        console.log("Detected source language:", sourceLang);
        showTranslationBox(text, false, { reply: true, sourceLang });
      })
      .catch((error) => {
        console.error("Translation request error:", error);
        showTranslationBox(
          uiTexts[interfaceLanguage].requestFailed + " " + error.message,
          false
        );
      })
      .finally(() => {
        isTranslating = false;
      });
  }

  // Copy text and flash "Copied" on the button
  function copyToClipboard(textToCopy, button) {
    const textArea = document.createElement("textarea");
    textArea.value = textToCopy;
    textArea.style.position = "fixed";
    textArea.style.left = "-9999px";
    // Put it inside the box so focus moving to it doesn't close the box
    (translationBox || document.body).appendChild(textArea);
    textArea.select();

    try {
      if (document.execCommand("copy")) {
        button.innerText = uiTexts[interfaceLanguage].copied;
        button.classList.add("copied");
        setTimeout(() => {
          button.innerText = uiTexts[interfaceLanguage].copyButton;
          button.classList.remove("copied");
        }, 1500);
      }
    } catch (err) {
      console.error("Copy failed:", err);
    }

    textArea.remove();
  }

  // Move/limit the box so it stays on screen after its content grows
  function keepTranslationBoxInView() {
    if (!translationBox) return;
    const margin = 10;
    const vh = window.innerHeight;
    let rect = translationBox.getBoundingClientRect();
    if (rect.height > vh - margin * 2) {
      translationBox.style.maxHeight = vh - margin * 2 + "px";
      translationBox.style.overflowY = "auto";
      rect = translationBox.getBoundingClientRect();
    }
    if (rect.bottom > vh - margin) {
      translationBox.style.top =
        Math.max(margin, vh - margin - rect.height) + "px";
    }
  }

  // Reply section: type in your own language, translate into the source language
  function createReplySection(sourceLang) {
    const t = uiTexts[interfaceLanguage];

    const section = document.createElement("div");
    section.className = "ai-translator-reply";

    const input = document.createElement("textarea");
    input.className = "ai-translator-reply-input";
    input.rows = 2;
    input.placeholder = t.replyPlaceholder;

    const bar = document.createElement("div");
    bar.className = "ai-translator-reply-bar";

    const label = document.createElement("span");
    label.textContent = t.replyTranslateTo;

    const langSelect = document.createElement("select");
    langSelect.className = "ai-translator-reply-lang";
    const defaultLang = sourceLang || "en";
    const codes = REPLY_LANGUAGES.slice();
    if (!codes.includes(defaultLang)) codes.unshift(defaultLang);
    codes.forEach((code) => {
      const opt = document.createElement("option");
      opt.value = code;
      opt.textContent = getLanguageDisplayName(code);
      langSelect.appendChild(opt);
    });
    langSelect.value = defaultLang;

    const sendButton = document.createElement("button");
    sendButton.className = "ai-translator-reply-button";
    sendButton.textContent = t.replyButton;

    bar.append(label, langSelect, sendButton);

    const result = document.createElement("div");
    result.className = "ai-translator-reply-result";
    result.style.display = "none";
    const resultHeader = document.createElement("div");
    resultHeader.className = "translation-header";
    const resultCopy = document.createElement("button");
    resultCopy.className = "ai-translator-copy-button";
    resultCopy.textContent = t.copyButton;
    resultHeader.appendChild(resultCopy);
    const resultText = document.createElement("div");
    resultText.className = "translation-content ai-translator-reply-text";
    result.append(resultHeader, resultText);

    section.append(input, bar, result);

    // Keep the page's own keyboard shortcuts from firing while typing here
    ["keydown", "keyup", "keypress"].forEach((type) =>
      input.addEventListener(type, (e) => e.stopPropagation())
    );

    let busy = false;
    const submit = () => {
      const text = input.value.trim();
      if (!text || busy) return;
      busy = true;
      sendButton.disabled = true;
      sendButton.textContent = t.replyTranslating;

      translateText(text, true, null, langSelect.value)
        .then((translation) => {
          resultText.textContent = translation;
        })
        .catch((error) => {
          resultText.textContent = t.requestFailed + " " + error.message;
        })
        .finally(() => {
          busy = false;
          sendButton.disabled = false;
          sendButton.textContent = t.replyButton;
          result.style.display = "";
          keepTranslationBoxInView();
        });
    };

    input.addEventListener("keydown", (e) => {
      // Enter = translate, Shift+Enter = new line. Ignore the Enter that an
      // IME (Chinese/Japanese/Korean input method) uses to confirm a word.
      if (
        e.key === "Enter" &&
        !e.shiftKey &&
        !e.isComposing &&
        e.keyCode !== 229
      ) {
        e.preventDefault();
        submit();
      }
    });

    sendButton.addEventListener("click", (e) => {
      e.preventDefault();
      submit();
    });

    resultCopy.addEventListener("click", (e) => {
      e.preventDefault();
      copyToClipboard(resultText.innerText.trim(), resultCopy);
    });

    return section;
  }

  // Display translation box or loading prompt - macOS style version
  // options: { reply: boolean, sourceLang: string|null }
  function showTranslationBox(translation, isLoading = false, options = {}) {
    console.log("Creating translation box");

    // Remove existing translation box
    if (translationBox) {
      translationBox.remove();
    }

    // Create new translation box - macOS style
    translationBox = document.createElement("div");
    translationBox.id = "ai-translation-box";
    translationBox.classList.add("ai-translation-box", "macos-style");

    // Ensure translation box content is selectable
    translationBox.setAttribute("data-selectable", "true");

    // If loading prompt, add loading animation
    if (isLoading) {
      // macOS style loading interface
      translationBox.innerHTML = `
                <div class="translation-content loading-content">
                    <div class="loading-spinner"></div>
                    <div>${translation}</div>
                </div>
            `;
    } else {
      // Hide icon after translation is complete
      if (selectionIcon) {
        selectionIcon.style.display = "none";
      }

      // Create header bar
      const headerDiv = document.createElement("div");
      headerDiv.className = "translation-header";

      // Add copy button to header bar
      const copyButton = document.createElement("button");
      copyButton.innerHTML = uiTexts[interfaceLanguage].copyButton;
      copyButton.className = "ai-translator-copy-button";
      headerDiv.appendChild(copyButton);

      // Create content area
      const contentDiv = document.createElement("div");
      contentDiv.className = "translation-content";

      // Support HTML formatted output
      if (translation.includes("<p>") || translation.includes("<h")) {
        // If translation result already contains HTML tags, use directly
        contentDiv.innerHTML = translation;
      } else {
        // Otherwise convert line breaks to HTML paragraphs
        const formattedTranslation = translation
          .split("\n\n")
          .map((para) => para.trim())
          .filter((para) => para.length > 0)
          .map((para) => `<p>${para.replace(/\n/g, "<br>")}</p>`)
          .join("");

        contentDiv.innerHTML = formattedTranslation;
      }

      // Assemble translation box
      translationBox.appendChild(headerDiv);
      translationBox.appendChild(contentDiv);

      // Reply box: translate your own text back into the source language
      if (options.reply) {
        translationBox.appendChild(createReplySection(options.sourceLang));
      }

      // Copy button event handling
      copyButton.addEventListener("click", (e) => {
        e.stopPropagation();
        e.preventDefault();
        copyToClipboard(contentDiv.innerText.trim(), copyButton);
      });
    }

    // Get viewport and document dimensions
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    // Use user-set maximum width
    const estimatedWidth = Math.min(viewportWidth * 0.8, maxWidth);

    // Initial display position - right of mouse
    let x = lastMousePosition.x + 15;
    let y = lastMousePosition.y + 15;

    // Create a temporary, invisible box to calculate actual height
    translationBox.style.position = "fixed";
    translationBox.style.visibility = "hidden";
    translationBox.style.maxWidth = estimatedWidth + "px";
    translationBox.style.width = "360px"; // Fixed width, macOS style
    translationBox.style.maxHeight = "none"; // Temporarily unrestricted height to get full height
    document.body.appendChild(translationBox);

    // Get actual dimensions
    const actualHeight = translationBox.offsetHeight;
    const actualWidth = translationBox.offsetWidth;

    // Determine best display position based on content length
    // 1. Check right side space
    if (x + actualWidth > viewportWidth) {
      // Right side space insufficient, try displaying on left
      x = Math.max(10, lastMousePosition.x - actualWidth - 15);
    }

    // 2. Check space below
    const spaceBelow = viewportHeight - y;
    const spaceAbove = lastMousePosition.y - 10;

    if (actualHeight > spaceBelow) {
      // Space below insufficient
      if (
        spaceAbove > spaceBelow &&
        spaceAbove > Math.min(300, actualHeight / 2)
      ) {
        // Space above is larger, display above
        y = Math.max(10, lastMousePosition.y - actualHeight - 15);
      } else {
        // Space above and below not ideal, use fixed height and add scrollbar
        let maxHeightPercentage = 70; // Default maximum height is 70% of viewport

        // If mouse is in lower half of page, prioritise displaying above
        if (lastMousePosition.y > viewportHeight / 2) {
          // Display in upper half
          y = 20; // Small distance from top
          maxHeightPercentage = Math.min(
            80,
            ((lastMousePosition.y - 40) / viewportHeight) * 100
          );
        } else {
          // Display in lower half
          y = lastMousePosition.y + 15;
          maxHeightPercentage = Math.min(
            80,
            ((viewportHeight - y - 20) / viewportHeight) * 100
          );
        }

        // Set maximum height
        translationBox.style.maxHeight = maxHeightPercentage + "vh";
      }
    }

    // Remove temporary attributes
    translationBox.style.visibility = "";

    // Apply final style
    Object.assign(translationBox.style, {
      position: "fixed",
      left: x + "px",
      top: y + "px",
      zIndex: "10001",
      width: estimatedWidth + "px", // Use width based on user setting
    });

    console.log("Translation box added to page");

    // Ensure right-click menu is available
    translationBox.addEventListener("contextmenu", (e) => {
      e.stopPropagation();
    });

    // Prevent closing translation box when clicking inside
    translationBox.addEventListener("mousedown", (e) => {
      e.stopPropagation();
    });

    // Prevent triggering other events when selecting text
    translationBox.addEventListener("mouseup", (e) => {
      e.stopPropagation();
    });

    // Prevent click event bubbling
    translationBox.addEventListener("click", (e) => {
      e.stopPropagation();
    });

    // Add a simple click handler to document
    const handleOutsideClick = (e) => {
      // Only close when clicking outside translation box and selection icon
      if (
        translationBox &&
        !translationBox.contains(e.target) &&
        (!selectionIcon || !selectionIcon.contains(e.target))
      ) {
        // Remove UI elements
        removeUIElements();
        // Remove event listener
        document.removeEventListener("click", handleOutsideClick);
      }
    };

    // Add delay to prevent immediate triggering
    setTimeout(() => {
      document.addEventListener("click", handleOutsideClick);
    }, 100);
  }

  // Settings interface
  function createSettingsInterface() {
    // Create settings container
    const settingsContainer = document.createElement("div");
    settingsContainer.id = "ai-translator-settings";
    settingsContainer.innerHTML = `
            <div class="settings-overlay">
                <div class="settings-modal">
                    <div class="settings-header">
                        <h2 id="settings-title">${uiTexts[interfaceLanguage].settingsTitle}</h2>
                        <button class="close-settings" id="close-settings">×</button>
                    </div>
                    <div class="settings-content">
                        <div class="settings-group">
                            <label for="interface-language">${uiTexts[interfaceLanguage].interfaceLanguageLabel}</label>
                            <select id="interface-language">
                                ${Object.entries(UI_LANGUAGES)
                                  .map(([code, l]) => `<option value="${code}">${l.name}</option>`)
                                  .join("")}
                            </select>
                        </div>

                        <div class="settings-group">
                            <label for="ai-select">${uiTexts[interfaceLanguage].aiSelectLabel}</label>
                            <select id="ai-select">
                                ${Object.entries(getAllProviders())
                                  .map(([id, p]) => `<option value="${id}">${p.label}</option>`)
                                  .join("")}
                            </select>
                        </div>

                        <div class="settings-group">
                            <label for="api-key">${uiTexts[interfaceLanguage].apiKeyLabel}</label>
                            <input type="password" id="api-key" placeholder="${uiTexts[interfaceLanguage].apiKeyPlaceholder}" />
                        </div>

                        <div class="settings-group">
                            <label for="target-language">${uiTexts[interfaceLanguage].targetLanguageLabel}</label>
                            <select id="target-language">
                                ${Object.entries(TARGET_LANGUAGE_CODES)
                                  .map(([value, code]) => `<option value="${value}">${getLanguageDisplayName(code)}</option>`)
                                  .join("")}
                            </select>
                        </div>

                        <details class="advanced-settings">
                            <summary id="advanced-summary">${uiTexts[interfaceLanguage].advancedSettings}</summary>

                            <div class="settings-group">
                                <label for="model-name">${uiTexts[interfaceLanguage].modelLabel}</label>
                                <div class="model-row">
                                    <input type="text" id="model-name" list="ai-translator-model-options" autocomplete="off" />
                                    <button type="button" id="fetch-models-btn" class="fetch-models-button">${uiTexts[interfaceLanguage].fetchModelsButton}</button>
                                </div>
                                <datalist id="ai-translator-model-options"></datalist>
                                <div id="model-status" class="model-status"></div>
                            </div>

                            <div class="settings-group">
                                <label for="delay-seconds">${uiTexts[interfaceLanguage].delaySecondsLabel}</label>
                                <input type="number" id="delay-seconds" min="0.1" max="5" step="0.1" value="0.5" />
                            </div>

                            <div class="settings-group">
                                <label for="max-width">${uiTexts[interfaceLanguage].maxWidthLabel}</label>
                                <input type="number" id="max-width" min="200" max="1000" step="10" value="400" />
                            </div>
                        </details>

                        <button id="save-settings" class="save-button">${uiTexts[interfaceLanguage].saveButton}</button>
                        <div id="settings-status" class="settings-status"></div>
                    </div>
                </div>
            </div>
        `;

    document.body.appendChild(settingsContainer);

    // Load current settings
    document.getElementById("interface-language").value = interfaceLanguage;
    const storedAI = getStoredValue("selectedAI", "");
    document.getElementById("ai-select").value = getAllProviders()[storedAI]
      ? storedAI
      : Object.keys(getAllProviders())[0];

    // Status line under the model field ("success" | "error" | "")
    function setModelStatus(text, kind) {
      const el = document.getElementById("model-status");
      el.textContent = text;
      el.className = "model-status" + (kind ? " " + kind : "");
    }

    // The model field stays empty unless the user picked a model; the
    // placeholder shows which default will be used instead.
    function updateModelPlaceholder(providerId) {
      const p = getAllProviders()[providerId];
      const t = uiTexts[interfaceLanguage];
      document.getElementById("model-name").placeholder =
        p && p.defaultModel
          ? t.modelDefaultPlaceholder + p.defaultModel
          : t.modelPlaceholder;
    }

    // Fill the API key + model fields for a given provider.
    function loadProviderFields(providerId) {
      document.getElementById("api-key").value = getApiKeyFor(providerId);
      document.getElementById("model-name").value = getModelFor(providerId);
      updateModelPlaceholder(providerId);
      // Fetched model suggestions belong to one provider
      document.getElementById("ai-translator-model-options").innerHTML = "";
      setModelStatus("", "");
    }
    loadProviderFields(document.getElementById("ai-select").value);
    document.getElementById("target-language").value = getStoredValue(
      "targetLanguage",
      "chinese"
    );
    document.getElementById("delay-seconds").value = getStoredValue(
      "delaySeconds",
      0.5
    );
    document.getElementById("max-width").value = getStoredValue(
      "maxWidth",
      400
    );

    document.getElementById("ai-select").addEventListener("change", function () {
      loadProviderFields(this.value);
    });

    // "Fetch list": ask the provider for its models and offer them as
    // suggestions in the model field. Also a quick check that the key works.
    document
      .getElementById("fetch-models-btn")
      .addEventListener("click", function () {
        const t = uiTexts[interfaceLanguage];
        const providerId = document.getElementById("ai-select").value;
        const provider = getAllProviders()[providerId];
        const apiKey = document.getElementById("api-key").value.trim();
        if (!provider) return;
        if (!apiKey) {
          setModelStatus(t.enterApiKeyFirst, "error");
          return;
        }

        const btn = this;
        btn.disabled = true;
        btn.textContent = t.fetchingModels;
        setModelStatus("", "");

        // Ignore a late result if the user switched provider meanwhile
        const stillCurrent = () =>
          document.getElementById("ai-select").value === providerId;

        fetchModelList(provider, apiKey)
          .then((ids) => {
            if (!stillCurrent()) return;
            const datalist = document.getElementById(
              "ai-translator-model-options"
            );
            datalist.innerHTML = "";
            ids.forEach((id) => {
              const opt = document.createElement("option");
              opt.value = id;
              datalist.appendChild(opt);
            });
            if (ids.length) {
              setModelStatus(t.modelsFetched.replace("{n}", ids.length), "success");
            } else {
              setModelStatus(t.noModelsFound, "error");
            }
          })
          .catch((error) => {
            if (stillCurrent()) setModelStatus(error.message, "error");
          })
          .finally(() => {
            btn.disabled = false;
            btn.textContent = uiTexts[interfaceLanguage].fetchModelsButton;
          });
      });


    // Interface language change handler
    document
      .getElementById("interface-language")
      .addEventListener("change", function () {
        const selectedLang = this.value;
        interfaceLanguage = selectedLang;

        // Update all text elements
        document.getElementById("settings-title").textContent =
          uiTexts[selectedLang].settingsTitle;
        document.querySelector('label[for="interface-language"]').textContent =
          uiTexts[selectedLang].interfaceLanguageLabel;
        document.querySelector('label[for="ai-select"]').textContent =
          uiTexts[selectedLang].aiSelectLabel;
        document.querySelector('label[for="model-name"]').textContent =
          uiTexts[selectedLang].modelLabel;
        updateModelPlaceholder(document.getElementById("ai-select").value);
        document.getElementById("advanced-summary").textContent =
          uiTexts[selectedLang].advancedSettings;
        document.getElementById("fetch-models-btn").textContent =
          uiTexts[selectedLang].fetchModelsButton;
        document.querySelector('label[for="api-key"]').textContent =
          uiTexts[selectedLang].apiKeyLabel;
        document.getElementById("api-key").placeholder =
          uiTexts[selectedLang].apiKeyPlaceholder;
        document.querySelector('label[for="target-language"]').textContent =
          uiTexts[selectedLang].targetLanguageLabel;
        document.querySelector('label[for="delay-seconds"]').textContent =
          uiTexts[selectedLang].delaySecondsLabel;
        document.querySelector('label[for="max-width"]').textContent =
          uiTexts[selectedLang].maxWidthLabel;
        document.getElementById("save-settings").textContent =
          uiTexts[selectedLang].saveButton;

        // Target language names follow the interface language
        const targetSelect = document.getElementById("target-language");
        Array.from(targetSelect.options).forEach((opt) => {
          opt.textContent = getLanguageDisplayName(
            TARGET_LANGUAGE_CODES[opt.value]
          );
        });

        // Any status line still shows the old language
        setModelStatus("", "");
      });

    // Close without saving: undo a language switch that was only previewed
    function closeSettings() {
      settingsContainer.remove();
      interfaceLanguage = getInterfaceLanguage();
    }

    document
      .getElementById("close-settings")
      .addEventListener("click", closeSettings);

    // Save settings
    document
      .getElementById("save-settings")
      .addEventListener("click", function () {
        const selectedAI = document.getElementById("ai-select").value;

        // Global (non-provider-specific) settings
        const settings = {
          interfaceLanguage:
            document.getElementById("interface-language").value,
          selectedAI: selectedAI,
          targetLanguage: document.getElementById("target-language").value,
          delaySeconds: parseFloat(
            document.getElementById("delay-seconds").value
          ),
          maxWidth: parseInt(document.getElementById("max-width").value),
        };
        Object.keys(settings).forEach((key) => {
          setStoredValue(key, settings[key]);
        });

        // Key + model belong to the currently selected provider
        setApiKeyFor(selectedAI, document.getElementById("api-key").value.trim());
        // Typing the default by hand = no choice; store empty so future
        // default updates still apply
        const selectedProvider = getAllProviders()[selectedAI];
        let model = document.getElementById("model-name").value.trim();
        if (selectedProvider && model === selectedProvider.defaultModel) {
          model = "";
        }
        setModelFor(selectedAI, model);

        // Update local variables (and the menu label, if the language changed)
        loadConfiguration();
        registerSettingsMenu();

        // Show success message
        const statusDiv = document.getElementById("settings-status");
        statusDiv.textContent = uiTexts[interfaceLanguage].settingsSaved;
        statusDiv.className = "settings-status success";

        setTimeout(() => {
          statusDiv.textContent = "";
          statusDiv.className = "settings-status";
        }, 2000);
      });

    // Close on overlay click
    settingsContainer
      .querySelector(".settings-overlay")
      .addEventListener("click", function (e) {
        if (e.target === this) {
          closeSettings();
        }
      });
  }

  // Add CSS styles using GM_addStyle
  GM_addStyle(`
        /* Translator plugin styles */
        .ai-translator-icon {
            transition: transform 0.2s, background-color 0.2s;
            animation: fadeIn 0.3s;
            border-radius: 50%;
            background-color: #2196f3;
            color: white;
            width: 32px;
            height: 32px;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 2px 5px rgba(0, 0, 0, 0.15);
        }

        .ai-translator-icon:hover {
            transform: scale(1.1);
            background-color: #1e88e5;
        }

        @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
        }

        /* Translation popup box styles */
        .ai-translation-box {
            position: fixed;
            background-color: #ffffff;
            border: 1px solid #e0e0e0;
            padding: 16px 20px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
            z-index: 10000;
            max-width: 80%;
            border-radius: 8px;
            font-size: 14px;
            line-height: 1.6;
            color: #333333;
            font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", Arial, sans-serif;
        }

        .macos-style {
            border-radius: 10px;
            box-shadow: 0 5px 20px rgba(0,0,0,0.15);
            overflow: hidden;
            backdrop-filter: blur(10px);
            -webkit-backdrop-filter: blur(10px);
            border: 1px solid rgba(210, 210, 210, 0.5);
        }

        .translation-header {
            display: flex;
            justify-content: start;
            align-items: center;
        }

        .translation-content {
            padding: 15px;
            max-height: 60vh;
            overflow-y: auto;
            border-radius: 6px;
            border: 1px solid rgba(0, 0, 0, 0.1);
        }

        .loading-content {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            min-height: 80px;
        }

        .ai-translator-copy-button {
            background-color: #f1f1f1;
            border: 1px solid #d1d1d1;
            border-radius: 4px;
            padding: 3px 10px;
            font-size: 12px;
            color: #333;
            cursor: pointer;
            transition: all 0.2s;
            margin: 0;
            line-height: 1.5;
        }

        .ai-translator-copy-button:hover {
            background-color: #e1e1e1;
        }

        .ai-translator-copy-button.copied {
            background-color: #4CAF50;
            color: white;
            border-color: #43A047;
        }

        /* Content styles */
        .translation-content p {
            margin: 0 0 10px 0;
            line-height: 1.6;
            color: #333;
        }

        .translation-content p:last-child {
            margin-bottom: 0;
        }

        .translation-content h1, .translation-content h2, .translation-content h3 {
            margin: 15px 0 10px 0;
            font-weight: 600;
            color: #333;
        }

        /* Ensure content is selectable */
        .translation-content, .translation-content * {
            user-select: text !important;
            -webkit-user-select: text !important;
            -moz-user-select: text !important;
            -ms-user-select: text !important;
            cursor: text !important;
        }

        /* Loading animation */
        .loading-spinner {
            width: 22px;
            height: 22px;
            border: 2px solid rgba(0, 122, 255, 0.2);
            border-top: 2px solid #007aff;
            border-radius: 50%;
            margin: 0 auto 15px auto;
            animation: spin 1s linear infinite;
        }

        @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
        }

        /* Settings modal styles */
        .settings-overlay {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background-color: rgba(0, 0, 0, 0.5);
            z-index: 20000;
            display: flex;
            align-items: center;
            justify-content: center;
        }

        .settings-modal {
            background-color: white;
            border-radius: 10px;
            padding: 20px;
            max-width: 500px;
            width: 90%;
            max-height: 80vh;
            overflow-y: auto;
            font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", Arial, sans-serif;
        }

        .settings-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 20px;
            border-bottom: 1px solid #e0e0e0;
            padding-bottom: 10px;
        }

        .settings-header h2 {
            margin: 0;
            color: #333;
        }

        .close-settings {
            background: none;
            border: none;
            font-size: 24px;
            cursor: pointer;
            color: #666;
            padding: 0;
            width: 30px;
            height: 30px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 50%;
        }

        .close-settings:hover {
            background-color: #f0f0f0;
        }

        .settings-group {
            margin-bottom: 15px;
        }

        .settings-group label {
            display: block;
            margin-bottom: 5px;
            color: #555;
            font-weight: 500;
            font-size: 13px;
        }

        .settings-group input,
        .settings-group select {
            width: 100%;
            padding: 8px 10px;
            border: 1px solid #e0e0e0;
            border-radius: 6px;
            box-sizing: border-box;
            font-size: 14px;
            background-color: #ffffff;
            color: #333333;
        }

        .settings-group input:focus,
        .settings-group select:focus {
            outline: none;
            border-color: #2196f3;
            box-shadow: 0 0 0 2px rgba(33, 150, 243, 0.1);
        }

        .save-button {
            background-color: #2196f3;
            color: white;
            padding: 10px 20px;
            border: none;
            border-radius: 8px;
            cursor: pointer;
            width: 100%;
            font-size: 14px;
            font-weight: 500;
            margin-bottom: 10px;
        }

        .save-button:hover {
            background-color: #1e88e5;
        }

        .settings-status {
            text-align: center;
            padding: 10px;
            border-radius: 5px;
            font-size: 14px;
            opacity: 0;
            transition: opacity 0.3s;
        }

        .settings-status.success {
            background-color: #f1f8e9;
            color: #33691e;
            border: 1px solid #dcedc8;
            opacity: 1;
        }

        /* Advanced settings (collapsed by default) */
        .advanced-settings {
            margin-bottom: 15px;
            padding: 0 12px;
            border: 1px solid #e0e0e0;
            border-radius: 6px;
        }

        .advanced-settings > summary {
            padding: 10px 0;
            font-size: 13px;
            font-weight: 500;
            color: #555;
            cursor: pointer;
            user-select: none;
        }

        .model-row {
            display: flex;
            gap: 6px;
        }

        .settings-group .model-row input {
            flex: 1;
            width: auto;
            min-width: 0;
        }

        .fetch-models-button {
            flex: none;
            padding: 0 12px;
            border: 1px solid #d1d1d1;
            border-radius: 6px;
            background-color: #f5f5f5;
            color: #333;
            font-size: 13px;
            white-space: nowrap;
            cursor: pointer;
        }

        .fetch-models-button:hover {
            background-color: #e8e8e8;
        }

        .fetch-models-button:disabled {
            opacity: 0.6;
            cursor: default;
        }

        .model-status {
            margin-top: 5px;
            font-size: 12px;
            line-height: 1.4;
        }

        .model-status.success {
            color: #33691e;
        }

        .model-status.error {
            color: #c62828;
        }

        /* Reply section */
        .ai-translator-reply {
            margin-top: 10px;
            display: flex;
            flex-direction: column;
            gap: 6px;
        }

        .ai-translator-reply-input {
            width: 100%;
            box-sizing: border-box;
            min-height: 44px;
            margin: 0;
            padding: 6px 8px;
            border: 1px solid rgba(0, 0, 0, 0.15);
            border-radius: 6px;
            font: inherit;
            font-size: 13px;
            line-height: 1.5;
            color: #333;
            background: #fff;
            resize: vertical;
            outline: none;
        }

        .ai-translator-reply-input:focus {
            border-color: #5a95f5;
        }

        .ai-translator-reply-bar {
            display: flex;
            align-items: center;
            gap: 6px;
            font-size: 12px;
            color: #666;
        }

        .ai-translator-reply-lang {
            font-size: 12px;
            padding: 2px 4px;
            margin: 0;
            border: 1px solid #d1d1d1;
            border-radius: 4px;
            background: #fff;
            color: #333;
            max-width: 140px;
        }

        .ai-translator-reply-button {
            margin-left: auto;
            background-color: #5a95f5;
            color: #fff;
            border: none;
            border-radius: 4px;
            padding: 3px 12px;
            font-size: 12px;
            line-height: 1.5;
            cursor: pointer;
        }

        .ai-translator-reply-button:hover {
            background-color: #347af0;
        }

        .ai-translator-reply-button:disabled {
            opacity: 0.6;
            cursor: default;
        }

        .ai-translator-reply-result {
            display: flex;
            flex-direction: column;
            gap: 4px;
        }

        .ai-translator-reply-text {
            white-space: pre-wrap;
            max-height: 30vh;
        }
    `);

  // Tampermonkey menu entry, labelled in the interface language. Re-created
  // after saving settings so a language change shows up without a reload.
  let settingsMenuId = null;
  function registerSettingsMenu() {
    if (settingsMenuId !== null) {
      // Can't remove the old entry → keep it rather than add a duplicate
      if (typeof GM_unregisterMenuCommand !== "function") return;
      GM_unregisterMenuCommand(settingsMenuId);
    }
    settingsMenuId = GM_registerMenuCommand(
      uiTexts[interfaceLanguage].openSettings,
      createSettingsInterface
    );
  }

  // Initialise
  migrateLegacyKeyIfNeeded();
  migrateProvidersIfNeeded();
  loadConfiguration();
  registerSettingsMenu();

  // Add test function, usable in console
  window.testTranslationBox = function (text, isLoading) {
    showTranslationBox(text || "This is a test translation message", isLoading);
  };

  console.log("AI translation Tampermonkey script initialisation complete");
})();
