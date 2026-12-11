# 구글 스토어 없이 "앱"으로 받는 방법 (2026-12-11)

## 방법
1. **브라우저에서 설치(PWA)** — 지금도 됨. 크롬/삼성 인터넷에서 주소를 열고 "앱 설치" 또는 "홈 화면에 추가".
   아이콘이 생기고 전체 화면으로 열리며 인터넷 없이도 열린다. 추가 비용·파일 없음. 다만 처음 한 번은 주소가 필요하다.
2. **APK 파일 만들어 직접 설치** — Bubblewrap/PWABuilder로 지금 웹을 감싼 APK를 만든다.
   - https://www.freecodecamp.org/news/how-to-convert-your-website-into-an-android-app-using-bubblewrap/
   - https://web.dev/articles/using-a-pwa-in-your-android-app
   - 주소창 없이 열리려면 사이트에 `/.well-known/assetlinks.json`이 필요하다. 이 파일은 도메인 최상위에 있어야 해서
     지금처럼 `…github.io/diary/` 아래 배포로는 별도 저장소(`<계정>.github.io`)가 하나 더 필요하다.
   - 업데이트하려면 같은 서명 키를 계속 보관해야 한다. 키는 공개 저장소에 올리면 안 된다.
3. **WebView로 감싼 APK** — S펜 버튼을 직접 읽을 수 있다는 장점. 화면은 같은 웹을 불러온다.
4. PC(윈도우)는 크롬/엣지 주소창의 설치 버튼으로 앱 창이 생긴다.

## 파일을 건네는 방법
APK를 USB·카카오톡 '나에게 보내기'·드라이브로 옮겨 열고, "출처를 알 수 없는 앱 설치"를 허용한다.

## 이번에 만들지 않은 이유
JDK와 Android SDK 내려받기·약관 동의가 필요하고, 다른 사람에게 줄 APK 배포는 게시에 해당한다(오늘 금지).
지금은 1번을 권한다. 2·3번은 승인하면 만들 수 있다.
