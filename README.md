# 청음 연습 (Ear Training)

브라우저에서 바로 동작하는 청음 훈련 웹앱. 빌드 과정 없음 · Web Audio API 사용.

**연습 모드 (난이도순)**

- 입문: 인터벌(기초), 3화음(장/단)
- 초급: 인터벌(전체), 화성 인터벌, 3화음(4종)
- 중급: 7화음, 화음 전위, 절대음감 단음, 동시 4음
- 고급: 음계·선법, 화성 진행, 멜로디 받아쓰기

## 실행

정적 파일이라 아무 정적 서버로 열면 됩니다.

```bash
python3 -m http.server 8000
# http://localhost:8000
```

## 배포 (GitHub Pages)

Settings → Pages → Source: `main` 브랜치 `/ (root)` 선택.
