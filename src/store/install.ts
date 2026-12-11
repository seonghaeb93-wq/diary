// 설치 버튼은 두지 않는다. 늦게 나타나 새로고침 때 도구 모음이 흔들렸다.
// 브라우저가 스스로 띄우는 설치 안내만 막는다. 설치는 브라우저 메뉴의 '홈 화면에 추가'로 한다.
window.addEventListener('beforeinstallprompt', (event) => event.preventDefault());
