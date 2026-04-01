# Flow Automation

`Flow Automation`은 `Flow Classic Plus`의 핵심 기능 3가지를 크롬 확장프로그램 사이드패널로 옮기기 위한 새 프로젝트입니다.

## 이번 1차 목표

- `텍스트에서 이미지`
- `텍스트에서 비디오`
- `다운로드`
- 사이드패널 `컨트롤 | 설정` 2탭 구조
- 설정 저장
- 프롬프트 대기열 미리보기
- 현재 탭 Flow 페이지와 메시지 연결

## 현재 상태

지금 커밋은 **MVP 골격**입니다.

- Manifest V3 기반 확장프로그램 구조 생성
- 사이드패널 UI 생성
- 로컬 저장소(`chrome.storage.local`) 연결
- 현재 탭 메시지 전송 골격 생성
- 다운로드 API 연결 골격 생성
- 실제 Flow DOM 자동화는 아직 TODO

## 폴더 구조

```text
manifest.json
src/
  background.js
  content-script.js
  selectors.js
  sidepanel.html
  sidepanel.css
  sidepanel.js
```

## 로드 방법

1. 크롬에서 `chrome://extensions` 열기
2. `개발자 모드` 켜기
3. `압축해제된 확장 프로그램을 로드합니다` 클릭
4. 이 폴더(`Flow Automation`) 선택
5. Flow 페이지를 열고 확장프로그램 사이드패널 열기

## 다음 우선순위

1. Flow DOM selector 확정
2. 텍스트에서 이미지 실제 입력/실행 연결
3. 텍스트에서 비디오 실제 입력/실행 연결
4. 다운로드 실제 카드/메뉴/품질 선택 연결
5. 대기열 상태를 `실행중/완료/보류중/중지/실패`로 실시간 반영
