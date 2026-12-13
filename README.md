# Web-Translator

A tiny userscript that translates text you select on any web page, using an AI model of your choice. Select some text, hover over the little icon, and the translation pops up right there. You can then type a reply in your own language and have it translated back into the original language.

<img width="407" height="304" alt="Screenshot 2026-12-12 at 12 47 29" src="https://github.com/user-attachments/assets/fb7f89ac-f32f-4576-9c5a-de5433248131" />

## Features

- **Translate a selection** into Chinese, Japanese, or English.
- **Reply in the original language.** The popup detects which language the selected text is written in. Type a reply underneath in your own language, and it is translated into that language, ready to copy. Handy for comments, chats, and emails in a language you can read with help but not write.
- Works with **ChatGPT, Gemini, Claude, and DeepSeek** out of the box. Each comes with a sensible default model, so all you need is an API key.
- Each provider keeps its **own API key and model**, so you can switch between them freely.
- Interface in **English, Chinese, or Japanese**. It follows your browser's language until you pick one in settings.

## Installation (2 steps)

You first need the [Tampermonkey](https://www.tampermonkey.net/) browser extension, which runs userscripts like this one. It's free and works on Chrome, Edge, Firefox, Safari, and others.

1. **Install Tampermonkey** from your browser's extension store (or from [tampermonkey.net](https://www.tampermonkey.net/)).
2. **Install this script:** open [`web-translator-script.js`](web-translator-script.js), select and copy everything, then in the Tampermonkey dashboard click **+ (Create a new script)**, paste it in, and press **Ctrl/Cmd + S** to save.

The script is now active on every page.

## Setup (2 steps)

1. Click the **Tampermonkey icon** in your toolbar → **Open Translator Settings**.
2. Under **Select AI**, choose a provider, paste its **API Key**, and click **Save Settings**.

<img width="523" height="553" alt="Screenshot 2026-12-12 at 14 47 00" src="https://github.com/user-attachments/assets/a10766f2-9045-4bd5-8c4b-a63dbe627b83" />

That's it. You don't need to pick a model: each provider uses a good default unless you choose another one under **Advanced settings**.

> The first time the script contacts a provider, Tampermonkey asks you to confirm the connection. This is normal: it lets you see exactly where the script sends your data.

### Where do I get an API key?

From the provider's own website:

| Provider           | Get your key at       |
| ------------------ | --------------------- |
| ChatGPT (OpenAI)   | platform.openai.com   |
| Gemini (Google)    | aistudio.google.com   |
| Claude (Anthropic) | console.anthropic.com |
| DeepSeek           | platform.deepseek.com |

Most providers charge per use, but short translations usually cost very little.

## Usage

### Translate

1. **Select** some text on any page.
2. A small translation icon appears next to it. **Hover** over it.
3. The translation pops up. Click **Copy** to copy it, or click anywhere outside the popup to close it.

### Reply

Under the translation there is a reply box.

1. **Type** your reply in any language you like.
2. Check the **Translate to** dropdown. It is already set to the language of the text you selected; pick another one if it's wrong.
3. Press **Enter** or click **Translate**. Use **Shift + Enter** for a new line.
4. The result appears below. Click its **Copy** button and paste it wherever you need it.

For example: select a Korean comment and read it in Chinese, then type your answer in Chinese and get it back in Korean.

<img width="144" height="326" alt="Screenshot 2026-12-12 at 12 48 18" src="https://github.com/user-attachments/assets/2f7e0c70-867c-4229-a864-07c86b041722" />

> **How the language is detected:** the AI reports the source language along with the translation. If it doesn't, the script guesses from the writing system (Korean, Japanese, Chinese, Cyrillic, Thai, Arabic). It can't tell Latin-script languages apart this way, so it falls back to English; just choose the right language from the dropdown.

## Settings

Open them from the **Tampermonkey icon** → **Open Translator Settings**.

| Setting         | What it does                                                                 |
| --------------- | ---------------------------------------------------------------------------- |
| 文/A            | Interface language: 中文, 日本語, or English. Defaults to your browser's language. |
| Select AI       | Which provider to use: ChatGPT, Gemini, Claude, or DeepSeek.                 |
| API Key         | Your key for the selected provider. Each provider keeps its own.             |
| Target Language | What selected text is translated into: Chinese, Japanese, or British English. |

Under **Advanced settings** (collapsed by default):

| Setting                   | What it does                                                         |
| ------------------------- | -------------------------------------------------------------------- |
| Model                     | Leave it empty to use the provider's default (shown in the box). See below to pick another model. |
| Icon Display Delay        | Seconds to wait after you select text before the icon appears.      |
| Translation Box Max Width | Maximum width of the popup, in pixels.                               |

### Choosing a different model

1. Open **Advanced settings**, enter your **API Key** above if you haven't yet, and click **Fetch list** next to **Model**.
2. The script asks the provider which models your key can use. Click the **Model** box and pick one from the suggestions, or type any model name yourself.
3. Click **Save Settings**.

<img width="543" height="664" alt="Screenshot 2026-12-12 at 14 47 18" src="https://github.com/user-attachments/assets/0eae5440-b020-4a70-84f9-f17bce05dfe1" />

**Fetch list** doubles as a quick check of your setup: if the key is wrong or the provider can't be reached, you'll see a plain-language message saying so.

Leaving the box empty is usually the best choice: when a provider retires a model, a future version of the script can simply update the default for you.

## Privacy

The text you select, and any reply you type into the popup, is sent directly to the AI provider you chose, using your own API key. Nothing passes through any third-party server. Your API keys are stored locally by Tampermonkey on your own machine.
