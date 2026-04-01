# Flow Automation 인수인계

## 현재 상태
- 저장소: `https://github.com/JaekwonJo/Flow-Automation`
- 로컬 경로: `/mnt/c/Users/jaekw/Flow Automation`
- 현재 브랜치: `main`
- 현재 기준: 로컬 미푸시 변경 있음

## 오늘 완료한 것
- Manifest V3 확장프로그램 기본 구조 생성
- 사이드패널 UI 생성
- `컨트롤 | 설정` 탭 생성
- 작업 모드 3종 UI 생성
- 프롬프트 입력 + 큐 미리보기 생성
- 설정 저장(`chrome.storage.local`) 연결
- background/content-script/selectors 골격 생성
- 사람형 타이핑 유틸(`src/humanize.js`) 추가
- 현재 탭 기준 런타임 상태 저장 구조 추가
- 입력창 탐색 -> 프롬프트 입력 -> 제출까지 1차 자동화 추가

## 아직 안 된 것
- Flow DOM 정밀 셀렉터 확정
- 실제 다운로드 자동화
- 생성 완료 감지
- 실패/재시도
- 화면 비율/출력 수 실제 적용

## 다음 Codex가 바로 할 일
1. Flow 페이지 DOM 구조 수집
2. `텍스트에서 이미지` 완료 감지 연결
3. `텍스트에서 비디오` 모드 전환/제출 연결 보강
4. 다운로드 버튼/품질/폴더 흐름 연결
5. 완료되면 바로 커밋/문서 업데이트
