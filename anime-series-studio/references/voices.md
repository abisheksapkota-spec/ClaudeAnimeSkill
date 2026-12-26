# Voices

## Contents
- [How a line chooses its voice](#how-a-line-chooses-its-voice)
- [Good first choices](#good-first-choices)
- [English voices](#english-voices)
- [All Japanese voices](#all-japanese-voices-voicevox)
- [Credits and rules](#credits-and-rules)

## How a line chooses its voice

Each line in `src/episode/lines.json` has one of these:

| Field | Voice | Notes |
|---|---|---|
| `"style": 11` | Japanese (VOICEVOX), number from the table below | Free, runs on this machine, mouth shapes are exact |
| `"voice": "am_liam"` | English (Kokoro) | Free, runs on this machine, mouth shapes come from the sound |
| `"file": "voice/raw/mio1.wav"` | A recording the user made, or a sound file from another service the user has the rights to | Mouth shapes come from the sound; silence at both ends is cut |

Other fields: `say` (what is spoken), `top` (the small line above the subtitle, for example the same words in normal Japanese writing), `en` (the subtitle), `shot`, `at` (seconds after the shot starts), `speed` (0.85 slow … 1.2 fast), `pitch` (-0.05 … 0.05 for Japanese voices), `intonation` (0.8 flat … 1.4 lively), `fx` (`deep` = demon, `thought` = inner voice, `far` = distant), `gain` (loudness, 1 = normal), `open` (how wide the mouth opens, 0.75 = normal).

Tips that matter:
- Write `say` the way it sounds. The tool prints `heard as: …` for every line; if a kanji is read wrongly, write that word in hiragana in `say` and keep the kanji in `top`.
- A comma `、` makes a short breath. Two or three short groups sound more like acting than one long sentence.
- Keep a character on the same style number for the whole series and write it in the series bible. Use the other styles of the *same* person for strong feelings.
- No breath noises, groans or "ahh / uhh": they sound fake with these voices. Show effort with sound effects and animation.
- One line should be shorter than its shot. The build prints a note when two lines overlap.
- Do not copy the voice of a real person or of an existing show's character.

## Good first choices

| Role | Number | Voice |
|---|---|---|
| Young hero, calm and warm | 11 | Kurono Takehiro (joy 39, angry 40, sad 41) |
| Lively boy, best friend | 12 | Shirakami Kotaro (joyful 32, scared 33, angry 34, crying 35) |
| Cheerful girl, student | 8 | Kasukabe Tsumugi |
| Proud girl, rival | 6 | Shikoku Metan, sharp (normal 2, sweet 0) |
| Soft, kind young woman | 14 | Meimei Himari |
| Calm, elegant woman, teacher | 16 | Kyushu Sora |
| Deep villain, demon | 13 | Aoyama Ryusei (annoyed 82, hot-blooded 81, whisper 86), try `"fx":"deep"` |
| Old warrior, general | 53 | Kigashima Sourin |
| Kind old master | 42 | Chibi-shiki Jii |
| Calm man, thinker | 21 | Kenzaki Mesuo |
| Small cute creature | 3 | Zundamon |
| Narrator | 31 | No.7, story reading |

## English voices

Kokoro voice names. `a…` = American, `b…` = British, `.f` = female, `.m` = male:

`af_alloy af_aoede af_bella af_heart af_jessica af_kore af_nicole af_nova af_river af_sarah af_sky am_adam am_echo am_eric am_fenrir am_liam am_michael am_onyx am_puck am_santa bf_alice bf_emma bf_isabella bf_lily bm_daniel bm_fable bm_george bm_lewis`

They read clearly but act less than the Japanese voices. For an English series, the user's own recordings give the best result.

## All Japanese voices (VOICEVOX)

| Voice | Sounds like | Style numbers |
|---|---|---|
| Shikoku Metan (四国めたん) | girl, bright, a little proud | 2 normal, 0 sweet, 6 sharp, 4 low, close, 36 whisper, 37 quiet whisper |
| Zundamon (ずんだもん) | small cute mascot, high | 3 normal, 1 sweet, 7 sharp, 5 low, close, 22 whisper, 38 quiet whisper, 75 worn out, 76 near tears |
| Kasukabe Tsumugi (春日部つむぎ) | cheerful girl, energetic | 8 normal |
| Amehare Hau (雨晴はう) | young woman, clear, nurse-like | 10 normal |
| Meimei Himari (冥鳴ひまり) | soft, warm young woman | 14 normal |
| Kyushu Sora (九州そら) | calm, elegant woman | 16 normal, 15 sweet, 18 sharp, 17 low, close, 19 whisper |
| Namine Ritsu (波音リツ) | low, cool woman | 9 normal, 65 queen |
| Chugoku Usagi (中国うさぎ) | shy, soft girl | 61 normal, 62 surprised, 63 scared, 64 worn out |
| Kurono Takehiro (玄野武宏) | fresh young man: the hero | 11 normal, 39 joy, 40 angry, 41 sad |
| Kenzaki Mesuo (剣崎雌雄) | calm, clear man: thinker, doctor | 21 normal |
| No.7 (No.7) | clear woman, announcer | 29 normal, 30 announcer, 31 story reading |
| Goki (後鬼) | deep, wise | 27 human, 28 toy, 87 human, angry, 88 demon |
| WhiteCUL (WhiteCUL) | gentle, quiet woman | 23 normal, 24 happy, 25 sad, 26 crying |
| Shirakami Kotaro (白上虎太郎) | lively boy: the friend | 12 normal, 32 joyful, 33 scared, 34 angry, 35 crying |
| Chibi-shiki Jii (ちび式じい) | kind old man: the master | 42 normal |
| Ouka Miko (櫻歌ミコ) | little shrine girl | 43 normal, 44 second form, 45 child |
| Nurse Robo Type T (ナースロボ＿タイプＴ) | cool, robot-like woman | 47 normal, 48 relaxed, 49 fear, 50 secret talk |
| Holy Knight Benizakura (†聖騎士 紅桜†) | dramatic knight | 51 normal |
| Suzumatsu Akashi (雀松朱司) | calm adult man | 52 normal |
| Kigashima Sourin (麒ヶ島宗麟) | rough old warrior | 53 normal |
| Haruka Nana (春歌ナナ) | small girl | 54 normal |
| Nekotsuka Al (猫使アル) | cat-like girl, calm | 55 normal, 56 calm, 57 excited, 110 strong, 111 worn out |
| Nekotsuka Bii (猫使ビィ) | cat-like girl, shy | 58 normal, 59 calm, 60 shy, 112 strong |
| Kurita Maron (栗田まろん) | soft, boyish | 67 normal |
| Aierutan (あいえるたん) | light girl | 68 normal |
| Manbetsu Hanamaru (満別花丸) | energetic child | 69 normal, 70 energetic, 71 whisper, 72 cute act, 73 boy |
| Kotoyomi Nia (琴詠ニア) | calm, story-like | 74 normal |
| Aoyama Ryusei (青山龍星) | deep, heavy man: the villain | 13 normal, 81 hot-blooded, 82 dark, annoyed, 83 joy, 84 gentle, 85 sad, 86 whisper |
| Mochiko-san (もち子さん) | bright woman. Credit name: VOICEVOX:もち子(cv 明日葉よもぎ) | 20 normal, 66 low, close, 77 crying, 78 angry, 79 joy, 80 relaxed |
| Sayo (小夜/SAYO) | sweet small girl | 46 normal |
| Voidoll (Voidoll) | robot | 89 normal |
| Zonko (ぞん子) | lazy zombie girl | 90 normal, 91 sleepy, 92 awake, strong, 93 commentator |
| Chubu Tsurugi (中部つるぎ) | cool sword-like woman | 94 normal, 95 angry, 96 quiet whisper, 97 nervous, 98 defeated |
| Rito (離途) | young man, quiet | 99 normal, 101 serious |
| Kurosawa Kohaku (黒沢冴白) | young man, cool | 100 normal |
| Yurei-chan (ユーレイちゃん) | soft ghost girl | 102 normal, 103 sweet, 104 sorrow, 105 whisper, 106 Tsukumo-chan |
| Tohoku Zunko (東北ずん子) | gentle older sister | 107 normal |
| Tohoku Kiritan (東北きりたん) | dry small girl | 108 normal |
| Tohoku Itako (東北イタコ) | elegant older sister | 109 normal |
| Ankomon (あんこもん) | mascot | 113 normal, 114 strong, 115 weak, 116 tired, 117 whisper |
| Yogatari Tobari (夜語トバリ) | night storyteller | 118 normal, 119 bright, 120 sorrow, 121 fed up |
| Akatsuki Mitama (暁記ミタマ) | spirit girl | 122 normal, 123 angry, 124 sorrow, 125 whisper |
| Satoishi Yuka (里石ユカ) | girl | 126 bud |

## Credits and rules

- VOICEVOX voices may be used in videos that earn money **if the credit is shown**, for example `VOICEVOX:玄野武宏`. `studio.py publish` writes the right credits into the description. Keep them there.
- Each voice has its own terms page; the address is in `sound/voices.json` (`terms`). Read it before using a new voice in a paid or sponsored video.
- Aoyama Ryusei, Mochiko-san and Goki: a *company* has to ask first; a single creator only needs the credit. Mochiko-san is also not allowed in pure voice works, sound packs or games.
- Kokoro: Apache-2.0 licence, no credit needed.
- YouTube asks creators to say when realistic voices or scenes are made with AI. Clearly unreal animation usually does not need the label, but a synthetic voice can: when unsure, switch "altered or synthetic content" on. It does no harm.
