<div align="center">

<h1><img src="src/client/static/icon.svg" width="34" alt=""> Wikeep</h1>

**टीम का विकी, जो एक छोटे से प्रोग्राम की तरह चलता है।**

साथ मिलकर लाइव लिखें, किसी भी भाषा में खोजें, और AI को बदलाव सुझाने दें जिन्हें आप मंज़ूर करते हैं।

[शुरू करें](#install) · [गाइड](docs/run.md) · [API](docs/api.md) · [प्लगिन](docs/plugins.md)

</div>

<p align="center">
  <a href="README.md">English</a> |
  <a href="README.de.md">Deutsch</a> |
  <a href="README.es.md">Español</a> |
  <a href="README.fr.md">Français</a> |
  <a href="README.hi.md">हिन्दी</a> |
  <a href="README.ja.md">日本語</a> |
  <a href="README.pt.md">Português</a> |
  <a href="README.zh.md">简体中文</a>
</p>

<div align="center">

[![Tests](https://github.com/uniqueopensource/wikeep/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/uniqueopensource/wikeep/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/@uniqueoss/wikeep?logo=npm&logoColor=white&label=npm&color=CB3837)](https://www.npmjs.com/package/@uniqueoss/wikeep)
[![PyPI version](https://img.shields.io/pypi/v/wikeep?logo=pypi&logoColor=white&label=PyPI&color=3775A9)](https://pypi.org/project/wikeep/)
[![Docker pulls](https://img.shields.io/docker/pulls/uniqueoss/wikeep?logo=docker&logoColor=white&label=docker%20pulls&color=2496ED)](https://hub.docker.com/r/uniqueoss/wikeep)
[![GitHub stars](https://img.shields.io/github/stars/uniqueopensource/wikeep?logo=github&label=stars&color=F5B301)](https://github.com/uniqueopensource/wikeep/stargazers)
[![MIT license](https://img.shields.io/badge/license-MIT-2EA44F)](LICENSE)

</div>

**npx (Node.js)**

```sh
npx @uniqueoss/wikeep
```

**Windows (PowerShell)**

```powershell
irm https://raw.githubusercontent.com/uniqueopensource/wikeep/main/install.ps1 | iex
```

**Windows (Command Prompt)**

```bat
powershell -ExecutionPolicy ByPass -c "irm https://raw.githubusercontent.com/uniqueopensource/wikeep/main/install.ps1 | iex"
```

**macOS और Linux (Terminal)**

```sh
curl -fsSL https://raw.githubusercontent.com/uniqueopensource/wikeep/main/install.sh | sh
```

यह उस कंप्यूटर पर भी चलती है जिसमें न Node.js है, न Python। Wikeep को जो चाहिए, सब साथ आता है। अपडेट करने के लिए इसे कभी भी दोबारा चलाएँ।

फिर इसे शुरू करें। अगर कमांड न मिले, तो पहले एक नई टर्मिनल विंडो खोलें।

```sh
wikeep
```

बस इतना ही सेटअप है। न कोई डेटाबेस इंस्टॉल करना है, न सर्च सर्वर, न कैश। सब कुछ एक ही फ़ोल्डर में रहता है, जिसे आप कॉपी कर सकते हैं।

![दो लोग एक पेज को साथ में बदल रहे हैं](docs/editing.png)

<a name="install"></a>
## डाउनलोड और इंस्टॉल

- **पैकेज:** [npm](https://www.npmjs.com/package/@uniqueoss/wikeep) · [PyPI](https://pypi.org/project/wikeep/) · [Docker Hub](https://hub.docker.com/r/uniqueoss/wikeep) · [GitHub Container Registry](https://github.com/uniqueopensource/wikeep/pkgs/container/wikeep)
- **सभी संस्करण:** [GitHub Releases](https://github.com/uniqueopensource/wikeep/releases)

### बिना इंस्टॉल किए आज़माएँ

| किससे | कमांड |
| --- | --- |
| npm | `npx @uniqueoss/wikeep` |
| pnpm | `pnpm dlx @uniqueoss/wikeep` |
| Bun | `bun x @uniqueoss/wikeep` |
| uv | `uvx wikeep` |
| pipx | `pipx run wikeep` |

### इंस्टॉल करके रखें

| किससे | कमांड |
| --- | --- |
| npm | `npm install -g @uniqueoss/wikeep` |
| uv | `uv tool install wikeep` |
| pipx | `pipx install wikeep` |
| pip | `pip install wikeep` |

### Docker

| किससे | कमांड |
| --- | --- |
| Docker Hub | `docker run -p 4600:4600 -v wikeep:/data uniqueoss/wikeep` |
| GitHub | `docker run -p 4600:4600 -v wikeep:/data ghcr.io/uniqueopensource/wikeep` |

### सीधे डाउनलोड

- [`wikeep.tgz`](https://github.com/uniqueopensource/wikeep/releases/latest/download/wikeep.tgz) (नया संस्करण, npm के लिए)
- [Python पैकेज (`.whl`) और पुराने संस्करण](https://github.com/uniqueopensource/wikeep/releases)

```sh
npm install -g https://github.com/uniqueopensource/wikeep/releases/latest/download/wikeep.tgz
```

### सोर्स कोड से

```sh
git clone https://github.com/uniqueopensource/wikeep
cd wikeep
npm ci
npm run build
node dist/start.cjs
```

### अपडेट करें

```sh
npm install -g @uniqueoss/wikeep@latest
uv tool upgrade wikeep
pipx upgrade wikeep
docker pull uniqueoss/wikeep
```

## एक और विकी क्यों

टीम के विकी में दो चीज़ें बिगड़ती हैं। उन्हें चलाना झंझट का काम है, और उनके पेज चुपचाप पुराने होते जाते हैं, जब तक कि उन पर किसी को भरोसा न रहे। Wikeep इन दोनों को ठीक करने के लिए बना है।

- **देखभाल का कोई झंझट नहीं।** एक ही प्रोसेस। पेज, खोज और लाइव एडिटिंग पहले से मौजूद हैं।
- **पेज जो सही बने रहें।** किसी पेज की ज़िम्मेदारी किसी को दें और तय करें कि उसे कितने समय में जाँचना है। उन्हें याद दिलाया जाता है, वे पेज पढ़ते हैं और उसकी पुष्टि करते हैं। तारीख सबको दिखती है।
- **AI जो पहले पूछे।** MCP वाला कोई भी AI टूल ठीक आपकी ही अनुमति के साथ आपका विकी खोज और पढ़ सकता है। उसे *सुझाव* वाली कुंजी दें, तो उसके बदलाव किसी इंसान की मंज़ूरी का इंतज़ार करते हैं।

![AI का सुझाया बदलाव, किसी इंसान के इंतज़ार में](docs/suggestion.png)

## इसमें क्या मिलता है

**लिखना**
- **लाइव एडिटिंग**, जिसमें सबके कर्सर दिखते हैं। ऑफ़लाइन लिखे शब्द सुरक्षित रहते हैं और वापस आने पर भेज दिए जाते हैं।
- **Markdown**, जो लिखते समय ही तैयार टेक्स्ट जैसा दिखता है। टेबल, काम, कोड, गणित और रंगीन नोट।
- पेज के अंदर ही **ड्रॉइंग, चार्ट, बोर्ड और डायग्राम**। ड्रॉइंग को बाद में भी बदला जा सकता है।
- YouTube, Vimeo, Loom, Figma, Google Docs, Miro और CodePen से **वीडियो और डिज़ाइन**, और **पेजों की सूचियाँ** जो खुद अपडेट रहती हैं।
- किसी भी पेज से **स्लाइड और PDF**। PDF में उसके अंदर के सारे पेज, विषय-सूची के साथ, आ सकते हैं।
- टेम्पलेट, टैग, और पेजों को खींचकर दूसरी जगह रखना।

![एक पेज के अंदर चार्ट और बोर्ड](docs/blocks.png)

**ढूँढना**
- **टाइप करते ही खोज**, किसी भी भाषा में, टाइपिंग की गलतियों के बावजूद। यह फ़ाइलों को भी नाम से ढूँढती है।
- **विकी से पूछें** और जवाब पाएँ, उन पेजों के लिंक के साथ जहाँ से वह आया। AI सेवा आप चुनते हैं, और वह आपके अपने कंप्यूटर पर भी चल सकती है।
- **एक नक्शा**, जो दिखाता है कि पेज आपस में कैसे जुड़े हैं।

![विकी से मिला एक सवाल का जवाब, स्रोत के साथ](docs/ask.png)

**साथ काम करना**
- **काम**, व्यक्ति और दिन के साथ, किसी भी पेज पर लिखें और सब एक सूची में पाएँ।
- **कृपया इसे पढ़ें**: लोगों से पुष्टि करने को कहें कि उन्होंने पेज पढ़ लिया है, और देखें किसने पढ़ा।
- **बदलाव सुझाएँ**, उस पेज पर भी जिसे आप सिर्फ़ पढ़ सकते हैं।
- चुने हुए शब्दों पर **टिप्पणियाँ**, जवाब, प्रतिक्रियाएँ और @उल्लेख।
- **स्पेस** जो खुले, सिर्फ़ पढ़ने लायक या निजी हों। निजी का मतलब निजी है: एडमिन भी अंदर नहीं देख सकते।
- **समूह**, ताकि पूरी टीम को एक साथ अनुमति दी जा सके।
- किसी पेज को **फ़ॉलो करें** और खबर पाएँ विकी के अंदर, ईमेल से, या Slack, Discord, Microsoft Teams या Mattermost में।
- **सार्वजनिक लिंक**, अंतिम तारीख के साथ, और चाहें तो पासवर्ड के साथ।
- **पूरा इतिहास**, जिसमें AI से किए बदलाव साफ़ चिह्नित हैं। किसी भी पुराने संस्करण पर लौटें।

**टीम चलाना**
- Google, Microsoft, GitHub या OpenID Connect वाली किसी भी सेवा से **सिंगल साइन-ऑन**। LDAP और Active Directory भी।
- ऑथेंटिकेटर ऐप के साथ **दो चरण वाला साइन-इन**।
- **आँकड़े**: क्या पढ़ा जाता है, क्या भुला दिया गया, और लोगों ने क्या खोजा पर नहीं मिला।
- **देखभाल चाहिए**: जाँच में पिछड़े पेज, टूटे लिंक और जवाब का इंतज़ार करते बदलाव, सब एक सूची में।
- **प्लगिन**, आपका अपना CSS, रोज़ का बैकअप, और साइन-इन व अनुमति के बदलावों का लॉग।
- **आपके पेज आपके ही रहते हैं।** Confluence और Notion से, तथा Word, HTML और Markdown फ़ाइलों से आयात करें। जब चाहें सब कुछ Markdown में निर्यात करें।

**आठ भाषाओं में**: English, Deutsch, Español, Français, हिन्दी, 日本語, Português, 简体中文। साथ में डार्क मोड और फ़ोन का लेआउट भी।

![हिन्दी, जापानी, जर्मन और पुर्तगाली में होम पेज](docs/languages.png)

## इसे चलाना

आपको [Node.js](https://nodejs.org) 18 या नया चाहिए। Wikeep 22.16 और उससे नए पर चलता है। अगर आपका पुराना है, तो यह पहली बार में सही वाला खुद ले आता है और आपके वाले को नहीं छेड़ता।

इसे इंस्टॉल करके रखने के लिए:

| कमांड | क्या करती है |
| --- | --- |
| `npm install -g @uniqueoss/wikeep` |  |
| `wikeep` | http://localhost:4600, डेटा ~/.wikeep में |
| `wikeep --port 8080 --data ./wiki` |  |
| `wikeep --wifi` | निजी: उसी Wi-Fi या ऑफ़िस नेटवर्क के लोग |
| `wikeep --share` | सार्वजनिक: कहीं से भी चलने वाला लिंक, Cloudflare के ज़रिए |
| `wikeep --help` |  |

पहली बार चलाने पर सेटअप कोड वाला एक लिंक दिखता है, ताकि विकी का मालिक सिर्फ़ आप ही बन सकें।

**Docker के साथ**, किसी भी फ़ोल्डर से:

```
docker run -p 4600:4600 -v wikeep:/data uniqueoss/wikeep
```

पहली बार में सेटअप लिंक दिखता है। पेज `wikeep` वॉल्यूम में रहते हैं। इसे बैकग्राउंड में चालू रखने के लिए, इस रिपॉज़िटरी के क्लोन से Compose इस्तेमाल करें:

| कमांड | क्या करती है |
| --- | --- |
| `docker compose up -d` |  |
| `docker compose logs wikeep` | सेटअप लिंक दिखाता है |

**अपनी टीम के लिए, डोमेन पर।** इसे किसी भी ऐसे HTTPS प्रॉक्सी के पीछे रखें जो WebSockets को जाने दे, और इसे इसका पता बताएँ:

```
wikeep --url https://wiki.example.com --behind-proxy
```

[Caddy](https://caddyserver.com) के साथ यह एक लाइन है: `wiki.example.com { reverse_proxy localhost:4600 }`

**बैकअप।** लोग लिख रहे हों, तब भी सुरक्षित:

| कमांड | क्या करती है |
| --- | --- |
| `wikeep backup ./backup-monday` | पूरी कॉपी, --data के साथ चलाने के लिए तैयार |
| `wikeep export ./pages` | हर पेज Markdown फ़ाइल के रूप में |

आप **सेटिंग → Wiki** में रोज़ की कॉपी भी चालू कर सकते हैं और उसे S3 वाले किसी भी स्टोरेज पर भेज सकते हैं, चाहें तो पासफ़्रेज़ से लॉक करके।

**सेटिंग → स्थिति** बताती है कि कब किसी चीज़ पर ध्यान देना है। HTTPS, निगरानी, लॉग और दूसरी जगह ले जाने के बारे में और जानकारी [टीम के लिए Wikeep चलाना](docs/run.md) में है।

## और पढ़ें

ये पेज अंग्रेज़ी में हैं।

- [टीम के लिए चलाना](docs/run.md): HTTPS, कॉपियाँ, निगरानी, अपडेट
- [साइन-इन](docs/sign-in.md): सिंगल साइन-ऑन, कंपनी डायरेक्टरी, दो चरण वाला साइन-इन
- [ईमेल और चैट](docs/email-and-chat.md): सूचनाएँ, Slack और दूसरे ऐप, वेबहुक
- [प्लगिन](docs/plugins.md): कुछ ही लाइनों में अपना लिखें
- [API](docs/api.md): स्क्रिप्ट जो कुछ भी कर सकती है

## AI जोड़ना

**सेटिंग → AI और कुंजियाँ** खोलें, एक कुंजी बनाएँ और दिखाई गई कमांड कॉपी करें। Claude Code के लिए:

```
claude mcp add --transport http wiki https://wiki.example.com/mcp --header "Authorization: Bearer wk_…"
```

| कुंजी | AI क्या कर सकता है |
| --- | --- |
| पढ़ना | पेज खोजना और पढ़ना |
| सुझाव देना | साथ में बदलाव और नए पेज सुझाना। हर एक को कोई इंसान स्वीकार या अस्वीकार करता है |
| लिखना | साथ में पेजों को सीधे बदलना। इतिहास हर ऐसे बदलाव को AI से किया हुआ दिखाता है |

यह हर उस MCP क्लाइंट के साथ चलता है जिसमें हेडर सेट किया जा सके। यही कुंजियाँ `/api` पर HTTP API के लिए भी काम करती हैं।

## कितना तेज़

2 कोर वाली क्लाउड मशीन पर, 300-300 शब्दों के 20,000 पेजों के साथ:

| | |
| --- | --- |
| शुरू होना | 0.1 सेकंड से कम |
| खोज | दुर्लभ शब्द के लिए लगभग 1 ms, लगभग हर पेज पर मिलने वाले शब्दों के लिए लगभग 0.1 सेकंड |
| मेमोरी | शुरू होने के बाद लगभग 65 MB, व्यस्त होने पर लगभग 185 MB |

## जानने लायक बातें

यह संस्करण 0.4 है। इसके विस्तृत टेस्ट Windows, macOS, Linux और Docker में चलते हैं, लेकिन यह अभी बरसों इस्तेमाल नहीं हुआ है और न ही किसी बाहरी ने इसकी सुरक्षा जाँची है।

- यह एक ही सर्वर पर चलता है। यह एक टीम के लिए ठीक है, दसियों हज़ार लोगों की कंपनी के लिए नहीं।
- SAML नहीं है। Okta, Microsoft Entra, Google Workspace और Keycloak सभी OpenID Connect देते हैं, जो काम करता है।
- अनुवाद, इस पेज सहित, मशीन ने किए हैं और अभी मातृभाषी लोगों ने उन्हें जाँचा नहीं है। सुधारों का बहुत स्वागत है: हर भाषा `src/client/words` में एक फ़ाइल है।
- ईमेल के टेक्स्ट और उदाहरण वाले पेज अंग्रेज़ी में हैं।

## मदद करना

विचार, बग रिपोर्ट और बदलावों का स्वागत है। [CONTRIBUTING.md](CONTRIBUTING.md) से शुरू करें। [योगदान देने वाले सभी लोगों](https://github.com/uniqueopensource/wikeep/graphs/contributors) का धन्यवाद।

## लाइसेंस

MIT लाइसेंस। इसमें दूसरों का ओपन-सोर्स काम शामिल है, जिसका श्रेय [THIRD-PARTY-LICENSES.txt](THIRD-PARTY-LICENSES.txt) में दिया गया है।
